import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import Navbar from "../components/Navbar";
import LoadingState from "../components/LoadingState";
import InterestPicker from "../components/InterestPicker";
import Avatar from "../components/Avatar";
import Input from "../components/Input";
import { authAPI, interestsAPI, extractErrorMessage } from "../services/api";
import { AVATARS, avatarUrl } from "../utils/avatars";
import HandIcon from "../components/HandIcon";

const BIO_MAX = 160;
const EMPTY_PASSWORDS = { current_password: "", password: "", password_confirm: "" };

/** First error message for each field of a DRF 400 response. */
const fieldErrors = (err) =>
  Object.fromEntries(
    Object.entries(err?.response?.data || {})
      .filter(([, v]) => Array.isArray(v))
      .map(([k, v]) => [k, v.join(" ")])
  );

/**
 * Profile — Week 7 Stage 3 (student only)
 *
 * Read-only account details from GET /api/auth/me/ and editable interests
 * (GET / PUT /api/auth/me/interests/). Interests drive club suggestions on the dashboard.
 * Walkthrough screen 12: profile picture (12 drawn avatars) and short bio (PATCH /api/auth/me/),
 * and change password (POST /api/auth/me/password/).
 */
export default function Profile() {
  const { user, refreshUser } = useAuth();

  // Picture
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickedAvatar, setPickedAvatar] = useState(user?.avatar || "");
  const [avatarSaving, setAvatarSaving] = useState(false);
  const [avatarMessage, setAvatarMessage] = useState(null); // {type, text}

  // Bio
  const [bioEditing, setBioEditing] = useState(false);
  const [bioDraft, setBioDraft] = useState(user?.bio || "");
  const [bioSaving, setBioSaving] = useState(false);
  const [bioError, setBioError] = useState("");

  // Password
  const [passwords, setPasswords] = useState(EMPTY_PASSWORDS);
  const [showPasswords, setShowPasswords] = useState(false);
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordErrors, setPasswordErrors] = useState({});
  const [passwordMessage, setPasswordMessage] = useState(null);

  const saveProfile = async (data) => {
    await authAPI.updateProfile(data);
    await refreshUser(); // navbar and dashboard pick up the new picture/bio
  };

  const handleSaveAvatar = async () => {
    setAvatarSaving(true);
    setAvatarMessage(null);
    try {
      await saveProfile({ avatar: pickedAvatar });
      setPickerOpen(false);
      setAvatarMessage({ type: "success", text: "Your picture has been updated." });
    } catch (err) {
      setAvatarMessage({ type: "error", text: extractErrorMessage(err, "Failed to save your picture.") });
    } finally {
      setAvatarSaving(false);
    }
  };

  const handleSaveBio = async () => {
    setBioSaving(true);
    setBioError("");
    try {
      await saveProfile({ bio: bioDraft.trim() });
      setBioEditing(false);
    } catch (err) {
      setBioError(fieldErrors(err).bio || extractErrorMessage(err, "Failed to save your bio."));
    } finally {
      setBioSaving(false);
    }
  };

  const handlePasswordChange = (e) => {
    const { name, value } = e.target;
    setPasswords((prev) => ({ ...prev, [name]: value }));
    setPasswordErrors((prev) => ({ ...prev, [name]: "" }));
    setPasswordMessage(null);
  };

  const handleSavePassword = async (e) => {
    e.preventDefault();
    setPasswordMessage(null);
    if (passwords.password !== passwords.password_confirm) {
      setPasswordErrors({ password_confirm: "Passwords do not match." });
      return;
    }
    setPasswordSaving(true);
    try {
      await authAPI.changePassword(passwords);
      setPasswords(EMPTY_PASSWORDS);
      setPasswordErrors({});
      setPasswordMessage({ type: "success", text: "Your password has been changed. Use the new one next time you sign in." });
    } catch (err) {
      const errors = fieldErrors(err);
      setPasswordErrors(errors);
      if (Object.keys(errors).length === 0) {
        setPasswordMessage({ type: "error", text: extractErrorMessage(err, "Failed to change your password.") });
      }
    } finally {
      setPasswordSaving(false);
    }
  };

  const [savedIds, setSavedIds] = useState([]);
  const [draftIds, setDraftIds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [saveSuccess, setSaveSuccess] = useState("");

  const loadInterests = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const res = await interestsAPI.getMine();
      const ids = (res.data?.interests || []).map((i) => i.id);
      setSavedIds(ids);
      setDraftIds(ids);
    } catch (err) {
      setLoadError(extractErrorMessage(err, "Failed to load your interests."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadInterests();
  }, [loadInterests]);

  const isDirty = useMemo(() => {
    if (savedIds.length !== draftIds.length) return true;
    const saved = new Set(savedIds);
    return draftIds.some((id) => !saved.has(id));
  }, [savedIds, draftIds]);

  const handleChange = (ids) => {
    setDraftIds(ids);
    setSaveSuccess("");
    setSaveError("");
  };

  const handleSave = async () => {
    setSaving(true);
    setSaveError("");
    setSaveSuccess("");
    try {
      const res = await interestsAPI.setMine(draftIds);
      const ids = (res.data?.interests || []).map((i) => i.id);
      setSavedIds(ids);
      setDraftIds(ids);
      setSaveSuccess(
        ids.length > 0
          ? "Your interests have been saved. Club suggestions on your dashboard will use them."
          : "Your interests have been cleared."
      );
    } catch (err) {
      setSaveError(extractErrorMessage(err, "Failed to save your interests."));
    } finally {
      setSaving(false);
    }
  };

  const details = [
    { label: "Full Name", value: user?.name, icon: "badge" },
    { label: "Student ID", value: user?.student_id, icon: "fingerprint" },
    { label: "Email", value: user?.email, icon: "mail" },
    { label: "Department", value: user?.department, icon: "school" },
    { label: "Batch", value: user?.batch ? `Batch ${user.batch}` : null, icon: "calendar_month" },
  ];

  return (
    <div className="min-h-screen bg-canvas-base text-on-surface antialiased flex flex-col justify-between selection:bg-surface-variant selection:text-primary">
      <Navbar />

      <main className="w-full pt-20 bg-canvas-base flex-1">
        <div className="w-full max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-12 py-8 flex flex-col gap-8">
          {/* PAGE HEADER */}
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-2">
            <div className="flex flex-col max-w-2xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-surface-lavender w-fit mb-2 shadow-xs">
                <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
                <span className="text-xs text-primary font-bold tracking-wider uppercase">
                  Student Profile
                </span>
              </div>
              <h1 className="text-3xl sm:text-4xl lg:text-[44px] text-on-surface tracking-tight font-extrabold leading-tight">
                Your profile,{" "}
                <span className="bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
                  your interests.
                </span>
              </h1>
              <p className="text-base sm:text-lg text-text-muted mt-2 leading-relaxed">
                Choose what you care about and we will suggest clubs that match.
              </p>
            </div>
            <div className="flex items-center gap-2 self-start lg:self-auto shrink-0">
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-surface-lavender hover:bg-surface-variant text-primary text-xs font-bold shadow-xs hover:shadow-md hover:-translate-y-0.5 transition-all duration-200"
              >
                <span className="material-symbols-outlined text-[18px]">dashboard</span>
                <span>Back to Dashboard</span>
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* LEFT: Account details (read-only) */}
            <section
              aria-labelledby="account-heading"
              className="lg:col-span-5 bg-surface-white rounded-2xl p-6 sm:p-8 shadow-[0_4px_20px_-2px_rgba(43,52,185,0.04)] border border-border-subtle flex flex-col gap-5"
            >
              {/* Picture and bio (walkthrough screen 12) */}
              <div className="flex flex-col items-center text-center gap-3 pb-5 border-b border-border-subtle">
                <Avatar avatar={user?.avatar} name={user?.name} className="w-28 h-28 shadow-md" textClass="text-3xl" />
                <div>
                  <p className="text-lg font-bold text-on-surface">{user?.name}</p>
                  {!bioEditing && (
                    <p className={`text-sm mt-1 max-w-sm ${user?.bio ? "text-on-surface-variant" : "text-text-muted italic"}`}>
                      {user?.bio || "No bio yet."}
                    </p>
                  )}
                </div>

                {bioEditing ? (
                  <div className="w-full flex flex-col gap-2 text-left">
                    <label htmlFor="bio" className="text-xs font-semibold uppercase tracking-wide text-on-surface">
                      About me
                    </label>
                    <textarea
                      id="bio"
                      rows={3}
                      maxLength={BIO_MAX}
                      value={bioDraft}
                      onChange={(e) => {
                        setBioDraft(e.target.value);
                        setBioError("");
                      }}
                      placeholder="e.g. CSE student who loves robots and photography"
                      className="w-full p-3 rounded-xl border border-border-subtle bg-surface-white text-sm text-on-surface placeholder:text-text-muted focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/15 resize-none"
                    />
                    <div className="flex items-center justify-between text-[11px] text-text-muted">
                      <span className={bioError ? "text-error font-medium" : ""}>{bioError || "Shown on your profile."}</span>
                      <span>{bioDraft.length}/{BIO_MAX}</span>
                    </div>
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setBioEditing(false);
                          setBioDraft(user?.bio || "");
                          setBioError("");
                        }}
                        className="px-4 py-2 rounded-full text-xs font-semibold text-text-muted hover:text-on-surface hover:bg-surface-lavender transition-colors"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={handleSaveBio}
                        disabled={bioSaving}
                        className="px-5 py-2 rounded-full bg-primary hover:bg-primary-hover text-white text-xs font-bold shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all disabled:opacity-50"
                      >
                        {bioSaving ? "Saving..." : "Save bio"}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setPickedAvatar(user?.avatar || "");
                        setPickerOpen((open) => !open);
                        setAvatarMessage(null);
                      }}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-primary text-white text-xs font-bold shadow-sm hover:bg-primary-hover hover:shadow-md hover:-translate-y-0.5 transition-all"
                    >
                      <span className="material-symbols-outlined text-[16px]">face</span>
                      Change picture
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setBioDraft(user?.bio || "");
                        setBioEditing(true);
                      }}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-surface-lavender text-primary text-xs font-bold hover:bg-surface-variant hover:shadow-md hover:-translate-y-0.5 transition-all"
                    >
                      <span className="material-symbols-outlined text-[16px]">edit</span>
                      {user?.bio ? "Edit bio" : "Add a bio"}
                    </button>
                  </div>
                )}

                {avatarMessage && !pickerOpen && (
                  <p role="status" className={`text-xs font-semibold ${avatarMessage.type === "error" ? "text-error" : "text-emerald-700"}`}>
                    {avatarMessage.text}
                  </p>
                )}

                {/* Picture picker: 12 drawn students */}
                {pickerOpen && (
                  <div className="w-full mt-1 p-4 rounded-2xl bg-canvas-base border border-border-subtle text-left">
                    <p className="text-xs font-semibold text-on-surface mb-3">Choose your picture</p>
                    <div role="radiogroup" aria-label="Profile picture" className="grid grid-cols-4 sm:grid-cols-6 gap-2.5">
                      {AVATARS.map((a) => {
                        const on = pickedAvatar === a.key;
                        return (
                          <button
                            key={a.key}
                            type="button"
                            role="radio"
                            aria-checked={on}
                            aria-label={a.label}
                            title={a.label}
                            onClick={() => setPickedAvatar(a.key)}
                            className={`relative rounded-full transition-all hover:-translate-y-0.5 hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${
                              on ? "ring-4 ring-primary ring-offset-2 ring-offset-canvas-base" : ""
                            }`}
                          >
                            <img src={avatarUrl(a.key)} alt="" className="w-full aspect-square rounded-full" />
                            {on && (
                              <span className="absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full bg-primary text-white flex items-center justify-center shadow-sm">
                                <span className="material-symbols-outlined text-[14px]">check</span>
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                    {avatarMessage?.type === "error" && (
                      <p role="alert" className="text-xs text-error mt-3">{avatarMessage.text}</p>
                    )}
                    <div className="flex flex-wrap items-center justify-between gap-2 mt-4">
                      <button
                        type="button"
                        onClick={() => setPickedAvatar("")}
                        disabled={!pickedAvatar}
                        className="px-3 py-2 rounded-full text-xs font-semibold text-text-muted hover:text-rose-600 transition-colors disabled:opacity-40"
                      >
                        Use my initials
                      </button>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setPickerOpen(false)}
                          className="px-4 py-2 rounded-full text-xs font-semibold text-text-muted hover:text-on-surface hover:bg-surface-lavender transition-colors"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={handleSaveAvatar}
                          disabled={avatarSaving || pickedAvatar === (user?.avatar || "")}
                          className="px-5 py-2 rounded-full bg-primary hover:bg-primary-hover text-white text-xs font-bold shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all disabled:opacity-50"
                        >
                          {avatarSaving ? "Saving..." : "Save picture"}
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div className="pb-4 border-b border-border-subtle">
                <h2 id="account-heading" className="text-base font-bold text-on-surface">
                  Account Details
                </h2>
                <p className="text-xs text-text-muted mt-0.5">
                  Verified against JnU student records. These details cannot be changed here.
                </p>
              </div>

              <dl className="flex flex-col gap-3">
                {details.map((item) => (
                  <div
                    key={item.label}
                    className="p-3.5 rounded-xl bg-canvas-base border border-border-subtle/80 flex items-center gap-3"
                  >
                    <div className="w-8 h-8 rounded-lg flex items-center justify-center text-primary shrink-0 bg-surface-white border border-border-subtle shadow-[0_6px_16px_-8px_rgba(43,52,185,0.25)]">
                      <HandIcon name={item.icon} className="w-[23px] h-[23px] text-[18px]" />
                    </div>
                    <div className="flex flex-col min-w-0">
                      <dt className="text-[11px] text-text-muted">{item.label}</dt>
                      <dd className="text-xs font-semibold text-on-surface truncate">
                        {item.value || "—"}
                      </dd>
                    </div>
                  </div>
                ))}
              </dl>

              <Link
                to="/my-activity"
                className="p-3.5 rounded-xl bg-surface-lavender/60 hover:bg-surface-lavender border border-border-subtle/80 hover:border-primary/30 hover:shadow-md flex items-center justify-between gap-3 transition-all"
              >
                <span className="flex items-center gap-3">
                  <span className="w-8 h-8 rounded-lg bg-surface-white flex items-center justify-center text-primary shrink-0">
                    <HandIcon name="insights" className="w-[23px] h-[23px] text-[18px]" />
                  </span>
                  <span className="flex flex-col">
                    <span className="text-xs font-bold text-on-surface">Your campus activity</span>
                    <span className="text-[11px] text-text-muted">Activity score, events attended and ratings given</span>
                  </span>
                </span>
                <span className="material-symbols-outlined text-[18px] text-primary">arrow_forward</span>
              </Link>
            </section>

            {/* RIGHT: Interests (editable) and password */}
            <div className="lg:col-span-7 flex flex-col gap-8">
            <section
              aria-labelledby="interests-heading"
              className="bg-surface-white rounded-2xl p-6 sm:p-8 shadow-[0_4px_20px_-2px_rgba(43,52,185,0.04)] border border-border-subtle flex flex-col gap-5"
            >
              <div className="pb-4 border-b border-border-subtle flex items-start justify-between gap-4">
                <div>
                  <h2 id="interests-heading" className="text-base font-bold text-on-surface">
                    Your Interests
                  </h2>
                  <p className="text-xs text-text-muted mt-0.5">
                    Clubs that share at least one of your interests appear in your dashboard suggestions.
                  </p>
                </div>
                {!loading && !loadError && (
                  <span className="shrink-0 px-2.5 py-1 rounded-full bg-surface-lavender text-primary text-[11px] font-bold">
                    {draftIds.length} selected
                  </span>
                )}
              </div>

              {loading && <LoadingState message="Loading your interests..." />}

              {!loading && loadError && (
                <div className="p-4 rounded-xl bg-error-container text-on-error-container text-xs flex items-center justify-between gap-3">
                  <span>{loadError}</span>
                  <button
                    type="button"
                    onClick={loadInterests}
                    className="px-3 py-1.5 rounded-full bg-surface-white text-on-surface text-xs font-semibold shrink-0"
                  >
                    Retry
                  </button>
                </div>
              )}

              {!loading && !loadError && (
                <>
                  <InterestPicker
                    value={draftIds}
                    onChange={handleChange}
                    disabled={saving}
                    label="Your interests"
                  />

                  {saveError && (
                    <p className="text-xs text-error" role="alert">
                      {saveError}
                    </p>
                  )}
                  {saveSuccess && (
                    <p className="text-xs text-emerald-700 font-semibold" role="status">
                      {saveSuccess}
                    </p>
                  )}

                  {isDirty && (
                    <p role="status" className="flex items-center gap-1.5 text-xs font-semibold text-amber-800">
                      <span className="material-symbols-outlined text-[16px]">edit_note</span>
                      You have unsaved changes.
                    </p>
                  )}

                  {/* phone: Clear all + Discard in one row, Save full width below */}
                  <div className="pt-4 border-t border-border-subtle flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div className="flex items-center justify-between sm:justify-start gap-2">
                      <button
                        type="button"
                        onClick={() => handleChange([])}
                        disabled={saving || draftIds.length === 0}
                        className="px-4 py-2 rounded-full text-xs font-semibold text-text-muted hover:text-rose-600 hover:bg-rose-50 transition-colors disabled:opacity-40 whitespace-nowrap"
                      >
                        Clear all
                      </button>
                      <button
                        type="button"
                        onClick={() => handleChange(savedIds)}
                        disabled={saving || !isDirty}
                        className="sm:hidden px-4 py-2 rounded-full text-xs font-semibold text-text-muted hover:text-on-surface hover:bg-surface-lavender transition-colors disabled:opacity-40 whitespace-nowrap"
                      >
                        Discard changes
                      </button>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleChange(savedIds)}
                        disabled={saving || !isDirty}
                        className="hidden sm:inline-flex px-5 py-2 rounded-full text-xs font-semibold text-text-muted hover:text-on-surface hover:bg-surface-lavender transition-colors disabled:opacity-40 whitespace-nowrap"
                      >
                        Discard changes
                      </button>
                      <button
                        type="button"
                        onClick={handleSave}
                        disabled={saving || !isDirty}
                        className="w-full sm:w-auto justify-center px-6 py-2.5 rounded-full bg-primary hover:bg-primary-hover text-white text-xs font-bold shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all disabled:opacity-50 disabled:hover:translate-y-0 disabled:hover:shadow-sm flex items-center gap-1.5 whitespace-nowrap"
                      >
                        <span className="material-symbols-outlined text-[16px]">save</span>
                        {saving ? "Saving..." : "Save Interests"}
                      </button>
                    </div>
                  </div>
                </>
              )}
            </section>

            {/* Change password (walkthrough screen 12) */}
            <section
              aria-labelledby="password-heading"
              className="bg-surface-white rounded-2xl p-6 sm:p-8 shadow-[0_4px_20px_-2px_rgba(43,52,185,0.04)] border border-border-subtle flex flex-col gap-5"
            >
              <div className="pb-4 border-b border-border-subtle">
                <h2 id="password-heading" className="text-base font-bold text-on-surface">
                  Change password
                </h2>
                <p className="text-xs text-text-muted mt-0.5">Enter your current password, then the new one twice.</p>
              </div>
              <form onSubmit={handleSavePassword} className="flex flex-col gap-4" noValidate>
                <Input
                  label="Current password"
                  id="current_password"
                  name="current_password"
                  type={showPasswords ? "text" : "password"}
                  autoComplete="current-password"
                  value={passwords.current_password}
                  onChange={handlePasswordChange}
                  placeholder="Your current password"
                  error={passwordErrors.current_password}
                  required
                  disabled={passwordSaving}
                  icon={<span className="material-symbols-outlined text-[20px]">lock</span>}
                  rightElement={
                    <button
                      type="button"
                      onClick={() => setShowPasswords((v) => !v)}
                      className="p-1 rounded-lg text-text-muted hover:text-on-surface hover:bg-surface-lavender transition"
                      aria-label={showPasswords ? "Hide passwords" : "Show passwords"}
                    >
                      <span className="material-symbols-outlined text-[19px]">{showPasswords ? "visibility_off" : "visibility"}</span>
                    </button>
                  }
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Input
                    label="New password"
                    id="new_password"
                    name="password"
                    type={showPasswords ? "text" : "password"}
                    autoComplete="new-password"
                    value={passwords.password}
                    onChange={handlePasswordChange}
                    placeholder="At least 8 characters"
                    error={passwordErrors.password}
                    helperText="At least 8 characters, not all numbers and not a common password"
                    required
                    disabled={passwordSaving}
                    icon={<span className="material-symbols-outlined text-[20px]">key</span>}
                  />
                  <Input
                    label="Confirm new password"
                    id="new_password_confirm"
                    name="password_confirm"
                    type={showPasswords ? "text" : "password"}
                    autoComplete="new-password"
                    value={passwords.password_confirm}
                    onChange={handlePasswordChange}
                    placeholder="Type the new password again"
                    error={passwordErrors.password_confirm}
                    required
                    disabled={passwordSaving}
                    icon={<span className="material-symbols-outlined text-[20px]">verified_user</span>}
                  />
                </div>
                {passwordMessage && (
                  <p role={passwordMessage.type === "error" ? "alert" : "status"} className={`text-xs font-semibold ${passwordMessage.type === "error" ? "text-error" : "text-emerald-700"}`}>
                    {passwordMessage.text}
                  </p>
                )}
                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={passwordSaving || !passwords.current_password || !passwords.password || !passwords.password_confirm}
                    className="w-full sm:w-auto justify-center px-6 py-2.5 rounded-full bg-primary hover:bg-primary-hover text-white text-xs font-bold shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all disabled:opacity-50 disabled:hover:translate-y-0 flex items-center gap-1.5"
                  >
                    <span className="material-symbols-outlined text-[16px]">key</span>
                    {passwordSaving ? "Changing..." : "Change password"}
                  </button>
                </div>
              </form>
            </section>
            </div>
          </div>
        </div>
      </main>

      <footer className="w-full bg-surface-container-low border-t border-border-subtle mt-16">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-text-muted">
            <p>© 2026 JnUVerse · A student project for Jagannath University</p>
            <p>
              Centralized Student &amp; Club Portal · <a href="https://www.streamlinehq.com" target="_blank" rel="noopener noreferrer" className="inline-flex items-center min-h-6 hover:text-primary underline-offset-2 hover:underline">Icons by Streamline</a>
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
