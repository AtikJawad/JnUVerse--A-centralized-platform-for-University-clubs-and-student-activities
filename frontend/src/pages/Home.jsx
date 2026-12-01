import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Navbar from "../components/Navbar";
import ClubLogo from "../components/ClubLogo";
import { HERO_TILE_GROUPS, HeroTileFlank } from "../components/HeroTiles";
import { useClubInterestCounts } from "../hooks/useClubCount";
import { clubsAPI, eventsAPI } from "../services/api";
import { bannerStyle } from "../utils/banner";
import { getClubTheme } from "../utils/clubCategory";

/**
 * Public home page for visitors — showcase Phase 6
 *
 * What someone sees at "/" before logging in (logged-in users get their dashboard there instead,
 * see HomeRoute in App.jsx). Built from the Stitch student dashboard hero
 * (`jnuverse_student_dashboard_living_campus_experience`) and the existing club and event cards.
 * Every figure is live from the public API: GET /api/clubs/ and GET /api/events/?upcoming=true.
 */

const DHAKA = "Asia/Dhaka";
const dateLabel = (iso) =>
  new Intl.DateTimeFormat("en-US", { timeZone: DHAKA, weekday: "short", month: "short", day: "numeric" }).format(new Date(iso));
const timeLabel = (iso) =>
  new Intl.DateTimeFormat("en-US", { timeZone: DHAKA, hour: "numeric", minute: "2-digit" }).format(new Date(iso));

const STEPS = [
  { icon: "travel_explore", title: "Find clubs", text: "Browse every club at Jagannath University and follow the ones you like." },
  { icon: "how_to_reg", title: "Join and take part", text: "Ask to join a club and register for its events with your student ID." },
  { icon: "notifications_active", title: "Stay in the loop", text: "Get notices and event updates, and rate the events you attended." },
];

