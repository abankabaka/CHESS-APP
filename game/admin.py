from django.contrib import admin
from .models import Game, Move


class MoveInline(admin.TabularInline):
    model = Move
    extra = 0
    readonly_fields = ('move_number', 'player', 'from_square', 'to_square', 'piece', 'san', 'timestamp')
    can_delete = False


@admin.register(Game)
class GameAdmin(admin.ModelAdmin):
    list_display  = ('id_short', 'mode', 'status', 'ai_difficulty', 'total_moves', 'created_at')
    list_filter   = ('mode', 'status', 'ai_difficulty')
    search_fields = ('id',)
    readonly_fields = ('id', 'created_at', 'updated_at', 'fen', 'total_moves')
    inlines       = [MoveInline]

    def id_short(self, obj):
        return str(obj.id)[:8] + '…'
    id_short.short_description = 'Game ID'


@admin.register(Move)
class MoveAdmin(admin.ModelAdmin):
    list_display  = ('game_short', 'move_number', 'player', 'san', 'from_square', 'to_square', 'timestamp')
    list_filter   = ('player',)
    search_fields = ('san', 'game__id')
    readonly_fields = ('timestamp',)

    def game_short(self, obj):
        return str(obj.game.id)[:8] + '…'
    game_short.short_description = 'Game'
