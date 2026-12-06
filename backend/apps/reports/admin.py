from django.conf import settings
from django.contrib import admin, messages
from django.urls import reverse
from django.utils import timezone
from django.utils.html import format_html

from .models import ContentReport

# Walkthrough screen 30 (Anik, 2026-12-06): the platform team reviews reports here. Only the status changes;
# what the student sent stays read-only, reports come only from students (no Add), and the list has search,
# Sent / Updated columns, a link to the reported club or event, and bulk status actions. Students see the
# status and the "Updated" date on My Reports.


def _set_status(modeladmin, request, queryset, status, label):
    # update() skips auto_now, so set updated_at too (My Reports shows "Updated …")
    count = queryset.exclude(status=status).update(status=status, updated_at=timezone.now())
    modeladmin.message_user(request, f"{count} report(s) marked {label}.", messages.SUCCESS)


@admin.action(description="Mark selected reports as under review")
def mark_under_review(modeladmin, request, queryset):
    _set_status(modeladmin, request, queryset, ContentReport.Status.UNDER_REVIEW, "under review")


@admin.action(description="Mark selected reports as resolved")
def mark_resolved(modeladmin, request, queryset):
    _set_status(modeladmin, request, queryset, ContentReport.Status.RESOLVED, "resolved")


@admin.action(description="Mark selected reports as dismissed")
def mark_dismissed(modeladmin, request, queryset):
    _set_status(modeladmin, request, queryset, ContentReport.Status.DISMISSED, "dismissed")


@admin.register(ContentReport)
class ContentReportAdmin(admin.ModelAdmin):
    list_display = ("__str__", "status", "target_short", "reporter_name", "sent", "updated")
    list_display_links = ("__str__",)
    list_editable = ("status",)
    list_filter = ("status", "reason", "created_at")
    list_select_related = ("reporter", "reporter__student_profile", "club", "event", "event__club")
    search_fields = ("details", "reporter__email", "reporter__student_profile__full_name", "club__name", "event__title")
    ordering = ("-created_at",)
    actions = [mark_under_review, mark_resolved, mark_dismissed]
    fields = ("status", "reason", "details", "target", "reported_by", "sent", "updated")
    readonly_fields = ("reason", "details", "target", "reported_by", "sent", "updated")

    def has_add_permission(self, request):
        return False  # reports come from students on the website

    @admin.display(description="Reported", ordering="club__name")
    def target(self, obj):
        base = settings.FRONTEND_URL
        if obj.club_id:
            return format_html('Club: {} · <a href="{}/clubs/{}" target="_blank" rel="noopener">open on the website</a>',
                               obj.club.name, base, obj.club.slug)
        if obj.event_id:
            admin_url = reverse("admin:events_event_change", args=[obj.event_id])
            return format_html('Event: <a href="{}">{}</a> ({}) · <a href="{}/events/{}" target="_blank" rel="noopener">open on the website</a>',
                               admin_url, obj.event.title, obj.event.club.name, base, obj.event_id)
        return "-"

    @admin.display(description="Reported", ordering="club__name")
    def target_short(self, obj):
        # short for the list; the report's own page has the links
        return f"Club: {obj.club.name}" if obj.club_id else (f"Event: {obj.event.title}" if obj.event_id else "-")

    @admin.display(description="Reported by", ordering="reporter__email")
    def reporter_name(self, obj):
        profile = getattr(obj.reporter, "student_profile", None)
        return profile.full_name if profile else obj.reporter.email

    @admin.display(description="Reported by", ordering="reporter__email")
    def reported_by(self, obj):
        profile = getattr(obj.reporter, "student_profile", None)
        return f"{profile.full_name} ({obj.reporter.email})" if profile else obj.reporter.email

    @admin.display(description="Sent", ordering="created_at")
    def sent(self, obj):
        return timezone.localtime(obj.created_at).strftime("%b %-d, %Y · %-I:%M %p")

    @admin.display(description="Updated", ordering="updated_at")
    def updated(self, obj):
        if obj.updated_at and obj.created_at and (obj.updated_at - obj.created_at).total_seconds() > 60:
            return timezone.localtime(obj.updated_at).strftime("%b %-d, %Y · %-I:%M %p")
        return "Not yet"
