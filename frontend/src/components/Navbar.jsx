import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import NotificationBell from "./NotificationBell";
import ClubLogo from "./ClubLogo";
import Avatar from "./Avatar";

/**
 * Navbar Component — JnUVerse Stitch Reference Design
 *
 * Implements the 3-section layout from the Stitch design authority:
 * - Left: JnUVerse hub squircle mark, wordmark, and rounded "STUDENT PORTAL" badge
 * - Center: Centered rounded lavender container with Overview, Explore Clubs, My Clubs, Events
 * - Right: Notification bell with indicator, user details stack (Name + Batch/Department),
 *          circular profile icon, and logout button.
 */
export default function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isActive = (path) => {
    if (path === "/" || path === "/dashboard") {
      return location.pathname === "/" || location.pathname === "/dashboard";
    }
    return location.pathname.startsWith(path);
  };

  // Club operators reach their own public club profile (and its edit form) from the navbar
  const ownClubPath =
    user?.role === "club_operator" && user?.club?.slug ? `/clubs/${user.club.slug}` : null;
  const isOwnClubPage = Boolean(ownClubPath) && location.pathname === ownClubPath;

  // The identity block (name + avatar) links operators to their club and students to /profile
  const isStudentUser = user?.role === "student";
  const profilePath = ownClubPath || (isStudentUser ? "/profile" : null);
  const isProfilePage = isOwnClubPage || (isStudentUser && location.pathname === "/profile");

  // visitors are not students yet, so they get no portal pill (walkthrough screen 5)
  const getPortalLabel = () => {
    if (!isAuthenticated) return null;
    return user?.role === "club_operator" ? "Operator Portal" : "Student Portal";
  };

  const getUserDisplayName = () => {
    if (!user) return "JnU Student";
    return user.name || user.email?.split("@")[0] || "JnU Student";
  };

  const getDepartmentShortForm = (dept) => {
    if (!dept) return "";
    // If the department string contains an abbreviation in parentheses like "Computer Science and Engineering (CSE)"
    const match = dept.match(/\(([^)]+)\)/);
    if (match && match[1]) {
      return match[1].trim();
    }
    // Mapping of standard department names to recognized short forms
    const deptMap = {
      "computer science and engineering": "CSE",
      "computer science": "CSE",
      "accounting and information systems": "AIS",
      "accounting": "AIS",
      "mass communication and journalism": "MCJ",
      "public administration": "PAD",
      "film and television": "FTV",
      "biochemistry and molecular biology": "BMB",
      "genetic engineering and biotechnology": "GEB",
      "land management & law": "LML",
      "land management and law": "LML",
      "islamic history and culture": "IHC",
      "islamic studies": "IS",
      "institute of education and research": "IER",
      "institute of modern languages": "IML",
      "management studies": "MGT",
      "political science": "POS",
      "social work": "SW",
      "geography & environment": "GEO",
      "geography and environment": "GEO",
      "mathematics": "Math",
      "statistics": "STAT",
      "physics": "Physics",
      "chemistry": "Chemistry",
      "economics": "Economics",
      "finance": "Finance",
      "marketing": "Marketing",
      "pharmacy": "Pharmacy",
      "microbiology": "Microbiology",
      "psychology": "Psychology",
      "sociology": "Sociology",
      "anthropology": "Anthropology",
      "botany": "Botany",
      "zoology": "Zoology",
      "english": "English",
      "bangla": "Bangla",
      "history": "History",
      "philosophy": "Philosophy",
      "music": "Music",
      "drama": "Drama",
      "law": "Law",
      "fine arts": "Fine Arts",
    };
    const normalized = dept.toLowerCase().trim();
    return deptMap[normalized] || dept;
  };

  const getUserSecondaryText = () => {
    if (!user) return "Batch 18 CSE";
    if (user.role === "club_operator") {
      return "Club Executive";
    }
    const deptShort = getDepartmentShortForm(user.department);
    if (user.batch && deptShort) {
      return `Batch ${user.batch} ${deptShort}`;
    }
    if (user.batch) {
      return `Batch ${user.batch}`;
    }
    if (deptShort) {
      return deptShort;
    }
    return "Verified Student";
  };

  return (
    <header className="fixed top-0 left-0 right-0 w-full z-50 bg-surface-white/90 backdrop-blur-xl shadow-[0_1px_8px_rgba(43,52,185,0.04)] border-b border-surface-lavender">
      <div className="h-20 max-w-[1360px] mx-auto px-5 md:px-10 lg:px-16 flex lg:grid lg:grid-cols-[1fr_auto_1fr] items-center justify-between">
        
        {/* ============================================================ */}
        {/* LEFT SECTION: Brand Mark & Student Portal Badge              */}
        {/* ============================================================ */}
        <div className="flex items-center gap-3.5 justify-self-start">
          <Link to="/" className="flex items-center gap-2.5 group">
            <div className="w-9 h-9 rounded-full bg-surface-lavender flex items-center justify-center text-primary group-hover:bg-primary group-hover:text-white transition-colors">
              <span className="material-symbols-outlined text-[20px]">hub</span>
            </div>
            <span className="text-xl tracking-tight text-on-surface font-extrabold select-none">
              JnU<span className="text-primary">Verse</span>
            </span>
          </Link>

          {getPortalLabel() && (
            <span className="hidden sm:inline-flex lg:hidden xl:inline-flex items-center px-2.5 py-1 rounded-full bg-surface-lavender text-primary text-[11px] font-semibold tracking-wide uppercase whitespace-nowrap select-none">
              {getPortalLabel()}
            </span>
          )}
        </div>

        {/* ============================================================ */}
        {/* CENTER SECTION: Perfectly Centered Pill Navigation          */}
        {/* ============================================================ */}
        <nav
          className="hidden lg:flex items-center p-2 rounded-full bg-surface-lavender justify-self-center shadow-xs gap-1 sm:gap-1.5"
          aria-label="Main Navigation"
        >
          <Link
            to="/"
            className={`px-3.5 sm:px-4 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all ${
              isActive("/")
                ? "bg-primary text-white font-bold shadow-sm hover:bg-primary-hover hover:shadow-md"
                : "text-on-surface-variant hover:text-on-surface"
            }`}
          >
            Overview
          </Link>
          <Link
            to="/clubs"
            className={`px-4 sm:px-4.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all ${
              isActive("/clubs") && !isOwnClubPage
                ? "bg-primary text-white font-bold shadow-sm hover:bg-primary-hover hover:shadow-md"
                : "text-on-surface-variant hover:text-on-surface"
            }`}
          >
            Explore Clubs
          </Link>
          {user?.role === "club_operator" ? (
            <>
              <Link
                to="/operator/members"
                className={`px-3.5 sm:px-4 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all ${
                  isActive("/operator/members")
                    ? "bg-primary text-white font-bold shadow-sm hover:bg-primary-hover hover:shadow-md"
                    : "text-on-surface-variant hover:text-on-surface"
                }`}
              >
                Members
              </Link>
              <Link
                to="/operator/events"
                className={`px-3.5 sm:px-4 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all ${
                  isActive("/operator/events")
                    ? "bg-primary text-white font-bold shadow-sm hover:bg-primary-hover hover:shadow-md"
                    : "text-on-surface-variant hover:text-on-surface"
                }`}
              >
                Events
              </Link>
              <Link
                to="/operator/analytics"
                className={`hidden xl:inline-flex px-3.5 sm:px-4 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all ${
                  isActive("/operator/analytics")
                    ? "bg-primary text-white font-bold shadow-sm hover:bg-primary-hover hover:shadow-md"
                    : "text-on-surface-variant hover:text-on-surface"
                }`}
              >
                Analytics
              </Link>
              <Link
                to="/operator/notices"
                className={`px-3.5 sm:px-4 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all ${
                  isActive("/operator/notices")
                    ? "bg-primary text-white font-bold shadow-sm hover:bg-primary-hover hover:shadow-md"
                    : "text-on-surface-variant hover:text-on-surface"
                }`}
              >
                Notices
              </Link>
              <Link
                to="/operator/collaborations"
                className={`px-3.5 sm:px-4 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all ${
                  isActive("/operator/collaborations")
                    ? "bg-primary text-white font-bold shadow-sm hover:bg-primary-hover hover:shadow-md"
                    : "text-on-surface-variant hover:text-on-surface"
                }`}
              >
                Collaborations
              </Link>
            </>
          ) : (
            <>
              {/* Student-only links; logged-out visitors see only public pages (Week 9) */}
              {isAuthenticated && (
                <>
              <Link
                to="/my-clubs"
                className={`px-3.5 sm:px-4 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all ${
                  isActive("/my-clubs")
                    ? "bg-primary text-white font-bold shadow-sm hover:bg-primary-hover hover:shadow-md"
                    : "text-on-surface-variant hover:text-on-surface"
                }`}
              >
                My Clubs
              </Link>
              <Link
                to="/my-activity"
                className={`px-3.5 sm:px-4 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all ${
                  isActive("/my-activity")
                    ? "bg-primary text-white font-bold shadow-sm hover:bg-primary-hover hover:shadow-md"
                    : "text-on-surface-variant hover:text-on-surface"
                }`}
              >
                Activity
              </Link>
                </>
              )}
              <Link
                to="/events"
                className={`px-3.5 sm:px-4 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all ${
                  isActive("/events")
                    ? "bg-primary text-white font-bold shadow-sm hover:bg-primary-hover hover:shadow-md"
                    : "text-on-surface-variant hover:text-on-surface"
                }`}
              >
                Events
              </Link>
            </>
          )}
        </nav>

        {/* ============================================================ */}
        {/* RIGHT SECTION: Notifications, User Profile & Logout Controls  */}
        {/* ============================================================ */}
        <div className="flex items-center gap-2 sm:gap-3 justify-self-end">
          {isAuthenticated ? (
            <>
              {/* Secondary Discovery Link for Club Operators */}
              {user?.role === "club_operator" && (
                <Link
                  to="/events"
                  // Week 9: icon-only so the operator header fits at 1024–1536 px (measured overflow)
                  className={`hidden xl:inline-flex w-9 h-9 items-center justify-center rounded-full transition-colors ${
                    isActive("/events")
                      ? "bg-surface-lavender text-primary"
                      : "text-text-muted hover:bg-surface-lavender hover:text-primary"
                  }`}
                  title="Explore public campus events"
                  aria-label="Explore public campus events"
                >
                  <span className="material-symbols-outlined text-[20px]">calendar_month</span>
                </Link>
              )}

              {/* My Reports (Week 7) */}
              <Link
                to="/my-reports"
                aria-label="My Reports"
                title="My Reports"
                className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors ${
                  isActive("/my-reports")
                    ? "bg-surface-lavender text-primary hover:bg-secondary-container/50"
                    : "text-text-muted hover:bg-surface-lavender hover:text-primary"
                }`}
              >
                <span className="material-symbols-outlined text-[20px]">flag</span>
              </Link>

              {/* Notification Bell with Dropdown Popover & Poller */}
              <NotificationBell />

              {/* User Details Stack & Profile Icon (operators: club profile; students: /profile) */}
              {(() => {
                // students: just their picture (walkthrough screen 12); operators: club name + logo as before
                const identity = !ownClubPath ? (
                  <Avatar
                    avatar={user?.avatar}
                    name={getUserDisplayName()}
                    className={`w-9 h-9 ${isProfilePage ? "ring-2 ring-primary/40" : ""}`}
                  />
                ) : (
                  <>
                    <div className={`flex lg:hidden ${ownClubPath ? "" : "xl:flex"} flex-col text-right`}>
                      <span className="text-xs font-bold text-on-surface leading-tight truncate max-w-[170px]">
                        {getUserDisplayName()}
                      </span>
                      <span className="text-[11px] text-text-muted leading-tight truncate max-w-[170px] mt-0.5 font-medium">
                        {ownClubPath ? "View club profile" : getUserSecondaryText()}
                      </span>
                    </div>
                    <ClubLogo
                      src={ownClubPath ? user?.club?.logo : null}
                      name={getUserDisplayName()}
                      className={`w-8 h-8 rounded-full bg-primary flex items-center justify-center text-white shrink-0 shadow-xs ${
                        isProfilePage ? "ring-2 ring-primary/30" : ""
                      }`}
                    >
                      <span className="material-symbols-outlined text-[18px]">
                        {ownClubPath ? "groups" : "person"}
                      </span>
                    </ClubLogo>
                  </>
                );
                return profilePath ? (
                  <Link
                    to={profilePath}
                    title={ownClubPath ? `${getUserDisplayName()} — club profile` : "Your profile and interests"}
                    aria-label={ownClubPath ? `${getUserDisplayName()} — club profile` : `${getUserDisplayName()} — profile and interests`}
                    aria-current={isProfilePage ? "page" : undefined}
                    className={`hidden md:flex items-center gap-2.5 ${ownClubPath ? "pl-3 pr-1" : "p-1"} py-1 rounded-full transition-all hover:shadow-md ${
                      isProfilePage ? "bg-surface-lavender hover:bg-surface-variant" : "hover:bg-surface-lavender/70"
                    }`}
                  >
                    {identity}
                  </Link>
                ) : (
                  <div className="hidden md:flex items-center gap-2.5 pl-1" title={getUserDisplayName()}>
                    {identity}
                  </div>
                );
              })()}

              {/* Logout Button */}
              <button
                type="button"
                onClick={logout}
                aria-label="Sign Out"
                title="Sign Out"
                className="w-9 h-9 rounded-full flex items-center justify-center text-text-muted hover:bg-error-container hover:text-on-error-container transition-colors ml-1"
              >
                <span className="material-symbols-outlined text-[20px]">logout</span>
              </button>
            </>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                to="/login"
                className="px-3 sm:px-4 py-2 rounded-full border border-border-subtle bg-surface-white text-on-surface hover:bg-surface-lavender text-xs font-semibold transition-colors whitespace-nowrap"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                className="px-3 sm:px-4 py-2 rounded-full bg-primary hover:bg-primary-hover text-white text-xs font-semibold shadow-sm transition-all whitespace-nowrap"
              >
                <span className="sm:hidden">Join</span>
                <span className="hidden sm:inline">Join JnUVerse</span>
              </Link>
            </div>
          )}

          {/* Mobile Hamburger Button */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="lg:hidden w-9 h-9 rounded-full bg-surface-lavender flex items-center justify-center text-on-surface hover:text-primary transition-colors ml-1"
            aria-label="Toggle navigation menu"
            aria-expanded={mobileMenuOpen}
          >
            <span className="material-symbols-outlined text-[20px]">
              {mobileMenuOpen ? "close" : "menu"}
            </span>
          </button>
        </div>
      </div>

      {/* ============================================================ */}
      {/* MOBILE DRAWER MENU (< lg screens)                            */}
      {/* ============================================================ */}
      {mobileMenuOpen && (
        <div className="lg:hidden bg-surface-white border-b border-surface-lavender px-4 py-4 space-y-2 shadow-lg animate-fadeIn">
          <Link
            to="/"
            onClick={() => setMobileMenuOpen(false)}
            className={`block px-4 py-2.5 rounded-xl text-xs font-semibold transition-colors ${
              isActive("/")
                ? "bg-primary text-white"
                : "text-on-surface hover:bg-surface-lavender"
            }`}
          >
            Overview
          </Link>
          <Link
            to="/clubs"
            onClick={() => setMobileMenuOpen(false)}
            className={`block px-4 py-2.5 rounded-xl text-xs font-semibold transition-colors ${
              isActive("/clubs") && !isOwnClubPage
                ? "bg-primary text-white"
                : "text-on-surface hover:bg-surface-lavender"
            }`}
          >
            Explore Clubs
          </Link>
          {isAuthenticated && (
            <Link
              to="/my-reports"
              onClick={() => setMobileMenuOpen(false)}
              className={`block px-4 py-2.5 rounded-xl text-xs font-semibold transition-colors ${
                isActive("/my-reports") ? "bg-primary text-white" : "text-on-surface hover:bg-surface-lavender"
              }`}
            >
              My Reports
            </Link>
          )}
          {user?.role === "club_operator" ? (
            <>
              {ownClubPath && (
                <Link
                  to={ownClubPath}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`block px-4 py-2.5 rounded-xl text-xs font-semibold transition-colors ${
                    isOwnClubPage
                      ? "bg-primary text-white"
                      : "text-on-surface hover:bg-surface-lavender"
                  }`}
                >
                  Club Profile
                </Link>
              )}
              <Link
                to="/operator/members"
                onClick={() => setMobileMenuOpen(false)}
                className={`block px-4 py-2.5 rounded-xl text-xs font-semibold transition-colors ${
                  isActive("/operator/members")
                    ? "bg-primary text-white"
                    : "text-on-surface hover:bg-surface-lavender"
                }`}
              >
                Members
              </Link>
              <Link
                to="/operator/events"
                onClick={() => setMobileMenuOpen(false)}
                className={`block px-4 py-2.5 rounded-xl text-xs font-semibold transition-colors ${
                  isActive("/operator/events")
                    ? "bg-primary text-white"
                    : "text-on-surface hover:bg-surface-lavender"
                }`}
              >
                Events
              </Link>
              <Link
                to="/operator/analytics"
                onClick={() => setMobileMenuOpen(false)}
                className={`block px-4 py-2.5 rounded-xl text-xs font-semibold transition-colors ${
                  isActive("/operator/analytics")
                    ? "bg-primary text-white"
                    : "text-on-surface hover:bg-surface-lavender"
                }`}
              >
                Analytics
              </Link>
              <Link
                to="/operator/notices"
                onClick={() => setMobileMenuOpen(false)}
                className={`block px-4 py-2.5 rounded-xl text-xs font-semibold transition-colors ${
                  isActive("/operator/notices")
                    ? "bg-primary text-white"
                    : "text-on-surface hover:bg-surface-lavender"
                }`}
              >
                Notices
              </Link>
              <Link
                to="/operator/collaborations"
                onClick={() => setMobileMenuOpen(false)}
                className={`block px-4 py-2.5 rounded-xl text-xs font-semibold transition-colors ${
                  isActive("/operator/collaborations")
                    ? "bg-primary text-white"
                    : "text-on-surface hover:bg-surface-lavender"
                }`}
              >
                Collaborations
              </Link>
              <div className="pt-2 pb-1 px-4 text-[10px] font-bold uppercase tracking-wider text-text-muted">
                Public Discovery
              </div>
              <Link
                to="/events"
                onClick={() => setMobileMenuOpen(false)}
                className={`block px-4 py-2.5 rounded-xl text-xs font-semibold transition-colors ${
                  isActive("/events")
                    ? "bg-primary text-white"
                    : "text-on-surface hover:bg-surface-lavender"
                }`}
              >
                Explore Events
              </Link>
            </>
          ) : (
            <>
              {isStudentUser && (
                <Link
                  to="/profile"
                  onClick={() => setMobileMenuOpen(false)}
                  className={`block px-4 py-2.5 rounded-xl text-xs font-semibold transition-colors ${
                    isProfilePage
                      ? "bg-primary text-white"
                      : "text-on-surface hover:bg-surface-lavender"
                  }`}
                >
                  My Profile
                </Link>
              )}
              {isAuthenticated && (
                <>
              <Link
                to="/my-clubs"
                onClick={() => setMobileMenuOpen(false)}
                className={`block px-4 py-2.5 rounded-xl text-xs font-semibold transition-colors ${
                  isActive("/my-clubs")
                    ? "bg-primary text-white"
                    : "text-on-surface hover:bg-surface-lavender"
                }`}
              >
                My Clubs
              </Link>
              <Link
                to="/my-activity"
                onClick={() => setMobileMenuOpen(false)}
                className={`block px-4 py-2.5 rounded-xl text-xs font-semibold transition-colors ${
                  isActive("/my-activity")
                    ? "bg-primary text-white"
                    : "text-on-surface hover:bg-surface-lavender"
                }`}
              >
                My Activity
              </Link>
                </>
              )}
              <Link
                to="/events"
                onClick={() => setMobileMenuOpen(false)}
                className={`block px-4 py-2.5 rounded-xl text-xs font-semibold transition-colors ${
                  isActive("/events")
                    ? "bg-primary text-white"
                    : "text-on-surface hover:bg-surface-lavender"
                }`}
              >
                Events
              </Link>
            </>
          )}

          {isAuthenticated && (
            <div className="pt-3 border-t border-surface-lavender flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                {user?.role === "student" && <Avatar avatar={user?.avatar} name={getUserDisplayName()} className="w-9 h-9" />}
                <div className="flex flex-col">
                  <span className="text-xs font-bold text-on-surface">{getUserDisplayName()}</span>
                  <span className="text-[11px] text-text-muted">{getUserSecondaryText()}</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  logout();
                }}
                className="px-3 py-1.5 rounded-full bg-error-container text-on-error-container text-xs font-semibold flex items-center gap-1"
              >
                <span className="material-symbols-outlined text-[16px]">logout</span>
                Sign Out
              </button>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
