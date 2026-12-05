import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import api, { extractErrorMessage } from "../services/api";
import Input from "../components/Input";
import Button from "../components/Button";
import ErrorAlert from "../components/ErrorAlert";
import JnUHubMark from "../components/JnUHubMark";
import HandIcon from "../components/HandIcon";

const HIGHLIGHT_DESCRIPTIONS = [
  "Publish events, manage members and see who registered, all from one dashboard.",
  "Send notices to everyone, your followers, your members or one department.",
  "Approve membership requests, mark attendance and see how your events performed.",
];

export default function RegisterClub() {
  const navigate = useNavigate();

  // Form State
  const [formData, setFormData] = useState({
    club_name: "",
    email: "",
    description: "",
    contact_email: "",
    password: "",
    password_confirm: "",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const [termsError, setTermsError] = useState(false); // shown next to the checkbox, not at the top

  // Status & Error States
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [generalError, setGeneralError] = useState("");
  const [registrationSuccess, setRegistrationSuccess] = useState(null);

  // Showcase Highlight Carousel Slide (Auto-cycles every 4.5s)
  const [activeSlide, setActiveSlide] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % HIGHLIGHT_DESCRIPTIONS.length);
    }, 4500);
    return () => clearInterval(timer);
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));

    if (fieldErrors[name]) {
      setFieldErrors((prev) => {
        const copy = { ...prev };
        delete copy[name];
        return copy;
      });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setGeneralError("");
    setFieldErrors({});

    if (!agreedToTerms) {
      setTermsError(true);
      return;
    }

    if (formData.password !== formData.password_confirm) {
      setFieldErrors({ password_confirm: "Passwords do not match." });
      return;
    }

    setIsSubmitting(true);

    try {
      const payload = {
        club_name: formData.club_name.trim(),
        email: formData.email.trim().toLowerCase(),
        description: formData.description.trim(),
        contact_email: formData.contact_email.trim().toLowerCase(),
        password: formData.password,
        password_confirm: formData.password_confirm,
      };

      const response = await api.post("/api/auth/register/club/", payload);
      setRegistrationSuccess(response.data);
    } catch (error) {
      if (error.response?.data && typeof error.response.data === "object") {
        const data = error.response.data;
        const newFieldErrors = {};
        const otherErrors = [];

        Object.entries(data).forEach(([key, val]) => {
          const formattedVal = Array.isArray(val) ? val.join(" ") : String(val);
          if (key === "non_field_errors") {
            otherErrors.push(formattedVal);
          } else if (
            [
              "club_name",
              "email",
              "description",
              "contact_email",
              "password",
              "password_confirm",
            ].includes(key)
          ) {
            newFieldErrors[key] = formattedVal;
          } else {
            otherErrors.push(`${key}: ${formattedVal}`);
          }
        });

        setFieldErrors(newFieldErrors);
        if (otherErrors.length > 0) {
          setGeneralError(otherErrors.join(" | "));
        } else if (Object.keys(newFieldErrors).length === 0) {
          setGeneralError(extractErrorMessage(error, "Club registration failed."));
        }
      } else {
        setGeneralError(
          extractErrorMessage(
            error,
            "Registration failed. Please check your club credentials."
          )
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-canvas-base flex flex-col justify-between selection:bg-surface-variant selection:text-primary">
      {/* Top Header */}
      <header className="w-full bg-surface-white/80 backdrop-blur-xl border-b border-border-subtle sticky top-0 z-50">
        <div className="max-w-[1360px] mx-auto px-6 lg:px-12 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2 group">
            <JnUHubMark variant="header" className="group-hover:scale-105" />
            <span className="text-xl font-bold tracking-tight text-on-surface">
              JnU<span className="text-primary">Verse</span>
            </span>
          </Link>
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold text-on-surface-variant hover:text-primary hover:bg-surface-lavender transition-colors whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-[16px]">arrow_back</span>
            Back to home
          </Link>
        </div>
      </header>

      {/* Main Content Area: Aligned Two-Column Architecture */}
      <main className="flex-1 flex items-center justify-center py-6 sm:py-8 lg:py-10 px-4 sm:px-6 lg:px-12">
        <div className="max-w-[1280px] w-full grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 xl:gap-12 items-start">
          {/* ============================================================= */}
          {/* RIGHT SIDE (Desktop): JnUVerse Orbital Showcase Illustration  */}
          {/* On mobile: displayed below the form via order-2               */}
          {/* ============================================================= */}
          <div className="lg:col-span-6 order-2 lg:order-2 w-full flex justify-center">
            <div className="w-full max-w-[580px] lg:max-w-none rounded-3xl lg:rounded-[2.5rem] bg-gradient-to-b from-[#e8ecff] via-[#f0f3ff] to-[#e4e9fc] border border-white/80 p-6 sm:p-8 xl:p-10 shadow-elevated flex flex-col justify-between items-center text-center relative overflow-hidden min-h-[520px] sm:min-h-[560px] lg:min-h-[600px]">
              {/* Soft ambient inner glows */}
              <div className="absolute -top-24 -right-24 w-80 h-80 rounded-full bg-primary/10 blur-3xl pointer-events-none" />
              <div className="absolute -bottom-24 -left-24 w-80 h-80 rounded-full bg-secondary/15 blur-3xl pointer-events-none" />

              {/* Top Showcase Headline & Statistics Badges */}
              <div className="relative z-10 w-full text-center flex flex-col items-center space-y-2">
                <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-on-surface">
                  Empower Your{" "}
                  <span className="text-primary font-extrabold">Campus Society</span>
                </h2>
                <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                  {/* what a club gets (Anik: no club count here) */}
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface-white/90 backdrop-blur-md text-on-surface font-semibold text-xs shadow-xs border border-border-subtle">
                    <span className="material-symbols-outlined text-[14px] text-primary" aria-hidden="true">dashboard</span>
                    Events · Members · Notices
                  </span>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface-white/90 backdrop-blur-md text-primary font-semibold text-xs shadow-xs border border-border-subtle">
                    <span className="material-symbols-outlined text-[14px]" aria-hidden="true">badge</span>
                    One Operator Account per Club
                  </span>
                </div>
              </div>

              {/* Central Orbital Network Canvas */}
              <div className="relative z-10 w-full flex items-center justify-center my-auto py-6">
                <div className="relative w-[280px] h-[280px] sm:w-[350px] sm:h-[350px] flex items-center justify-center">
                  {/* Outer Orbital Ring */}
                  <div className="absolute inset-0 rounded-full border border-primary/15 pointer-events-none" />
                  {/* Middle Orbital Ring */}
                  <div className="absolute inset-[44px] sm:inset-[54px] rounded-full border border-primary/20 pointer-events-none" />
                  {/* Inner Orbital Ring */}
                  <div className="absolute inset-[88px] sm:inset-[108px] rounded-full border border-primary/25 pointer-events-none" />

                  {/* Central Planet Hub */}
                  <JnUHubMark variant="orbital" />

                  {/* Orbit Node 1: Top-Left - Technology */}
                  <div className="absolute top-[28px] left-[35px] sm:top-[36px] sm:left-[45px] z-20 pointer-events-auto">
                    <div className="animate-orbit-float-2">
                      <div className="flex flex-col items-center">
                        <div
                          className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-surface-white flex items-center justify-center shadow-resting border-2 border-white hover:scale-110 hover:shadow-elevated transition-all duration-200 cursor-pointer"
                          title="Technology clubs"
                        >
                          <HandIcon name="terminal" className="w-[26px] h-[26px] text-[20px] text-[#2b34b9]" />
                        </div>
                        <span className="mt-1 px-2 py-0.5 rounded-md bg-surface-white/95 text-[10px] font-semibold text-on-surface shadow-xs whitespace-nowrap">
                          Technology
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Orbit Node 2: Top-Right - Debate */}
                  <div className="absolute top-[32px] right-[40px] sm:top-[42px] sm:right-[50px] z-20 pointer-events-auto">
                    <div className="animate-orbit-float-3">
                      <div className="flex flex-col items-center">
                        <div
                          className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-surface-white flex items-center justify-center shadow-resting border-2 border-white hover:scale-110 hover:shadow-elevated transition-all duration-200 cursor-pointer"
                          title="Debate clubs"
                        >
                          <HandIcon name="record_voice_over" className="w-[26px] h-[26px] text-[20px] text-[#4285F4]" />
                        </div>
                        <span className="mt-1 px-2 py-0.5 rounded-md bg-surface-white/95 text-[10px] font-semibold text-on-surface shadow-xs whitespace-nowrap">
                          Debate
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Orbit Node 3: Middle-Left - Photography */}
                  <div className="absolute top-[135px] left-[6px] sm:top-[160px] sm:left-[12px] z-20 pointer-events-auto">
                    <div className="animate-orbit-float-5">
                      <div className="flex flex-col items-center">
                        <div
                          className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-surface-white flex items-center justify-center shadow-resting border-2 border-white hover:scale-110 hover:shadow-elevated transition-all duration-200 cursor-pointer"
                          title="Photography clubs"
                        >
                          <HandIcon name="photo_camera" className="w-[23px] h-[23px] text-[18px] text-[#EA4335]" />
                        </div>
                        <span className="mt-1 px-2 py-0.5 rounded-md bg-surface-white/95 text-[9px] font-semibold text-on-surface shadow-xs whitespace-nowrap">
                          Photography
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Orbit Node 4: Middle-Right - Culture */}
                  <div className="absolute top-[140px] right-[8px] sm:top-[165px] sm:right-[15px] z-20 pointer-events-auto">
                    <div className="animate-orbit-float-4">
                      <div className="flex flex-col items-center">
                        <div
                          className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-surface-white flex items-center justify-center shadow-resting border-2 border-white hover:scale-110 hover:shadow-elevated transition-all duration-200 cursor-pointer"
                          title="Cultural clubs"
                        >
                          <HandIcon name="theater_comedy" className="w-[23px] h-[23px] text-[18px] text-[#9333ea]" />
                        </div>
                        <span className="mt-1 px-2 py-0.5 rounded-md bg-surface-white/95 text-[9px] font-semibold text-on-surface shadow-xs whitespace-nowrap">
                          Culture
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Orbit Node 5: Bottom-Center - Sports */}
                  <div className="absolute bottom-[20px] left-1/2 -translate-x-1/2 z-20 pointer-events-auto">
                    <div className="animate-orbit-float-7">
                      <div className="flex flex-col items-center">
                        <div
                          className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-surface-white flex items-center justify-center shadow-resting border-2 border-white hover:scale-110 hover:shadow-elevated transition-all duration-200 cursor-pointer"
                          title="Sports clubs"
                        >
                          <HandIcon name="sports_soccer" className="w-[26px] h-[26px] text-[20px] text-[#d97706]" />
                        </div>
                        <span className="mt-1 px-2 py-0.5 rounded-md bg-surface-white/95 text-[10px] font-semibold text-on-surface shadow-xs whitespace-nowrap">
                          Sports
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Bottom Showcase Highlight Carousel */}
              <div className="relative z-10 w-full text-center max-w-md pt-2 flex flex-col items-center space-y-3">
                {/* every message in the same spot: the height never changes (no page jump) */}
                <div className="grid" aria-live="polite">
                  {HIGHLIGHT_DESCRIPTIONS.map((item, i) => (
                    <p
                      key={i}
                      aria-hidden={activeSlide !== i}
                      className={`[grid-area:1/1] text-xs sm:text-sm font-medium text-text-muted leading-relaxed transition-opacity duration-500 ${
                        activeSlide === i ? "opacity-100" : "opacity-0"
                      }`}
                    >
                      {item}
                    </p>
                  ))}
                </div>
                <div className="flex items-center justify-center gap-2 pt-1">
                  {HIGHLIGHT_DESCRIPTIONS.map((_, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setActiveSlide(i)}
                      aria-label={`Show message ${i + 1}`}
                      aria-current={activeSlide === i ? "true" : undefined}
                      className="group h-6 min-w-6 px-1 flex items-center justify-center rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                    >
                      <span
                        aria-hidden="true"
                        className={`block h-1.5 rounded-full transition-all duration-300 ${
                          activeSlide === i ? "w-6 bg-primary group-hover:bg-primary-hover" : "w-2 bg-primary/25 group-hover:w-3 group-hover:bg-primary/60"
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* ============================================================= */}
          {/* LEFT SIDE (Desktop): Club Registration Form                   */}
          {/* On mobile: displayed first via order-1                        */}
          {/* ============================================================= */}
          <div className="lg:col-span-6 order-1 lg:order-1 flex flex-col justify-start max-w-xl mx-auto lg:mx-0 w-full pt-1 lg:pt-0">
            {/* Registration Success State */}
            {registrationSuccess ? (
              <div className="bg-surface-white border border-border-subtle rounded-3xl p-8 text-center shadow-resting space-y-5">
                <div className="w-14 h-14 mx-auto rounded-full text-emerald-600 flex items-center justify-center bg-surface-white border border-border-subtle shadow-[0_6px_16px_-8px_rgba(43,52,185,0.25)]">
                  <HandIcon name="check_circle" className="w-[39px] h-[39px] text-[30px]" />
                </div>
                <div>
                  <h3 className="text-2xl font-bold text-on-surface">
                    Your club is registered!
                  </h3>
                  <p className="mt-2 text-sm text-text-muted leading-relaxed">
                    Welcome to JnUVerse,{" "}
                    <strong className="text-on-surface font-semibold">
                      {registrationSuccess.club?.name || formData.club_name}
                    </strong>
                    ! Sign in with{" "}
                    <strong className="text-on-surface font-semibold break-words">
                      {formData.email.trim().toLowerCase()}
                    </strong>{" "}
                    to add your logo, cover photo and interests.
                  </p>
                </div>
                <Button
                  onClick={() =>
                    navigate("/login", { state: { identifier: formData.email.trim().toLowerCase() } })
                  }
                  variant="primary"
                  className="w-full h-11"
                >
                  Sign in
                </Button>
              </div>
            ) : (
              <>
                {/* Clean Form Header — Without unwanted portal badge or sign-in link */}
                <div className="mb-6">
                  <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-on-surface">
                    Register your club<span className="text-primary">.</span>
                  </h1>
                  <p className="text-sm text-text-muted mt-1.5 leading-relaxed">
                    Create the operator account that manages your club&apos;s profile,
                    members, events and notices on JnUVerse.
                  </p>
                </div>

                {/* General DRF Error Banner */}
                <ErrorAlert
                  message={generalError}
                  onDismiss={() => setGeneralError("")}
                  className="mb-5"
                />

                {/* Registration Form */}
                <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                  {/* Row 1: Club Name & Operator Email (2-Column Grid on sm+) */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2 gap-4">
                    <Input
                      label="Club Name"
                      id="club_name"
                      name="club_name"
                      type="text"
                      disabled={isSubmitting}
                      value={formData.club_name}
                      onChange={handleChange}
                      placeholder="e.g. Programming Club"
                      required
                      error={fieldErrors.club_name}
                      helperText="The name students will see on JnUVerse"
                      icon={
                        <span className="material-symbols-outlined text-[20px]">
                          groups
                        </span>
                      }
                    />
                    <Input
                      label="Operator Email"
                      id="email"
                      name="email"
                      type="email"
                      autoComplete="email"
                      disabled={isSubmitting}
                      value={formData.email}
                      onChange={handleChange}
                      placeholder="e.g. yourclub@gmail.com"
                      required
                      error={fieldErrors.email}
                      helperText="You will sign in with this email"
                      icon={
                        <span className="material-symbols-outlined text-[20px]">
                          badge
                        </span>
                      }
                    />
                  </div>

                  {/* Row 2: Club Description (Optional Textarea) */}
                  <div className="flex flex-col gap-1.5 w-full">
                    <div className="flex items-center justify-between">
                      <label
                        htmlFor="description"
                        className="block text-xs font-semibold tracking-wide text-on-surface uppercase"
                      >
                        Club Description{" "}
                        <span className="text-text-muted font-normal lowercase">
                          (optional)
                        </span>
                      </label>
                    </div>
                    <textarea
                      id="description"
                      name="description"
                      rows={3}
                      value={formData.description}
                      onChange={handleChange}
                      disabled={isSubmitting}
                      placeholder="What your club does, its activities and who can join"
                      className={`w-full p-3 bg-surface-white text-on-surface placeholder:text-text-muted rounded-xl font-normal text-sm transition-all duration-200 outline-none shadow-xs resize-none leading-relaxed border ${
                        fieldErrors.description
                          ? "border-error bg-error-container/10 focus:border-error focus:ring-2 focus:ring-error/20"
                          : "border-border-subtle focus:border-primary focus:ring-2 focus:ring-primary/15"
                      } disabled:bg-surface-lavender/40 disabled:cursor-not-allowed`}
                    />
                    {fieldErrors.description && (
                      <p className="text-xs font-medium text-error mt-0.5">
                        {fieldErrors.description}
                      </p>
                    )}
                  </div>

                  {/* Row 3: Contact Email (Optional) */}
                  <Input
                    label="Contact Email"
                    id="contact_email"
                    name="contact_email"
                    type="email"
                    autoComplete="email"
                    disabled={isSubmitting}
                    value={formData.contact_email}
                    onChange={handleChange}
                    placeholder="e.g. info.yourclub@gmail.com"
                    error={fieldErrors.contact_email}
                    helperText="Publicly displayed on club profile for prospective members"
                    icon={
                      <span className="material-symbols-outlined text-[20px]">
                        contact_mail
                      </span>
                    }
                  />

                  {/* Row 4: Password & Confirm Password (2-Column Grid on sm+) */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2 gap-4">
                    <Input
                      label="Password"
                      id="password"
                      name="password"
                      type={showPassword ? "text" : "password"}
                      autoComplete="new-password"
                      disabled={isSubmitting}
                      value={formData.password}
                      onChange={handleChange}
                      placeholder="At least 8 characters"
                      required
                      error={fieldErrors.password}
                      helperText="At least 8 characters, not all numbers and not a common password"
                      icon={
                        <span className="material-symbols-outlined text-[20px]">
                          lock
                        </span>
                      }
                      rightElement={
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="p-1 rounded-lg text-text-muted hover:text-on-surface hover:bg-surface-lavender transition"
                          aria-label={
                            showPassword ? "Hide password" : "Show password"
                          }
                        >
                          <span className="material-symbols-outlined text-[19px]">
                            {showPassword ? "visibility_off" : "visibility"}
                          </span>
                        </button>
                      }
                    />

                    <Input
                      label="Confirm Password"
                      id="password_confirm"
                      name="password_confirm"
                      type={showConfirmPassword ? "text" : "password"}
                      autoComplete="new-password"
                      disabled={isSubmitting}
                      value={formData.password_confirm}
                      onChange={handleChange}
                      placeholder="Type the password again"
                      required
                      error={fieldErrors.password_confirm}
                      icon={
                        <span className="material-symbols-outlined text-[20px]">
                          verified_user
                        </span>
                      }
                      rightElement={
                        <button
                          type="button"
                          onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                          className="p-1 rounded-lg text-text-muted hover:text-on-surface hover:bg-surface-lavender transition"
                          aria-label={
                            showConfirmPassword
                              ? "Hide password"
                              : "Show password"
                          }
                        >
                          <span className="material-symbols-outlined text-[19px]">
                            {showConfirmPassword ? "visibility_off" : "visibility"}
                          </span>
                        </button>
                      }
                    />
                  </div>

                  {/* Row 5: Authorization & Charter Agreement Checkbox */}
                  <div className="pt-1">
                    <label className="flex items-start gap-3 cursor-pointer select-none group">
                      <input
                        type="checkbox"
                        checked={agreedToTerms}
                        onChange={(e) => {
                          setAgreedToTerms(e.target.checked);
                          setTermsError(false);
                        }}
                        aria-invalid={termsError || undefined}
                        aria-describedby={termsError ? "terms-error" : undefined}
                        disabled={isSubmitting}
                        className="w-4 h-4 mt-0.5 rounded border-border-subtle text-primary focus:ring-primary/20 transition cursor-pointer accent-primary"
                      />
                      <span className="text-xs text-text-muted leading-relaxed group-hover:text-on-surface transition">
                        I confirm that I am authorized to manage this club on JnUVerse.
                      </span>
                    </label>
                    {termsError && (
                      <p id="terms-error" role="alert" className="text-xs font-medium text-error mt-1.5 ml-7">
                        Please tick this box to confirm you manage this club.
                      </p>
                    )}
                  </div>

                  {/* Submit Button */}
                  <div className="pt-2">
                    <Button
                      type="submit"
                      variant="primary"
                      size="md"
                      isLoading={isSubmitting}
                      className="w-full h-12 rounded-full font-bold shadow-resting hover:shadow-elevated"
                    >
                      <span>Register club</span>
                      <span className="material-symbols-outlined text-[18px]">
                        arrow_forward
                      </span>
                    </Button>
                  </div>
                </form>

                {/* Footer Navigation Switcher */}
                <div className="pt-6 mt-6 border-t border-border-subtle space-y-2 text-center text-sm text-text-muted">
                  <p className="text-xs sm:text-sm text-text-muted">
                    Already registered?{" "}
                    <Link
                      to="/login"
                      className="font-bold text-primary hover:underline ml-1"
                    >
                      Sign in
                    </Link>
                  </p>
                  <p className="text-xs sm:text-sm text-text-muted">
                    Looking to join as a student?{" "}
                    <Link
                      to="/register"
                      className="font-bold text-primary hover:underline ml-1"
                    >
                      Student Registration
                    </Link>
                  </p>
                  <p className="text-xs sm:text-sm text-text-muted">
                    Just looking?{" "}
                    <Link to="/" className="font-bold text-primary hover:underline ml-1">
                      Browse clubs and events
                    </Link>
                  </p>
                </div>
              </>
            )}
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="w-full bg-surface-white/60 border-t border-border-subtle py-4">
        <div className="max-w-[1360px] mx-auto px-6 lg:px-12 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-text-muted">
          <span>&copy; 2026 JnUVerse · A student project for Jagannath University</span>
          <div className="flex items-center gap-6">
            <span>Centralized Student &amp; Club Portal</span>
            <a href="https://www.streamlinehq.com" target="_blank" rel="noopener noreferrer" className="inline-flex items-center min-h-6 hover:text-primary underline-offset-2 hover:underline">Icons by Streamline</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
