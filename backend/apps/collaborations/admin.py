from django.contrib import admin

from apps.events.admin import ReadOnlyAdmin

from .models import CollaborationRequest

# Walkthrough screen 30 (Anik, 2026-12-06): read-only; clubs answer requests on the website.


@admin.register(CollaborationRequest)
class CollaborationRequestAdmin(ReadOnlyAdmin):
    list_display = ("title", "requesting_club", "target_club", "status", "event", "created_at", "responded_at")
    list_filter = ("status",)
    search_fields = ("title", "description", "requesting_club__name", "target_club__name")
    list_select_related = ("requesting_club", "target_club", "event")
    ordering = ("-created_at",)
