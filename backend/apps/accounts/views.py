from rest_framework import status
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.permissions import IsAuthenticated
from rest_framework_simplejwt.tokens import RefreshToken

from drf_spectacular.utils import extend_schema, inline_serializer
from rest_framework import serializers

from .serializers import ClubRegistrationSerializer, ClubSerializer, StudentRegistrationSerializer, UserSerializer, LoginSerializer, InterestIdsSerializer, InterestListSerializer, ProfileUpdateSerializer, PasswordChangeSerializer
from .constants import DEPARTMENTS
from .models import Interest
from .permissions import IsStudent
from .throttles import LoginIPThrottle, LoginIdentifierThrottle, PasswordChangeThrottle, RegistrationThrottle

class StudentRegisterView(APIView):
    authentication_classes = []
    throttle_classes = [RegistrationThrottle]
    permission_classes = [AllowAny]

    @extend_schema(request=StudentRegistrationSerializer, responses={201: UserSerializer})

    def post(self, request):
        serializer = StudentRegistrationSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        return Response(UserSerializer(user).data, status=status.HTTP_201_CREATED)

class ClubRegisterView(APIView):
    authentication_classes = []
    throttle_classes = [RegistrationThrottle]
    permission_classes = [AllowAny]

    @extend_schema(
        request=ClubRegistrationSerializer,
        responses={201: inline_serializer("ClubRegistrationResponse", {
            "user": UserSerializer(), "club": ClubSerializer()})},
    )

    def post(self, request):
        serializer = ClubRegistrationSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        club = serializer.save()
        return Response(
            {"user": UserSerializer(club.operator).data, "club": ClubSerializer(club).data},
            status=status.HTTP_201_CREATED,
        )

class LoginView(APIView):
    authentication_classes = []
    throttle_classes = [LoginIPThrottle, LoginIdentifierThrottle]
    permission_classes = [AllowAny]

    @extend_schema(
        request=LoginSerializer,
        responses=inline_serializer("LoginResponse", {
            "access": serializers.CharField(), "refresh": serializers.CharField(),
            "user": UserSerializer()}),
    )

    def post(self, request):
        serializer = LoginSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.validated_data["user"]
        refresh = RefreshToken.for_user(user)
        refresh["role"] = user.role
        data = UserSerializer(user).data
        if hasattr(user, "club"):  # operators get their club too, saving a /me call
            data["club"] = ClubSerializer(user.club).data
        return Response({
            "access": str(refresh.access_token),
            "refresh": str(refresh),
            "user": data,
        })


class MeView(APIView):
    permission_classes = [IsAuthenticated]

    @extend_schema(responses=inline_serializer("MeResponse", {
        "id": serializers.UUIDField(), "email": serializers.EmailField(),
        "student_id": serializers.CharField(allow_null=True), "name": serializers.CharField(),
        "department": serializers.CharField(allow_null=True),
        "batch": serializers.IntegerField(allow_null=True),
        "role": serializers.CharField(), "avatar": serializers.CharField(allow_null=True),
        "bio": serializers.CharField(allow_null=True), "club": ClubSerializer(required=False)}))
    
    def get(self, request):
        data = UserSerializer(request.user).data
        if hasattr(request.user, "club"):
            data["club"] = ClubSerializer(request.user.club).data
        return Response(data)

    @extend_schema(request=ProfileUpdateSerializer, responses=UserSerializer)
    def patch(self, request):
        """Students change their picture and short bio (showcase Phase 6)."""
        profile = getattr(request.user, "student_profile", None)
        if profile is None:
            return Response({"detail": "Only students have a profile picture and bio."}, status=status.HTTP_403_FORBIDDEN)
        serializer = ProfileUpdateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        for field, value in serializer.validated_data.items():
            setattr(profile, field, value)
        profile.save(update_fields=list(serializer.validated_data))
        return Response(UserSerializer(request.user).data)


class PasswordChangeView(APIView):
    """POST /api/auth/me/password/ — change your own password (any signed-in account)."""

    permission_classes = [IsAuthenticated]
    throttle_classes = [PasswordChangeThrottle]

    @extend_schema(request=PasswordChangeSerializer, responses={204: None})
    def post(self, request):
        serializer = PasswordChangeSerializer(data=request.data, context={"request": request})
        serializer.is_valid(raise_exception=True)
        request.user.set_password(serializer.validated_data["password"])
        request.user.save(update_fields=["password"])
        return Response(status=status.HTTP_204_NO_CONTENT)


class DepartmentListView(APIView):
    authentication_classes = []
    permission_classes = [AllowAny]

    @extend_schema(responses=inline_serializer("DepartmentList", {
        "departments": serializers.ListField(child=serializers.CharField())}))
    def get(self, request):
        return Response({"departments": DEPARTMENTS})

class InterestListView(APIView):
    """Public: the fixed list of interests to choose from."""

    permission_classes = [AllowAny]

    @extend_schema(responses=InterestListSerializer)
    def get(self, request):
        return Response(InterestListSerializer({"interests": Interest.objects.order_by("name")}).data)


class MyInterestsView(APIView):
    """A student's own interests: read, or replace the whole selection."""

    permission_classes = [IsStudent]

    @staticmethod
    def _out(profile):
        return InterestListSerializer({"interests": profile.interests.order_by("name")}).data

    @extend_schema(responses=InterestListSerializer)
    def get(self, request):
        return Response(self._out(request.user.student_profile))

    @extend_schema(request=InterestIdsSerializer, responses=InterestListSerializer)
    def put(self, request):
        serializer = InterestIdsSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        profile = request.user.student_profile
        profile.interests.set(serializer.validated_data["interests"])
        return Response(self._out(profile))