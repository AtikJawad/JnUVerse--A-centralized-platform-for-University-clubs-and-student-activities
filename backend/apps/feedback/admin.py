from django.contrib import admin

from apps.events.admin import ReadOnlyAdmin

from .models import EventRating

# Walkthrough screen 30 (Anik, 2026-12-06): read-only totals per event. Who gave which rating is left out,
# like on the website (operators only see totals).


@admin.register(EventRating)
class EventRatingAdmin(ReadOnlyAdmin):
    list_display = ("event", "rating", "created_at")
    list_filter = ("rating", "event__club")
    search_fields = ("event__title",)
    list_select_related = ("event",)
    fields = ("event", "rating", "created_at")
    ordering = ("-created_at",)
