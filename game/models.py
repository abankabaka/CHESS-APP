import uuid
from django.db import models
from django.contrib.auth.models import User


class Game(models.Model):
    STATUS_CHOICES = [
        ('active',      'Active'),
        ('white_wins',  'White Wins'),
        ('black_wins',  'Black Wins'),
        ('draw',        'Draw'),
        ('abandoned',   'Abandoned'),
    ]
    MODE_CHOICES = [
        ('vs_ai',    'vs AI'),
        ('vs_human', 'vs Human'),
    ]

    id             = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    player_white   = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='white_games')
    mode           = models.CharField(max_length=10, choices=MODE_CHOICES, default='vs_ai')
    status         = models.CharField(max_length=20, choices=STATUS_CHOICES, default='active')
    fen            = models.TextField(default='rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1')
    ai_difficulty  = models.IntegerField(default=2, help_text='AI search depth (1=Easy, 4=Max)')
    total_moves    = models.IntegerField(default=0)
    created_at     = models.DateTimeField(auto_now_add=True)
    updated_at     = models.DateTimeField(auto_now=True)

    def __str__(self):
        short = str(self.id)[:8]
        return f"Game {short} | {self.get_mode_display()} | {self.get_status_display()}"

    class Meta:
        ordering = ['-created_at']
        verbose_name = 'Chess Game'
        verbose_name_plural = 'Chess Games'


class Move(models.Model):
    game        = models.ForeignKey(Game, on_delete=models.CASCADE, related_name='moves')
    move_number = models.IntegerField()
    player      = models.CharField(max_length=10, default='white')  # 'white' or 'black' or 'ai'
    from_square = models.CharField(max_length=2)
    to_square   = models.CharField(max_length=2)
    piece       = models.CharField(max_length=1)
    san         = models.CharField(max_length=10, help_text='Standard Algebraic Notation')
    fen_after   = models.TextField()
    timestamp   = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"#{self.move_number} {self.san} ({self.player})"

    class Meta:
        ordering = ['move_number']
        verbose_name = 'Move'
        verbose_name_plural = 'Moves'
