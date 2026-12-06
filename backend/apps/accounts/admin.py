from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as DjangoUserAdmin
from django.contrib.auth.forms import AdminUserCreationForm, UserChangeForm

from .models import Interest, StudentProfile, User, ValidStudentRecord

# Walkthrough screen 30 (Anik, 2026-12-06): the Users page uses Django's own user admin, so the password is
# shown as a hashed value with a "change password" form instead of a raw, editable text field.


class JnUUserCreationForm(AdminUserCreationForm):
    class Meta:
        model = User
        fields = ("email", "role")


class JnUUserChangeForm(UserChangeForm):
    class Meta:
        model = User
        fields = "__all__"


@admin.register(User)
class UserAdmin(DjangoUserAdmin):
    form = JnUUserChangeForm
    add_form = JnUUserCreationForm
    list_display = ("email", "role", "is_active", "is_staff", "created_at")
    list_filter = ("role", "is_active", "is_staff", "is_superuser")
    search_fields = ("email", "student_profile__full_name", "student_profile__jnu_student_id")
    ordering = ("email",)
    readonly_fields = ("last_login", "created_at", "updated_at")
    fieldsets = (
        (None, {"fields": ("email", "password")}),
        ("Role", {"fields": ("role",)}),
        ("Access", {"fields": ("is_active", "is_staff", "is_superuser", "groups", "user_permissions")}),
        ("Dates", {"fields": ("last_login", "created_at", "updated_at")}),
    )
    add_fieldsets = ((None, {"classes": ("wide",), "fields": ("email", "role", "usable_password", "password1", "password2")}),)
    filter_horizontal = ("groups", "user_permissions")


admin.site.register(ValidStudentRecord)
admin.site.register(StudentProfile)
admin.site.register(Interest)
