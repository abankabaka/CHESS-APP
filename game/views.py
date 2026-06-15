import json
from django.shortcuts import render, get_object_or_404, redirect
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from .models import Game, Move as GameMove
from .services.ai_game_service import ai_service, AIMoveRequest
from chess import Board, Move as ChessMove


def lobby(request):
    """Chess.com-style home / play lobby"""
    recent_games = Game.objects.all()[:5]
    stats = {
        'total_games': Game.objects.count(),
        'ai_wins':     Game.objects.filter(status='black_wins').count(),
        'player_wins': Game.objects.filter(status='white_wins').count(),
        'draws':       Game.objects.filter(status='draw').count(),
    }
    return render(request, 'game/lobby.html', {'recent_games': recent_games, 'stats': stats})


def index(request):
    return redirect('lobby')


def new_game(request):
    mode       = request.GET.get('mode', 'vs_ai')
    difficulty = int(request.GET.get('difficulty', 1200))  # Default to 1200 Elo
    # Validate difficulty range (400-3000 Elo)
    difficulty = min(max(difficulty, 400), 3000)

    game = Game.objects.create(
        player_white=request.user if request.user.is_authenticated else None,
        mode=mode,
        ai_difficulty=difficulty,
    )
    return redirect('chess_board', game_id=game.id)


def chess_board(request, game_id):
    game  = get_object_or_404(Game, id=game_id)
    moves = game.moves.all()

    moves_json = json.dumps([
        {'san': m.san, 'from': m.from_square, 'to': m.to_square, 'move_number': m.move_number}
        for m in moves
    ])

    context = {
        'game':       game,
        'moves':      moves,
        'moves_json': moves_json,
    }
    return render(request, 'game/chess.html', context)


@csrf_exempt
def save_move(request, game_id):
    if request.method != 'POST':
        return JsonResponse({'error': 'POST required'}, status=405)

    game = get_object_or_404(Game, id=game_id)
    if game.status != 'active':
        return JsonResponse({'error': 'Game is over'}, status=400)

    data        = json.loads(request.body)
    move_number = game.moves.count() + 1
    player      = data.get('player', 'white')

    GameMove.objects.create(
        game        = game,
        move_number = move_number,
        player      = player,
        from_square = data.get('from', ''),
        to_square   = data.get('to', ''),
        piece       = data.get('piece', ''),
        san         = data.get('san', ''),
        fen_after   = data.get('fen', ''),
    )

    game.fen         = data.get('fen', game.fen)
    game.total_moves = move_number
    new_status       = data.get('status', 'active')
    if new_status in ('white_wins', 'black_wins', 'draw', 'abandoned'):
        game.status = new_status
    game.save()

    return JsonResponse({'success': True, 'move_number': move_number})


@csrf_exempt
def ai_move(request, game_id):
    """Get AI move using Stockfish-based realistic bot system"""
    if request.method != 'POST':
        return JsonResponse({'error': 'POST required'}, status=405)

    game = get_object_or_404(Game, id=game_id)
    if game.status != 'active' or game.mode != 'vs_ai':
        return JsonResponse({'error': 'Invalid game state'}, status=400)

    try:
        data = json.loads(request.body)
        
        # Create AI move request
        ai_request = AIMoveRequest(
            game_id=str(game.id),
            fen=game.fen,
            move_number=game.total_moves + 1,
            time_remaining=float(data.get('time_remaining', 300.0)),
            time_increment=float(data.get('time_increment', 0.0)),
            bot_elo=game.ai_difficulty,
            bot_personality=data.get('personality', 'positional'),
            move_history=[move.san for move in game.moves.all()]
        )

        # Get AI move
        ai_response = ai_service.get_ai_move(ai_request)

        # Handle resignation
        if ai_response.should_resign:
            game.status = 'white_wins' if game.total_moves % 2 == 0 else 'black_wins'
            game.save()
            return JsonResponse({
                'resign': True,
                'winner': 'white' if game.status == 'white_wins' else 'black',
                'message': 'AI resigns'
            })

        # Handle draw offer
        if ai_response.should_offer_draw:
            return JsonResponse({
                'draw_offer': True,
                'message': 'AI offers draw'
            })

        # Validate AI move
        if not ai_service.validate_move(game.fen, ai_response.move):
            return JsonResponse({'error': 'Invalid AI move generated'}, status=500)

        # Save AI move
        move_number = game.moves.count() + 1
        player = 'black' if game.total_moves % 2 == 0 else 'white'

        # Parse move to get from/to squares
        board = Board(game.fen)
        ai_move_obj = ChessMove.from_uci(ai_response.move)
        
        GameMove.objects.create(
            game=game,
            move_number=move_number,
            player=player,
            from_square=ai_move_obj.from_uci()[:2],
            to_square=ai_move_obj.from_uci()[2:4],
            piece=board.piece_at(ai_move_obj.from_square).symbol() if ai_move_obj.from_square else '',
            san=board.san(ai_move_obj),
            fen_after=board.fen()
        )

        # Update game state
        board.push(ai_move_obj)
        game.fen = board.fen()
        game.total_moves = move_number
        game.save()

        return JsonResponse({
            'success': True,
            'move': ai_response.move,
            'san': board.san(ai_move_obj),
            'from_square': ai_move_obj.from_uci()[:2],
            'to_square': ai_move_obj.from_uci()[2:4],
            'confidence': ai_response.confidence,
            'thinking_time': ai_response.thinking_time,
            'analysis_depth': ai_response.analysis_depth,
            'is_blunder': ai_response.is_blunder,
            'is_mistake': ai_response.is_mistake,
            'bot_info': ai_response.bot_info
        })

    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)


def get_available_bots(request):
    """Get list of available AI bot configurations"""
    if request.method == 'GET':
        bots = ai_service.get_available_bots()
        return JsonResponse({'bots': bots})
    return JsonResponse({'error': 'GET required'}, status=405)


def get_bot_personalities(request):
    """Get available personalities for specific Elo level"""
    if request.method == 'GET':
        elo = int(request.GET.get('elo', 1200))
        personalities = ai_service.get_bot_personalities(elo)
        return JsonResponse({'personalities': personalities})
    return JsonResponse({'error': 'GET required'}, status=405)


def game_history(request):
    games = Game.objects.prefetch_related('moves').all()[:60]
    return render(request, 'game/history.html', {'games': games})
