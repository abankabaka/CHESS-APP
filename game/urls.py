from django.urls import path
from . import views

urlpatterns = [
    path('',                          views.lobby,       name='lobby'),
    path('play/',                     views.index,       name='index'),
    path('new/',                      views.new_game,    name='new_game'),
    path('game/<uuid:game_id>/',      views.chess_board, name='chess_board'),
    path('save-move/<uuid:game_id>/', views.save_move,   name='save_move'),
    path('ai-move/<uuid:game_id>/',   views.ai_move,     name='ai_move'),
    path('bots/',                     views.get_available_bots, name='get_available_bots'),
    path('personalities/',            views.get_bot_personalities, name='get_bot_personalities'),
    path('history/',                  views.game_history, name='game_history'),
]

