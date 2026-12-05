import { useCallback, useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import Navbar from "../components/Navbar";
import LoadingState from "../components/LoadingState";
import InterestsPrompt, { isInterestsPromptDismissed } from "../components/InterestsPrompt";
import {
  RatingPrompts,
  SuggestedClubs,
  UpcomingEvents,
  YourCommunities,
} from "../components/dashboard/StudentDashboardSections";
import { dashboardAPI, extractErrorMessage } from "../services/api";
import { HeroTileFlank } from "../components/HeroTiles";
import Avatar from "../components/Avatar";

/**
 * Dashboard — Week 7 Stage 4
 *
 * Students: data from GET /api/dashboard/student/, laid out like Stitch
 * `jnuverse_student_dashboard_living_campus_experience`. Walkthrough screen 11 order: personal hero →
 * your next events → rating prompts (when any) → "Your communities." → "Find your community.",
 * plus the Stage 3 interests prompt.
 * Club operators are routed to OperatorDashboard (Stage 5) by RoleDashboard in App.jsx.
 */
export default function Dashboard() {
  const { user } = useAuth();
  const isStudent = user?.role === "student";
  const firstName = user?.name ? user.name.split(" ")[0] : "Student";
  // "Batch 18 · CSE": the department's short form when it has one in brackets
  const deptShort = user?.department ? (user.department.match(/\(([^)]+)\)/)?.[1] || user.department) : "";
  const profileChip = [user?.batch && `Batch ${user.batch}`, deptShort].filter(Boolean).join(" · ");

  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(isStudent);
  const [error, setError] = useState("");
  const [promptDismissed, setPromptDismissed] = useState(() => isInterestsPromptDismissed(user?.id));
  const [interestsSavedMessage, setInterestsSavedMessage] = useState("");
  const [ratedMessage, setRatedMessage] = useState("");

  const loadDashboard = useCallback(async () => {
    if (!isStudent) return;
    setLoading(true);
    setError("");
    try {
      const res = await dashboardAPI.student();
      setDashboard(res.data);
    } catch (err) {
      setError(extractErrorMessage(err, "Failed to load your dashboard."));
    } finally {
      setLoading(false);
    }
  }, [isStudent]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  useEffect(() => {
    setPromptDismissed(isInterestsPromptDismissed(user?.id));
  }, [user?.id]);

  // Personal shortcuts under the hero buttons (walkthrough screen 11); a pill with nothing to show is hidden
  const nextEvent = dashboard?.next_events?.[0];
  const counts = dashboard?.counts || {};
  const shortcutDay = (iso) =>
    new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Dhaka", weekday: "short", month: "short", day: "numeric" }).format(new Date(iso));
  const shortcuts = dashboard
    ? [
        nextEvent
          ? { to: `/events/${nextEvent.id}`, icon: "event", text: `Next: ${nextEvent.title} · ${shortcutDay(nextEvent.starts_at)}` }
          : { to: "/events", icon: "event", text: "Find an event to join" },
        counts.events_to_rate > 0 && {
          href: "#rate-events",
          icon: "star",
          text: `${counts.events_to_rate} ${counts.events_to_rate === 1 ? "event" : "events"} to rate`,
        },
        counts.pending_membership_requests > 0 && {
          to: "/my-clubs",
          icon: "hourglass_top",
          text: `${counts.pending_membership_requests} join ${counts.pending_membership_requests === 1 ? "request" : "requests"} pending`,
        },
        counts.unread_notifications > 0 && {
          to: "/notifications",
          icon: "notifications",
          text: `${counts.unread_notifications} new ${counts.unread_notifications === 1 ? "notification" : "notifications"}`,
        },
      ].filter(Boolean)
    : [];

  // Links like /dashboard#rate-events (from My Activity) land on that section once it has loaded
  const location = useLocation();
  useEffect(() => {
    if (!dashboard || !location.hash) return;
    const id = requestAnimationFrame(() => {
      document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
    return () => cancelAnimationFrame(id);
  }, [dashboard, location.hash]);

  const showInterestsPrompt = Boolean(dashboard) && dashboard.has_interests === false && !promptDismissed;

  // A rated event leaves the prompt list; the count drops by one
  const handleRated = (eventId, stars) => {
    const rated = dashboard?.rating_prompts?.find((e) => e.id === eventId);
    setRatedMessage(`Thanks! You rated "${rated?.title || "the event"}" ${stars} star${stars === 1 ? "" : "s"}.`);
    setDashboard((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        rating_prompts: prev.rating_prompts.filter((e) => e.id !== eventId),
        counts: { ...prev.counts, events_to_rate: Math.max((prev.counts?.events_to_rate || 1) - 1, 0) },
      };
    });
  };

  return (
    <div className="min-h-screen bg-canvas-base text-on-surface antialiased flex flex-col justify-between selection:bg-surface-variant selection:text-primary">
      {/* Shared Stitch Navigation Header */}
      <Navbar />

      <main className="w-full pt-20 bg-canvas-base flex-1">
        <div className="max-w-[1360px] w-full mx-auto px-5 md:px-10 lg:px-16 py-6 flex flex-col gap-16">
          {showInterestsPrompt && (
            <InterestsPrompt
              userId={user?.id}
              onSaved={(interests) => {
                setInterestsSavedMessage(
                  `Saved ${interests.length} interest${interests.length === 1 ? "" : "s"}. Your club suggestions have been updated.`
                );
                loadDashboard();
              }}
              onSkip={() => setPromptDismissed(true)}
            />
          )}
          {interestsSavedMessage && (
            <div
              role="status"
              className="p-4 rounded-2xl bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-semibold flex items-center justify-between gap-3"
            >
              <span>{interestsSavedMessage}</span>
              <button
                type="button"
                onClick={() => setInterestsSavedMessage("")}
                aria-label="Dismiss"
                className="text-emerald-800/70 hover:text-emerald-900"
              >
                <span className="material-symbols-outlined text-[16px]">close</span>
              </button>
            </div>
          )}

          {/* 1. HERO: personal and calm, same style as the public home page (walkthrough screen 11) */}
          <section className="relative isolate w-full rounded-3xl lg:rounded-[2.5rem] bg-gradient-to-b from-[#e8ecff] via-[#f0f3ff] to-[#e4e9fc] border border-white/80 px-6 py-10 sm:px-10 sm:py-14 lg:py-20 overflow-hidden shadow-elevated">
            <div className="absolute -top-24 -right-24 w-80 h-80 rounded-full bg-primary/10 blur-3xl pointer-events-none -z-10" />
            <div className="absolute -bottom-24 -left-24 w-80 h-80 rounded-full bg-secondary/15 blur-3xl pointer-events-none -z-10" />
            <HeroTileFlank side="left" />
            <HeroTileFlank side="right" />

            <div className="relative z-20 max-w-2xl mx-auto flex flex-col items-center text-center">
              {isStudent && (
                <Link to="/profile" title="Your profile" className="mb-4 rounded-full ring-4 ring-white/80 shadow-md hover:shadow-lg hover:-translate-y-0.5 transition-all">
                  <Avatar avatar={user?.avatar} name={user?.name} className="w-20 h-20" textClass="text-2xl" />
                </Link>
              )}
              {profileChip && (
                <span className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-surface-white/80 text-primary-container shadow-sm mb-5 text-xs font-bold">
                  <span className="material-symbols-outlined text-[16px]">school</span>
                  {profileChip}
                </span>
              )}
              <h1 className="text-[32px] leading-10 sm:text-[44px] sm:leading-[52px] lg:text-[54px] lg:leading-[62px] font-bold text-on-surface tracking-tight mb-4">
                Welcome back,{" "}
                <span className="bg-gradient-to-r from-primary via-primary-container to-secondary-container bg-clip-text text-transparent">
                  {firstName}.
                </span>
              </h1>
              <p className="text-[17px] leading-7 text-text-muted max-w-xl mx-auto mb-8">
                Your events, clubs and notices, all in one place.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3.5">
                <Link
                  to="/clubs"
                  className="inline-flex items-center gap-2.5 px-7 py-3.5 rounded-full bg-gradient-to-r from-primary-container to-primary-hover text-on-primary text-sm font-bold shadow-[0_8px_20px_-4px_rgba(43,52,185,0.35)] hover:shadow-[0_12px_28px_-4px_rgba(43,52,185,0.5)] hover:-translate-y-0.5 transition-all"
                >
                  <span>Explore clubs</span>
                  <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
                </Link>
                <Link
                  to="/my-clubs"
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-surface-white text-on-surface text-sm font-semibold shadow-sm hover:text-primary hover:shadow-md hover:-translate-y-0.5 transition-all"
                >
                  <span className="material-symbols-outlined text-[18px] text-primary-container">groups</span>
                  <span>My Clubs</span>
                </Link>
              </div>

              {shortcuts.length > 0 && (
                <ul className="mt-8 flex flex-wrap items-center justify-center gap-2" aria-label="Your shortcuts">
                  {shortcuts.map((item) => {
                    const cls =
                      "inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-surface-white/90 border border-white shadow-xs text-xs font-semibold text-on-surface hover:text-primary hover:shadow-md hover:-translate-y-0.5 transition-all max-w-full";
                    const inner = (
                      <>
                        <span className="material-symbols-outlined text-[16px] text-primary shrink-0">{item.icon}</span>
                        <span className="truncate">{item.text}</span>
                      </>
                    );
                    return (
                      <li key={item.text} className="max-w-full">
                        {item.href ? (
                          <a href={item.href} className={cls}>{inner}</a>
                        ) : (
                          <Link to={item.to} className={cls}>{inner}</Link>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </section>

          {/* 2. STUDENT DASHBOARD DATA (GET /api/dashboard/student/) */}
          {isStudent && loading && <LoadingState message="Loading your dashboard..." />}

          {isStudent && !loading && error && (
            <div className="p-5 rounded-2xl bg-error-container text-on-error-container text-xs flex items-center justify-between gap-3">
              <span>{error}</span>
              <button
                type="button"
                onClick={loadDashboard}
                className="px-4 py-1.5 rounded-full bg-surface-white text-on-surface text-xs font-semibold shrink-0"
              >
                Retry
              </button>
            </div>
          )}

          {isStudent && !loading && !error && dashboard && (
            <>
              {/* most useful first: your next events, ratings, your clubs, then suggestions */}
              <UpcomingEvents
                events={dashboard.next_events}
                total={dashboard.counts?.events_registered_upcoming || 0}
              />
              <RatingPrompts
                events={dashboard.rating_prompts}
                total={dashboard.counts?.events_to_rate || 0}
                onRated={handleRated}
                ratedMessage={ratedMessage}
              />
              <YourCommunities />
              <SuggestedClubs clubs={dashboard.suggested_clubs} hasInterests={dashboard.has_interests} />
            </>
          )}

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
