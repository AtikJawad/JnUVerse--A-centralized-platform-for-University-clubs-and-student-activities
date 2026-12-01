import { useState, useEffect } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { extractErrorMessage, SESSION_EXPIRED_KEY } from "../services/api";
import Button from "../components/Button";
import Input from "../components/Input";
import ErrorAlert from "../components/ErrorAlert";
import JnUHubMark from "../components/JnUHubMark";

const HIGHLIGHTS = [
  {
    title: "Club Executive Workspace",
    description:
      "Manage your club's profile, members and membership requests in one place.",
    tag: "Operator Controls",
  },
  {
    title: "Campus Events & Registrations",
    description:
      "Publish events, set capacity limits, see who registered and mark who attended.",
    tag: "Event Operations",
  },
  {
    title: "Verified Student Network",
    description:
      "Every student account is checked against the JnU student list when it is created.",
    tag: "Verified Students",
  },
];

/**
 * OperatorLogin Component
 * Dedicated authentication page for Jagannath University Club Operators.
 */
export default function OperatorLogin() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [roleMismatchError, setRoleMismatchError] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [activeSlide, setActiveSlide] = useState(0);

  const { login, logout, user, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  // Return to the full original URL (path + query)
  const fromLocation = location.state?.from;
  const from = fromLocation?.pathname ? `${fromLocation.pathname}${fromLocation.search || ""}` : undefined;

  // Week 9: shown once after an automatic sign-out (refresh token expired)
  // (read in a pure initializer; cleared in an effect so StrictMode's double render keeps it)
  const [sessionExpired] = useState(() => sessionStorage.getItem(SESSION_EXPIRED_KEY) === "1");
  useEffect(() => {
    sessionStorage.removeItem(SESSION_EXPIRED_KEY);
  }, []);

  // Auto-advance visual presentation highlights
  useEffect(() => {
    const timer = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % HIGHLIGHTS.length);
    }, 6000);
    return () => clearInterval(timer);
  }, []);

  // Redirect if already authenticated as operator, or redirect student away
  useEffect(() => {
    if (isAuthenticated && user && !roleMismatchError) {
      if (user.role === "club_operator") {
        const target =
          from && from !== "/login" && from !== "/operator/login" && from !== "/"
            ? from
            : "/operator/events";
        navigate(target, { replace: true });
      } else if (user.role === "student") {
        navigate("/dashboard", { replace: true });
      }
    }
  }, [isAuthenticated, user, navigate, from, roleMismatchError]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage("");
    setRoleMismatchError(false);

    const trimmedEmail = email.trim();

    // 1. Client-side empty field validation
    if (!trimmedEmail) {
      setErrorMessage("Please enter your Operator Email.");
      return;
    }
    if (!password) {
      setErrorMessage("Please enter your password.");
      return;
    }

    setIsSubmitting(true);

    try {
      // 2. Authenticate through shared backend login endpoint
      const authenticatedUser = await login(trimmedEmail, password);

      // 3. Strict Role Verification: Only club operators are permitted
      if (authenticatedUser?.role !== "club_operator") {
        // Clear newly established student session immediately
        logout();
        setRoleMismatchError(true);
        setErrorMessage(
          "Access denied: This account is registered as a JnU Student. Please use the Student Login page to sign in."
        );
        return;
      }

      // 4. Successful operator login: Navigate to intended destination or operator workspace
      const target =
        from && from !== "/login" && from !== "/operator/login" && from !== "/"
          ? from
          : "/operator/events";
      navigate(target, { replace: true });
    } catch (error) {
      const msg = extractErrorMessage(
        error,
        "Login failed. Please verify your operator credentials."
      );

      // Present inactive / invalid credentials in a user-friendly manner
      if (msg.toLowerCase().includes("invalid credentials")) {
        setErrorMessage(
          "Invalid credentials. Please verify your operator email and password. If your club account was recently registered, ensure your credentials match."
        );
      } else {
        setErrorMessage(msg);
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

          <div className="flex items-center gap-2">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold text-on-surface-variant hover:text-primary hover:bg-surface-lavender transition-colors whitespace-nowrap"
            >
              <span className="material-symbols-outlined text-[16px]">arrow_back</span>
              Back to home
            </Link>
            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-surface-lavender border border-primary/20 text-xs font-bold text-primary select-none">
              <span className="material-symbols-outlined text-[14px]">shield_person</span>
              Operator Portal
            </span>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 flex items-center justify-center py-8 lg:py-12 px-4 sm:px-6 lg:px-12">
        <div className="max-w-[1240px] w-full grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Left Column: Form Container */}
          <div className="lg:col-span-5 flex flex-col justify-center max-w-[420px] mx-auto w-full">
            {/* Header */}
            <div className="text-center lg:text-left mb-6">
              <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-gradient-to-tr from-primary to-[#4F5BFF] text-white shadow-primary-glow mb-4">
                <span className="material-symbols-outlined text-[26px]">manage_accounts</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-on-surface">
                Welcome back, Operator.
              </h1>
              <p className="text-sm text-text-muted mt-1.5 leading-relaxed">
                Sign in to manage your campus club and events.
              </p>
            </div>

            {/* Week 9: explain an automatic sign-out after the session could not be refreshed */}
            {sessionExpired && (
              <div role="status" className="mb-5 p-3.5 rounded-xl bg-surface-lavender border border-border-subtle flex items-start gap-2.5 text-xs text-on-surface">
                <span className="material-symbols-outlined text-[18px] text-primary shrink-0">schedule</span>
                <span>Your session has expired. Please log in again to continue where you left off.</span>
              </div>
            )}

            {/* Error Banner */}
            {errorMessage && (
              <div className="mb-5 space-y-2">
                <ErrorAlert
                  message={errorMessage}
                  onDismiss={() => {
                    setErrorMessage("");
                    setRoleMismatchError(false);
                  }}
                />
                {roleMismatchError && (
                  <div className="p-3 bg-surface-lavender/60 border border-border-subtle rounded-xl flex items-center justify-between text-xs">
                    <span className="text-on-surface font-medium">Looking for Student Login?</span>
                    <Link
                      to="/login"
                      className="px-3 py-1 rounded-full bg-primary text-white font-bold hover:bg-primary-hover transition-colors shadow-xs"
                    >
                      Go to Student Login
                    </Link>
                  </div>
                )}
              </div>
            )}

            {/* Form */}
            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <Input
                label="Operator Email"
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                disabled={isSubmitting}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="e.g. yourclub@gmail.com"
                required
                icon={<span className="material-symbols-outlined text-[20px]">mail</span>}
                helperText="Authorized club operators only."
              />

              <Input
                label="Password"
                id="password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                disabled={isSubmitting}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                required
                icon={<span className="material-symbols-outlined text-[20px]">lock</span>}
                rightElement={
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="p-1 rounded-lg text-text-muted hover:text-on-surface hover:bg-surface-lavender transition"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    <span className="material-symbols-outlined text-[19px]">
                      {showPassword ? "visibility_off" : "visibility"}
                    </span>
                  </button>
                }
              />

              <div className="pt-2">
                <Button
                  type="submit"
                  variant="primary"
                  size="md"
                  isLoading={isSubmitting}
                  className="w-full h-11"
                >
                  <span>Sign In as Club Operator</span>
                  <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
                </Button>
              </div>
            </form>

            {/* Footer / Alternate Authentication Links */}
            <div className="pt-6 mt-6 border-t border-border-subtle space-y-2 text-center lg:text-left">
              <p className="text-sm text-text-muted">
                Are you a student?{" "}
                <Link
                  to="/login"
                  className="font-bold text-primary hover:underline underline-offset-4 ml-1"
                >
                  Student Login
                </Link>
              </p>
              <p className="text-xs sm:text-sm text-text-muted">
                Need an account for your organization?{" "}
                <Link
                  to="/register/club"
                  className="font-bold text-primary hover:underline underline-offset-4 ml-1"
                >
                  Register your club
                </Link>
              </p>
              <p className="text-xs sm:text-sm text-text-muted">
                Just looking?{" "}
                <Link to="/" className="font-bold text-primary hover:underline underline-offset-4 ml-1">
                  Browse clubs and events
                </Link>
              </p>
            </div>
          </div>

          {/* Right Column: Stitch Orbital Visual Presentation Card */}
          <div className="lg:col-span-7 w-full flex justify-center">
            <div className="w-full max-w-[600px] rounded-3xl lg:rounded-[2.5rem] bg-gradient-to-b from-[#e8f1ff] via-[#edf3ff] to-[#e4edff] border border-white/80 p-8 sm:p-10 shadow-elevated flex flex-col justify-between items-center text-center relative overflow-hidden min-h-[560px]">
              {/* Inner ambient glows */}
              <div className="absolute -top-20 -left-20 w-72 h-72 rounded-full bg-white/70 blur-3xl pointer-events-none" />
              <div className="absolute -bottom-20 -right-20 w-72 h-72 rounded-full bg-primary/10 blur-3xl pointer-events-none" />

              {/* Title Header */}
              <div className="relative z-10 space-y-2">
                <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-on-surface">
                  Lead &amp; Empower <span className="text-primary">Campus Life</span>
                </h2>
                <div className="flex items-center justify-center gap-2 pt-1 flex-wrap">
                  <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-white/90 border border-primary/15 text-xs font-semibold text-primary shadow-xs">
                    <span className="material-symbols-outlined text-[14px]">shield_person</span>
                    Club Operators
                  </span>
                  <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-white/90 border border-primary/15 text-xs font-semibold text-primary shadow-xs">
                    <span className="material-symbols-outlined text-[14px]">event</span>
                    Event Management
                  </span>
                  <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-white/90 border border-primary/15 text-xs font-semibold text-primary shadow-xs">
                    <span className="material-symbols-outlined text-[14px]">group</span>
                    Member Rosters
                  </span>
                </div>
              </div>

              {/* Central Orbital Graphic */}
              <div className="relative z-10 w-full flex items-center justify-center py-6 my-auto">
                <div className="relative w-[280px] h-[280px] sm:w-[340px] sm:h-[340px] flex items-center justify-center">
                  {/* Outer Orbital Ring */}
                  <div className="absolute inset-0 rounded-full border border-primary/15 pointer-events-none" />
                  {/* Middle Orbital Ring */}
                  <div className="absolute inset-[44px] sm:inset-[54px] rounded-full border border-primary/20 pointer-events-none" />
                  {/* Inner Orbital Ring */}
                  <div className="absolute inset-[88px] sm:inset-[108px] rounded-full border border-primary/25 pointer-events-none" />

                  {/* Central Planet Hub */}
                  <div
                    className="relative z-20 w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-gradient-to-tr from-[#1423C6] via-primary to-[#4F5BFF] flex flex-col items-center justify-center text-white shadow-primary-glow border-4 border-white/60 transition-transform duration-300 hover:scale-105 cursor-pointer"
                    title="JnUVerse"
                  >
                    <span className="material-symbols-outlined text-[32px] sm:text-[38px]">
                      admin_panel_settings
                    </span>
                    <span className="text-[10px] tracking-wider font-bold uppercase -mt-1">
                      Lead
                    </span>
                  </div>

                  {/* Orbit Node 1: Top-Left - Technology */}
                  <div className="absolute top-[28px] left-[35px] sm:top-[36px] sm:left-[45px] z-20 pointer-events-auto">
                    <div className="animate-orbit-float-2">
                      <div className="flex flex-col items-center">
                        <div
                          className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-surface-white flex items-center justify-center shadow-resting border-2 border-white hover:scale-110 hover:shadow-elevated transition-all duration-200 cursor-pointer"
                          title="Technology clubs"
                        >
                          <span className="material-symbols-outlined text-[20px] text-[#2b34b9]">
                            terminal
                          </span>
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
                          <span className="material-symbols-outlined text-[20px] text-[#4285F4]">
                            record_voice_over
                          </span>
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
                          <span className="material-symbols-outlined text-[18px] text-[#EA4335]">
                            photo_camera
                          </span>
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
                          <span className="material-symbols-outlined text-[18px] text-[#9333ea]">
                            theater_comedy
                          </span>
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
                          <span className="material-symbols-outlined text-[20px] text-[#d97706]">
                            sports_soccer
                          </span>
                        </div>
                        <span className="mt-1 px-2 py-0.5 rounded-md bg-surface-white/95 text-[10px] font-semibold text-on-surface shadow-xs whitespace-nowrap">
                          Sports
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Dynamic Highlight Caption & Dots */}
              <div className="relative z-10 w-full max-w-sm mx-auto space-y-3">
                <p className="text-xs sm:text-sm font-medium text-text-muted leading-relaxed">
                  {HIGHLIGHTS[activeSlide].description}
                </p>
                <div className="flex items-center justify-center gap-2 pt-1">
                  {HIGHLIGHTS.map((_, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setActiveSlide(i)}
                      aria-label={`Go to slide ${i + 1}`}
                      aria-current={activeSlide === i ? "true" : undefined}
                      className="h-6 min-w-6 px-1 flex items-center justify-center rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                    >
                      <span
                        aria-hidden="true"
                        className={`block h-1.5 rounded-full transition-all duration-300 ${
                          activeSlide === i ? "w-6 bg-primary" : "w-2 bg-primary/20"
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="w-full bg-surface-white/60 border-t border-border-subtle py-4">
        <div className="max-w-[1360px] mx-auto px-6 lg:px-12 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-text-muted">
          <span>&copy; 2026 JnUVerse · A student project for Jagannath University</span>
          <div className="flex items-center gap-6">
            <span>Club Operator Portal</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