export default function Home() {
  const heroCounts = useClubInterestCounts(HERO_TILE_GROUPS);
  const [clubs, setClubs] = useState(null);
  const [clubCount, setClubCount] = useState(null);
  const [events, setEvents] = useState(null);
  const [eventCount, setEventCount] = useState(null);

  useEffect(() => {
    let active = true;
    clubsAPI
      .getAll({ page_size: 50 })
      .then((res) => {
        if (!active) return;
        const list = res.data?.results || [];
        setClubCount(res.data?.count ?? list.length);
        setClubs([...list].sort((a, b) => (b.follower_count || 0) - (a.follower_count || 0)).slice(0, 3));
      })
      .catch(() => active && setClubs([]));
    eventsAPI
      .getAll({ upcoming: "true", page_size: 50 })
      .then((res) => {
        if (!active) return;
        const now = new Date();
        const open = (res.data?.results || []).filter((e) => e.status === "published");
        setEventCount(open.length);
        // happening now first, then the soonest
        const rank = (e) => (new Date(e.starts_at) <= now ? 0 : 1);
        setEvents(
          [...open].sort((a, b) => rank(a) - rank(b) || new Date(a.starts_at) - new Date(b.starts_at)).slice(0, 3)
        );
      })
      .catch(() => active && setEvents([]));
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="min-h-screen bg-canvas-base flex flex-col">
      <Navbar />

      <main className="flex-1 w-full max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 pt-24 pb-8 flex flex-col gap-14">
        {/* Hero (Stitch dashboard hero, visitor version) */}
        <section className="relative w-full rounded-3xl bg-gradient-to-b from-surface-white via-surface-container-low/40 to-canvas-base p-6 sm:p-10 lg:p-14 overflow-hidden shadow-[0_4px_30px_rgba(43,52,185,0.04)]">
          <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-[620px] h-[280px] bg-gradient-to-r from-secondary-fixed/40 via-surface-lavender to-transparent rounded-full blur-3xl pointer-events-none -z-0" />
          <HeroTileFlank side="left" counts={heroCounts} />
          <HeroTileFlank side="right" counts={heroCounts} />

          <div className="relative z-20 max-w-2xl mx-auto flex flex-col items-center text-center">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-surface-lavender text-primary-container shadow-sm mb-4">
              <span className="w-2 h-2 rounded-full bg-primary-container animate-pulse" />
              <span className="text-[11px] uppercase tracking-wider font-bold">Clubs and events at Jagannath University</span>
            </div>
            <h1 className="text-[32px] leading-10 sm:text-[44px] sm:leading-[52px] font-bold text-on-surface tracking-tight mb-3">
              Your campus life,{" "}
              <span className="bg-gradient-to-r from-primary via-primary-container to-secondary-container bg-clip-text text-transparent">
                all in one place.
              </span>
            </h1>
            <p className="text-[17px] leading-7 text-text-muted max-w-xl mx-auto mb-7">
              Find student clubs, follow what interests you, and register for campus events with your JnU student
              account.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3.5">
              <Link
                to="/clubs"
                className="inline-flex items-center gap-2.5 px-7 py-3.5 rounded-full bg-gradient-to-r from-primary-container to-primary-hover text-on-primary text-sm font-bold shadow-[0_8px_20px_-4px_rgba(43,52,185,0.35)] hover:-translate-y-0.5 transition-all"
              >
                <span>Explore clubs</span>
                <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
              </Link>
              <Link
                to="/register"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-surface-white text-on-surface text-sm font-semibold shadow-sm hover:bg-surface-lavender/50 transition-all"
              >
                <span className="material-symbols-outlined text-[18px] text-primary-container">person_add</span>
                <span>Join JnUVerse</span>
              </Link>
            </div>
            <p className="text-xs text-text-muted mt-5">
              Already have an account?{" "}
              <Link to="/login" className="font-bold text-primary hover:underline">
                Sign in
              </Link>
            </p>

            {/* Live figures (hidden until loaded, never guessed) */}
            {clubCount !== null && eventCount !== null && (
              <div className="mt-8 grid grid-cols-3 gap-3 w-full max-w-lg">
                {[
                  [clubCount, clubCount === 1 ? "club" : "clubs", "groups"],
                  [eventCount, eventCount === 1 ? "upcoming event" : "upcoming events", "event"],
                  ["100%", "verified JnU students", "verified_user"],
                ].map(([value, label, icon]) => (
                  <div key={label} className="rounded-2xl bg-surface-white/90 border border-border-subtle px-3 py-3 flex flex-col items-center gap-0.5">
                    <span className="material-symbols-outlined text-primary text-[20px]">{icon}</span>
                    <span className="text-xl font-extrabold text-on-surface">{value}</span>
                    <span className="text-[11px] text-text-muted leading-tight">{label}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Popular clubs */}
        <section className="flex flex-col gap-5" aria-labelledby="home-clubs">
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 id="home-clubs" className="text-2xl sm:text-[28px] font-bold text-on-surface tracking-tight">
                Popular clubs.
              </h2>
              <p className="text-sm text-text-muted mt-1">The clubs with the most followers right now.</p>
            </div>
            <Link to="/clubs" className="shrink-0 inline-flex items-center gap-1 min-h-[24px] py-1 text-sm font-bold text-primary hover:underline">
              All clubs <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {clubs === null &&
              [0, 1, 2].map((i) => <div key={i} className="h-48 rounded-3xl bg-surface-white border border-border-subtle animate-pulse" />)}
            {clubs?.map((club) => {
              const theme = getClubTheme(club);
              return (
                <Link
                  key={club.id}
                  to={`/clubs/${club.slug}`}
                  className="group rounded-3xl bg-surface-white border border-border-subtle overflow-hidden shadow-[0_4px_20px_-2px_rgba(43,52,185,0.04)] hover:shadow-md hover:-translate-y-0.5 transition-all flex flex-col"
                >
                  <div className="h-24 w-full bg-gradient-to-r from-primary to-primary-hover">
                    {club.cover && <img src={club.cover} alt="" className="w-full h-full object-cover" loading="lazy" />}
                  </div>
                  <div className="px-6 pb-6 flex flex-col gap-3 flex-1">
                    {/* only the logo overlaps the cover; the name sits below it */}
                    <ClubLogo src={club.logo} name={club.name} className={`-mt-7 w-14 h-14 shrink-0 rounded-2xl border-4 border-surface-white shadow-sm flex items-center justify-center ${theme.iconBg}`}>
                      <span className="material-symbols-outlined text-[24px]">{theme.icon}</span>
                    </ClubLogo>
                    <div className="min-w-0">
                      <h3 className="font-bold text-on-surface group-hover:text-primary truncate">{club.name}</h3>
                      <p className={`text-xs font-semibold ${theme.categoryColor || "text-primary"}`}>{theme.category}</p>
                    </div>
                  <p className="text-sm text-text-muted line-clamp-2">{club.description}</p>
                  <p className="mt-auto text-xs text-text-muted flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-[16px]">group</span>
                    {club.follower_count || 0} {club.follower_count === 1 ? "follower" : "followers"}
                  </p>
                  </div>
                </Link>
              );
            })}
            {clubs?.length === 0 && <p className="text-sm text-text-muted">No clubs yet.</p>}
          </div>
        </section>

        {/* Coming up */}
        <section className="flex flex-col gap-5" aria-labelledby="home-events">
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 id="home-events" className="text-2xl sm:text-[28px] font-bold text-on-surface tracking-tight">
                Coming up on campus.
              </h2>
              <p className="text-sm text-text-muted mt-1">Events happening now and soon. Sign in to register.</p>
            </div>
            <Link to="/events" className="shrink-0 inline-flex items-center gap-1 min-h-[24px] py-1 text-sm font-bold text-primary hover:underline">
              All events <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {events === null &&
              [0, 1, 2].map((i) => <div key={i} className="h-64 rounded-3xl bg-surface-white border border-border-subtle animate-pulse" />)}
            {events?.map((event) => {
              const live = new Date(event.starts_at) <= new Date();
              return (
                <Link
                  key={event.id}
                  to={`/events/${event.id}`}
                  className="group rounded-3xl bg-surface-white border border-border-subtle overflow-hidden shadow-[0_4px_20px_-2px_rgba(43,52,185,0.04)] hover:shadow-md hover:-translate-y-0.5 transition-all flex flex-col"
                >
                  <div
                    className="h-40 w-full bg-gradient-to-br from-surface-lavender via-surface-container to-secondary-fixed/40 p-4 flex items-start justify-end"
                    style={bannerStyle(event.banner, "light")}
                  >
                    <span className={`px-3 py-1 rounded-full text-xs font-bold shadow-xs ${live ? "bg-emerald-50 text-emerald-800" : "bg-surface-white text-primary"}`}>
                      {live ? "Happening now" : dateLabel(event.starts_at)}
                    </span>
                  </div>
                  <div className="p-5 flex flex-col gap-1.5">
                    <p className="text-xs font-semibold text-primary truncate">{event.club?.name}</p>
                    <h3 className="font-bold text-on-surface group-hover:text-primary">{event.title}</h3>
                    <p className="text-xs text-text-muted flex items-center gap-1.5">
                      <span className="material-symbols-outlined text-[16px]">schedule</span>
                      {dateLabel(event.starts_at)} · {timeLabel(event.starts_at)}
                    </p>
                    <p className="text-xs text-text-muted flex items-center gap-1.5 truncate">
                      <span className="material-symbols-outlined text-[16px]">location_on</span>
                      {event.venue}
                    </p>
                  </div>
                </Link>
              );
            })}
            {events?.length === 0 && <p className="text-sm text-text-muted">No upcoming events right now.</p>}
          </div>
        </section>

        {/* How it works */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-5" aria-label="How JnUVerse works">
          {STEPS.map((step, i) => (
            <div key={step.title} className="p-6 rounded-3xl bg-surface-white border border-border-subtle flex gap-4">
              <div className="w-11 h-11 shrink-0 rounded-2xl bg-surface-lavender text-primary flex items-center justify-center">
                <span className="material-symbols-outlined text-[22px]">{step.icon}</span>
              </div>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-text-muted">Step {i + 1}</p>
                <h3 className="font-bold text-on-surface">{step.title}</h3>
                <p className="text-sm text-text-muted mt-1">{step.text}</p>
              </div>
            </div>
          ))}
        </section>

        {/* Club operator call-to-action (same strip as Explore Clubs) */}
        <section className="p-6 md:p-8 rounded-3xl bg-surface-lavender/50 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-full bg-primary text-white flex items-center justify-center shrink-0 shadow-sm">
              <span className="material-symbols-outlined text-[24px]">school</span>
            </div>
            <div className="flex flex-col">
              <h2 className="text-base font-bold text-on-surface">Running a club at JnU?</h2>
              <p className="text-xs text-text-muted mt-0.5">
                Register your club to publish events and notices and manage members on JnUVerse.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <Link
              to="/operator/login"
              className="px-5 py-2 rounded-full bg-surface-white hover:bg-surface-white/80 text-on-surface text-xs font-semibold shadow-sm transition-all"
            >
              Operator Sign In
            </Link>
            <Link
              to="/register/club"
              className="px-5 py-2 rounded-full bg-primary hover:bg-primary-hover text-white text-xs font-semibold shadow-sm transition-all"
            >
              Register Your Club
            </Link>
          </div>
        </section>
      </main>

      <footer className="w-full bg-surface-container-low border-t border-border-subtle mt-16">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-text-muted">
            <p>© 2026 JnUVerse · A student project for Jagannath University</p>
            <p>Centralized Student &amp; Club Portal</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
