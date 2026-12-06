"""
Root URL configuration for the JnUVerse backend.

Week 1 scope: admin site + a lightweight health-check endpoint only, so
the team can verify the server boots and connects correctly. Per-app API
routes (accounts, clubs, events, ...) are included here as each app's
views are implemented in its scheduled week.
"""

from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.http import JsonResponse
from django.urls import include, path

from drf_spectacular.views import SpectacularAPIView, SpectacularSwaggerView

# JnUVerse branding for the Django admin (walkthrough screen 30)
admin.site.site_header = "JnUVerse admin"
admin.site.site_title = "JnUVerse admin"
admin.site.index_title = "Platform team"

def health_check(request):
    return JsonResponse({"status": "ok", "project": "JnUVerse backend"})

def api_root(request):
    return JsonResponse({"project": "JnUVerse backend", "docs": "/api/docs/", "health": "/api/health/"})


urlpatterns = [
    path("", api_root, name="api-root"),
    path("admin/", admin.site.urls),
    path("api/health/", health_check, name="health-check"),
    path("api/auth/", include("apps.accounts.urls")),
    path("api/clubs/", include("apps.clubs.urls")),
    path("api/clubs/", include("apps.collaborations.club_urls")),
    path("api/events/", include("apps.events.urls")),
    path("api/events/", include("apps.feedback.urls")),
    path("api/notices/", include("apps.notifications.notice_urls")),
    path("api/notifications/", include("apps.notifications.notification_urls")),
    path("api/collaborations/", include("apps.collaborations.urls")),
    path("api/reports/", include("apps.reports.urls")),
    path("api/dashboard/", include("apps.dashboard.urls")),
    path("api/analytics/", include("apps.analytics.urls")),
    path("api/schema/", SpectacularAPIView.as_view(), name="schema"),
    path("api/docs/", SpectacularSwaggerView.as_view(url_name="schema"), name="swagger-ui"),
    # Example of how per-app routes will be wired up as each app grows:
    # path("api/accounts/", include("apps.accounts.urls")),
    # path("api/clubs/", include("apps.clubs.urls")),
    # path("api/events/", include("apps.events.urls")),
    # path("api/notifications/", include("apps.notifications.urls")),
    # path("api/feedback/", include("apps.feedback.urls")),
    # path("api/collaborations/", include("apps.collaborations.urls")),
    # path("api/reports/", include("apps.reports.urls")),
]

if settings.DEBUG:  # local-storage dev only; production images come from Supabase
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
