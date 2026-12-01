from django.conf import settings
from django.core.files.base import ContentFile
from django.db.models import BooleanField, CharField, Count, Exists, OuterRef, Q, Subquery, Value
from django.shortcuts import get_object_or_404
from django.utils import timezone
from django.db import transaction
from drf_spectacular.utils import OpenApiParameter, extend_schema, extend_schema_view, inline_serializer
from rest_framework import filters, generics, serializers, status
from rest_framework.pagination import PageNumberPagination
from rest_framework.parsers import FormParser, MultiPartParser
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.exceptions import NotAuthenticated, PermissionDenied

from apps.accounts.permissions import IsClubOperator, IsStudent
from apps.accounts.models import User
from apps.notifications import services as notify

from config.images import ImageRejected, validate_image

from .models import Club, ClubFollow, ClubMembership
from .permissions import IsOwnerOrReadOnly
from .serializers import (
    ClubCoverUploadSerializer, ClubLogoUploadSerializer, ClubPublicSerializer, ClubUpdateSerializer, MembershipSerializer,
)


def club_queryset(user=None):
    qs = Club.objects.annotate(
        follower_count=Count("follows", distinct=True),
        member_count=Count("memberships", filter=Q(memberships__status="approved"), distinct=True),
    )
    profile = getattr(user, "student_profile", None) if user and user.is_authenticated else None
    if profile is not None:
        following = Exists(ClubFollow.objects.filter(club=OuterRef("pk"), student=profile))
        my_membership = Subquery(
            ClubMembership.objects.filter(club=OuterRef("pk"), student=profile).values("status")[:1]
        )
    else:
        following = Value(None, output_field=BooleanField())
        my_membership = Value(None, output_field=CharField())
    return qs.annotate(is_following=following, my_membership=my_membership).order_by("name").prefetch_related("interests")


class ClubPagination(PageNumberPagination):
    page_size = 20
    page_size_query_param = "page_size"
    max_page_size = 50


@extend_schema_view(get=extend_schema(parameters=[
    OpenApiParameter("joined", bool, description="Students only: clubs the student is an approved member of"),
    OpenApiParameter("following", bool, description="Students only: clubs the student follows"),
]))
class ClubListView(generics.ListAPIView):
    serializer_class = ClubPublicSerializer
    pagination_class = ClubPagination
    permission_classes = [AllowAny]
    filter_backends = [filters.SearchFilter]
    search_fields = ["name"]

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return club_queryset()
        user = self.request.user
        qs = club_queryset(user)
        params = self.request.query_params
        joined = params.get("joined", "").lower() in ("1", "true")
        following = params.get("following", "").lower() in ("1", "true")
        if joined or following:
            if not user.is_authenticated:
                raise NotAuthenticated()
            if user.role != User.Role.STUDENT:
                raise PermissionDenied("Only students have joined or followed clubs.")
            if joined:
                qs = qs.filter(my_membership=ClubMembership.Status.APPROVED)
            if following:
                qs = qs.filter(is_following=True)
        return qs

