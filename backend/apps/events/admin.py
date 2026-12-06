from django.conf import settings
from django.contrib import admin
from django.utils.html import format_html

from .models import Event

# Walkthrough screen 30 (Anik, 2026-12-06): read-only, so the platform team can open a reported event.
# Clubs change their events on the website; nothing here can add, change or delete.


class ReadOnlyAdmin(admin.ModelAdmin):
    def has_add_permission(self, request):
        return False

    def has_change_permission(self, request, obj=None):
        return False

    def has_delete_permission(self, request, obj=None):
        return False


@admin.register(Event)
class EventAdmin(ReadOnlyAdmin):
    list_display = ("title", "club", "status", "starts_at", "venue", "capacity", "on_website")
    list_filter = ("status", "club")
    search_fields = ("title", "venue", "club__name")
    list_select_related = ("club",)
    ordering = ("-starts_at",)
    exclude = ("created_by",)
    readonly_fields = ("on_website",)

    @admin.display(description="Website")
    def on_website(self, obj):
        return format_html('<a href="{}/events/{}" target="_blank" rel="noopener">open</a>', settings.FRONTEND_URL, obj.id)

