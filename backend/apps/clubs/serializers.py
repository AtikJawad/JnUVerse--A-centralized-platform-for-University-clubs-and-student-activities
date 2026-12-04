from rest_framework import serializers

from config.images import club_cover_url, club_logo_url
from config.api_fields import UploadImageField

from .models import Club, ClubMembership

from apps.accounts.models import Interest
from apps.accounts.serializers import InterestSerializer

class ClubPublicSerializer(serializers.ModelSerializer):
    is_verified = serializers.SerializerMethodField()
    follower_count = serializers.IntegerField(read_only=True)
    member_count = serializers.IntegerField(read_only=True)
    is_following = serializers.BooleanField(read_only=True, allow_null=True)
    my_membership = serializers.CharField(read_only=True, allow_null=True)
    interests = InterestSerializer(many=True, read_only=True)
    logo = serializers.SerializerMethodField()
    cover = serializers.SerializerMethodField()

    class Meta:
        model = Club
        fields = ["id", "name", "slug", "description", "logo", "cover", "contact_email",
                  "is_verified", "follower_count", "member_count", "is_following", "my_membership", "interests", "created_at"]

    def get_is_verified(self, obj) -> bool:
        return True  # verified on account creation

    def get_logo(self, obj) -> str | None:
        return club_logo_url(obj)

    def get_cover(self, obj) -> str | None:
        return club_cover_url(obj)


class ClubUpdateSerializer(serializers.ModelSerializer):
    interests = serializers.PrimaryKeyRelatedField(many=True, queryset=Interest.objects.all(), required=False)
    class Meta:
        model = Club
        fields = ["description", "contact_email", "interests"]  # logo / cover: PUT /api/clubs/{slug}/logo/, /cover/

class MembershipSerializer(serializers.ModelSerializer):
    student_id = serializers.CharField(source="student.jnu_student_id", read_only=True)
    name = serializers.CharField(source="student.full_name", read_only=True)
    department = serializers.CharField(source="student.department", read_only=True)
    batch = serializers.IntegerField(source="student.batch", read_only=True)
    avatar = serializers.CharField(source="student.avatar", read_only=True)  # "" when not chosen

    class Meta:
        model = ClubMembership
        fields = ["id", "student_id", "name", "department", "batch", "avatar",
                  "status", "requested_at", "reviewed_at"]

class ClubLogoUploadSerializer(serializers.Serializer):
    logo = UploadImageField()


class ClubCoverUploadSerializer(serializers.Serializer):
    cover = UploadImageField()