class ClubDetailView(generics.RetrieveUpdateAPIView):
    lookup_field = "slug"
    http_method_names = ["get", "patch", "head", "options"]
    permission_classes = [IsOwnerOrReadOnly]

    def get_queryset(self):
        return club_queryset(self.request.user)

    def get_serializer_class(self):
        return ClubUpdateSerializer if self.request.method == "PATCH" else ClubPublicSerializer

    def update(self, request, *args, **kwargs):
        club = self.get_object()
        serializer = ClubUpdateSerializer(club, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(ClubPublicSerializer(self.get_queryset().get(pk=club.pk)).data)

class ClubLogoView(APIView):
    """Upload/replace (PUT, multipart field `logo`) or remove (DELETE) the club logo. Owner operator only."""

    permission_classes = [IsClubOperator]
    parser_classes = [MultiPartParser, FormParser]

    def get_club(self, request, slug):
        club = get_object_or_404(Club, slug=slug)
        if club.operator_id != request.user.id:
            raise PermissionDenied("Only this club's operator can change its logo.")
        return club

    @extend_schema(request=ClubLogoUploadSerializer, responses=ClubPublicSerializer)
    def put(self, request, slug):
        club = self.get_club(request, slug)
        upload = request.FILES.get("logo")
        if upload is None:
            return Response({"logo": ["This field is required."]}, status=status.HTTP_400_BAD_REQUEST)
        try:
            data, ext = validate_image(upload, settings.CLUB_LOGO_MAX_BYTES)
        except ImageRejected as e:
            return Response({"logo": [str(e)]}, status=status.HTTP_400_BAD_REQUEST)
        old = club.logo_image.name
        club.logo_image.save(f"logo.{ext}", ContentFile(data), save=False)
        club.save(update_fields=["logo_image", "updated_at"])
        if old:
            club.logo_image.storage.delete(old)
        return Response(ClubPublicSerializer(club_queryset(request.user).get(pk=club.pk)).data)

    @extend_schema(request=None, responses={204: None})
    def delete(self, request, slug):
        club = self.get_club(request, slug)
        old = club.logo_image.name
        if old:
            club.logo_image = ""
            club.save(update_fields=["logo_image", "updated_at"])
            club.logo_image.storage.delete(old)
        return Response(status=status.HTTP_204_NO_CONTENT)


class ClubCoverView(APIView):
    """Upload/replace (PUT, multipart field `cover`) or remove (DELETE) the club cover photo. Owner operator only."""

    permission_classes = [IsClubOperator]
    parser_classes = [MultiPartParser, FormParser]

    def get_club(self, request, slug):
        club = get_object_or_404(Club, slug=slug)
        if club.operator_id != request.user.id:
            raise PermissionDenied("Only this club's operator can change its cover photo.")
        return club

    @extend_schema(request=ClubCoverUploadSerializer, responses=ClubPublicSerializer)
    def put(self, request, slug):
        club = self.get_club(request, slug)
        upload = request.FILES.get("cover")
        if upload is None:
            return Response({"cover": ["This field is required."]}, status=status.HTTP_400_BAD_REQUEST)
        try:
            data, ext = validate_image(upload, settings.CLUB_COVER_MAX_BYTES)
        except ImageRejected as e:
            return Response({"cover": [str(e)]}, status=status.HTTP_400_BAD_REQUEST)
        old = club.cover_image.name
        club.cover_image.save(f"cover.{ext}", ContentFile(data), save=False)
        club.save(update_fields=["cover_image", "updated_at"])
        if old:
            club.cover_image.storage.delete(old)
        return Response(ClubPublicSerializer(club_queryset(request.user).get(pk=club.pk)).data)

    @extend_schema(request=None, responses={204: None})
    def delete(self, request, slug):
        club = self.get_club(request, slug)
        old = club.cover_image.name
        if old:
            club.cover_image = ""
            club.save(update_fields=["cover_image", "updated_at"])
            club.cover_image.storage.delete(old)
        return Response(status=status.HTTP_204_NO_CONTENT)


class ClubFollowView(APIView):
    permission_classes = [IsStudent]

    def _profile_and_club(self, request, slug):
        club = get_object_or_404(Club, slug=slug)
        return getattr(request.user, "student_profile", None), club

    @extend_schema(request=None, responses=inline_serializer("FollowState", {
        "following": serializers.BooleanField(), "follower_count": serializers.IntegerField()}))
    def post(self, request, slug):
        profile, club = self._profile_and_club(request, slug)
        if profile is None:
            return Response({"detail": "Student profile not found."}, status=status.HTTP_400_BAD_REQUEST)
        _, created = ClubFollow.objects.get_or_create(student=profile, club=club)
        return Response(
            {"following": True, "follower_count": club.follows.count()},
            status=status.HTTP_201_CREATED if created else status.HTTP_200_OK,
        )

    @extend_schema(request=None, responses={204: None})
    def delete(self, request, slug):
        profile, club = self._profile_and_club(request, slug)
        if profile is not None:
            ClubFollow.objects.filter(student=profile, club=club).delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class ClubMembershipView(APIView):
    """Student's own membership with a club: request / status / leave."""

    permission_classes = [IsStudent]

    def _ctx(self, request, slug):
        club = get_object_or_404(Club, slug=slug)
        return getattr(request.user, "student_profile", None), club

    @staticmethod
    def _state(m):
        return {"status": m.status if m else None, "requested_at": m.requested_at if m else None}

    @extend_schema(responses=inline_serializer("MembershipState", {
        "status": serializers.CharField(allow_null=True),
        "requested_at": serializers.DateTimeField(allow_null=True)}))
    def get(self, request, slug):
        profile, club = self._ctx(request, slug)
        m = ClubMembership.objects.filter(student=profile, club=club).first() if profile else None
        return Response(self._state(m))

    @extend_schema(request=None, responses={
        200: inline_serializer("MembershipStateExisting", {
            "status": serializers.CharField(), "requested_at": serializers.DateTimeField()}),
        201: inline_serializer("MembershipStateRequested", {
            "status": serializers.CharField(), "requested_at": serializers.DateTimeField()}),
    })
    def post(self, request, slug):
        profile, club = self._ctx(request, slug)
        if profile is None:
            return Response({"detail": "Student profile not found."}, status=status.HTTP_400_BAD_REQUEST)
        m, created = ClubMembership.objects.get_or_create(student=profile, club=club)
        code = status.HTTP_201_CREATED
        if not created:
            if m.status in (ClubMembership.Status.PENDING, ClubMembership.Status.APPROVED):
                code = status.HTTP_200_OK  # already requested or a member: no change
            else:  # rejected / left / removed: rejoin resets the same row
                m.status = ClubMembership.Status.PENDING
                m.requested_at = timezone.now()
                m.reviewed_at = None
                m.reviewed_by = None
                m.save()
        if code == status.HTTP_201_CREATED:  # new request or re-request
            notify.notify_membership_request(m)
        return Response(self._state(m), status=code)

    @extend_schema(request=None, responses={204: None})
    def delete(self, request, slug):
        profile, club = self._ctx(request, slug)
        m = ClubMembership.objects.filter(student=profile, club=club).first() if profile else None
        if m and m.status in (ClubMembership.Status.PENDING, ClubMembership.Status.APPROVED):
            m.status = ClubMembership.Status.LEFT
            m.save(update_fields=["status"])
        return Response(status=status.HTTP_204_NO_CONTENT)

def owned_club(request, slug):
    club = get_object_or_404(Club, slug=slug)
    if club.operator_id != request.user.id:
        raise PermissionDenied("Only this club's operator can do this.")
    return club


class OperatorMembershipListView(generics.ListAPIView):
    serializer_class = MembershipSerializer
    pagination_class = ClubPagination
    permission_classes = [IsClubOperator]
    list_status = None
    list_ordering = ()

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return ClubMembership.objects.none()
        club = owned_club(self.request, self.kwargs["slug"])
        return (ClubMembership.objects.filter(club=club, status=self.list_status)
                .select_related("student").order_by(*self.list_ordering))


class ClubMemberListView(OperatorMembershipListView):
    list_status = ClubMembership.Status.APPROVED
    list_ordering = ("student__full_name",)


class ClubMembershipRequestListView(OperatorMembershipListView):
    list_status = ClubMembership.Status.PENDING
    list_ordering = ("requested_at",)


class MembershipReviewView(APIView):
    permission_classes = [IsClubOperator]
    new_status = None
    verb = ""

    @extend_schema(request=None, responses=MembershipSerializer)
    def post(self, request, slug, pk):
        club = owned_club(request, slug)
        with transaction.atomic():
            m = get_object_or_404(ClubMembership.objects.select_for_update(), pk=pk, club=club)
            if m.status != ClubMembership.Status.PENDING:
                return Response({"detail": f"Only pending requests can be {self.verb}."},
                                status=status.HTTP_409_CONFLICT)
            m.status = self.new_status
            m.reviewed_at = timezone.now()
            m.reviewed_by = request.user
            m.save()
            notify.notify_membership_decision(m, self.verb)
        return Response(MembershipSerializer(m).data)


class MembershipApproveView(MembershipReviewView):
    new_status = ClubMembership.Status.APPROVED
    verb = "approved"


class MembershipRejectView(MembershipReviewView):
    new_status = ClubMembership.Status.REJECTED
    verb = "rejected"


class MembershipRemoveView(APIView):
    permission_classes = [IsClubOperator]

    @extend_schema(request=None, responses={204: None})
    def delete(self, request, slug, pk):
        club = owned_club(request, slug)
        with transaction.atomic():
            m = get_object_or_404(ClubMembership.objects.select_for_update(), pk=pk, club=club)
            if m.status != ClubMembership.Status.APPROVED:
                return Response({"detail": "Only approved members can be removed."},
                                status=status.HTTP_409_CONFLICT)
            m.status = ClubMembership.Status.REMOVED
            m.reviewed_at = timezone.now()
            m.reviewed_by = request.user
            m.save()
            notify.notify_membership_decision(m, "removed")
        return Response(status=status.HTTP_204_NO_CONTENT)