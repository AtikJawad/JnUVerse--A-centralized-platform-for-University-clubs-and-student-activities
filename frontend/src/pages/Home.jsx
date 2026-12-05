import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Navbar from "../components/Navbar";
import ClubLogo from "../components/ClubLogo";
import { HeroTileFlank } from "../components/HeroTiles";
import { clubsAPI, eventsAPI } from "../services/api";
import { bannerStyle } from "../utils/banner";
import { getClubTheme } from "../utils/clubCategory";
import HandIcon from "../components/HandIcon";

/**
 * Public home page for visitors — showcase Phase 6
 *
 * What someone sees at "/" before logging in (logged-in users get their dashboard there instead,
 * see HomeRoute in App.jsx). Built from the Stitch student dashboard hero
 * (`jnuverse_student_dashboard_living_campus_experience`) and the existing club and event cards.
 * Clubs and events are live from the public API: GET /api/clubs/ and GET /api/events/?upcoming=true.
 * No counts on the page (Anik, walkthrough screen 5): the hero says what a visitor can do instead.
 */

const DHAKA = "Asia/Dhaka";
const dateLabel = (iso) =>
  new Intl.DateTimeFormat("en-US", { timeZone: DHAKA, weekday: "short", month: "short", day: "numeric" }).format(new Date(iso));
const timeLabel = (iso) =>
  new Intl.DateTimeFormat("en-US", { timeZone: DHAKA, hour: "numeric", minute: "2-digit" }).format(new Date(iso));

// a short club description: the first sentence (the full text is on the club page)
const shortDescription = (text = "") => {
  const match = text.trim().match(/^.+?[.!?](?=\s|$)/);
  return match ? match[0] : text.trim();
};

// "How JnUVerse works" — one card for students, one for club operators
const GUIDES = [
  {
    key: "students",
    icon: "school",
    title: "For students",
    text: "Find your clubs and never miss a campus event.",
    steps: [
      "Create your account with your JnU student ID and university email.",
      "Pick your interests, and JnUVerse suggests clubs that match.",
      "Follow clubs or ask to join them; the club approves your request.",
      "Register for events, get notices and rate the events you attended.",
    ],
    actions: [{ to: "/register", label: "Join as a student", primary: true }],
  },
  {
    key: "operators",
    icon: "groups",
    title: "For club operators",
    text: "Run your club's members, events and notices in one place.",
    steps: [
      "Register your club. One operator account manages it.",
      "Add your logo, cover photo and interests so students find you.",
      "Approve membership requests and publish events.",
      "Send notices, mark attendance and see how your events performed.",
    ],
    actions: [
      { to: "/register/club", label: "Register your club", primary: true },
      { to: "/login", label: "Sign in" },
    ],
  },
];

// what a visitor can do (no numbers)
const HERO_POINTS = [
  { icon: "groups", label: "Follow clubs" },
  { icon: "event", label: "Register for events" },
  { icon: "verified_user", label: "Verified JnU students" },
];


export default function Home() {
  const [clubs, setClubs] = useState(null);
  const [events, setEvents] = useState(null);

  useEffect(() => {
    let active = true;
    clubsAPI
      .getAll({ page_size: 50 })
      .then((res) => {
        if (!active) return;
        const list = res.data?.results || [];
        setClubs([...list].sort((a, b) => (b.follower_count || 0) - (a.follower_count || 0)).slice(0, 3));
      })
      .catch(() => active && setClubs([]));
    eventsAPI
      .getAll({ upcoming: "true", page_size: 50 })
      .then((res) => {
        if (!active) return;
        const now = new Date();
        const open = (res.data?.results || []).filter((e) => e.status === "published");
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

      <main className="flex-1 w-full max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 pt-24 pb-8 flex flex-col gap-20">
        {/* Hero (Stitch dashboard hero, visitor version) */}
        <section className="relative isolate w-full rounded-3xl lg:rounded-[2.5rem] bg-gradient-to-b from-[#e8ecff] via-[#f0f3ff] to-[#e4e9fc] border border-white/80 px-6 py-10 sm:px-10 sm:py-14 lg:py-20 overflow-hidden shadow-elevated">
          {/* soft glows, as on the registration picture cards */}
          <div className="absolute -top-24 -right-24 w-80 h-80 rounded-full bg-primary/10 blur-3xl pointer-events-none -z-10" />
          <div className="absolute -bottom-24 -left-24 w-80 h-80 rounded-full bg-secondary/15 blur-3xl pointer-events-none -z-10" />
          <HeroTileFlank side="left" />
          <HeroTileFlank side="right" />

          <div className="relative z-20 max-w-2xl mx-auto flex flex-col items-center text-center">
            {/* the dot sits inside the text, so on a phone both lines stay centred with the dot beside the words */}
            <p className="max-w-full px-4 py-1.5 rounded-2xl sm:rounded-full bg-surface-white/80 text-primary-container shadow-sm mb-5 text-center text-[11px] uppercase tracking-wider font-bold">
              <span className="inline-block w-2 h-2 mr-2 align-middle -mt-0.5 rounded-full bg-primary-container animate-pulse" aria-hidden="true" />
              Clubs and events at Jagannath University
            </p>
            <h1 className="text-[32px] leading-10 sm:text-[44px] sm:leading-[52px] lg:text-[54px] lg:leading-[62px] font-bold text-on-surface tracking-tight mb-4">
              Your campus life,{" "}
              {/* two balanced lines */}
              <br />
              <span className="bg-gradient-to-r from-primary via-primary-container to-secondary-container bg-clip-text text-transparent">
                all in one place.
              </span>
            </h1>
            <p className="text-[17px] leading-7 text-text-muted max-w-xl mx-auto mb-8">
              Find student clubs, follow what interests you, and register for campus events with your JnU student
              account.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3.5">
              <Link
                to="/clubs"
                className="inline-flex items-center gap-2.5 px-7 py-3.5 rounded-full bg-gradient-to-r from-primary-container to-primary-hover text-on-primary text-sm font-bold shadow-[0_8px_20px_-4px_rgba(43,52,185,0.35)] hover:-translate-y-0.5 hover:shadow-[0_12px_28px_-4px_rgba(43,52,185,0.5)] transition-all"
              >
                <span>Explore clubs</span>
                <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
              </Link>
              <Link
                to="/register"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-surface-white text-on-surface text-sm font-semibold shadow-sm hover:text-primary hover:shadow-md hover:-translate-y-0.5 transition-all"
              >
                <span className="material-symbols-outlined text-[18px] text-primary-container">person_add</span>
                <span>Join JnUVerse</span>
              </Link>
            </div>

            {/* What a visitor can do (no numbers) */}
            <ul className="mt-8 flex flex-wrap items-center justify-center gap-2">
              {HERO_POINTS.map(({ icon, label }) => (
                <li key={label} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-surface-white/90 border border-white shadow-xs text-xs font-semibold text-on-surface">
                  <span className="material-symbols-outlined text-primary text-[16px]" aria-hidden="true">{icon}</span>
                  {label}
                </li>
              ))}
            </ul>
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
                    {club.description && (
                      <p className="text-sm text-text-muted line-clamp-2">{shortDescription(club.description)}</p>
                    )}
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

        {/* How JnUVerse works: students and club operators (replaces the steps and the club strip) */}
        <section className="flex flex-col gap-5" aria-labelledby="home-guide">
          <div>
            <h2 id="home-guide" className="text-2xl sm:text-[28px] font-bold text-on-surface tracking-tight">
              How JnUVerse works.
            </h2>
            <p className="text-sm text-text-muted mt-1">Four steps for students and four for the clubs.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {GUIDES.map((guide) => (
              <div
                key={guide.key}
                className={`p-6 sm:p-8 rounded-3xl border flex flex-col gap-6 ${
                  guide.key === "students"
                    ? "bg-surface-white border-border-subtle shadow-[0_4px_20px_-2px_rgba(43,52,185,0.04)]"
                    : "bg-surface-lavender/50 border-transparent"
                }`}
              >
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 shrink-0 rounded-2xl text-primary-container flex items-center justify-center bg-surface-white border border-border-subtle shadow-[0_6px_16px_-8px_rgba(43,52,185,0.25)]">
                    <HandIcon name={guide.icon} className="w-[31px] h-[31px] text-[24px]" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-on-surface">{guide.title}</h3>
                    <p className="text-sm text-text-muted">{guide.text}</p>
                  </div>
                </div>
                <ol className="flex flex-col gap-4">
                  {guide.steps.map((step, i) => (
                    <li key={step} className="flex items-start gap-3">
                      <span className="w-7 h-7 shrink-0 rounded-full bg-surface-white border border-border-subtle text-primary text-xs font-bold flex items-center justify-center">
                        {i + 1}
                      </span>
                      <span className="text-sm text-on-surface pt-1">{step}</span>
                    </li>
                  ))}
                </ol>
                <div className="mt-auto flex flex-wrap items-center gap-3">
                  {guide.actions.map((action) => (
                    <Link
                      key={action.to}
                      to={action.to}
                      className={`px-5 py-2.5 rounded-full text-sm font-semibold shadow-sm transition-all ${
                        action.primary
                          ? "bg-primary hover:bg-primary-hover text-white hover:shadow-md hover:-translate-y-0.5"
                          : "bg-surface-white text-on-surface hover:text-primary hover:shadow-md hover:-translate-y-0.5"
                      }`}
                    >
                      {action.label}
                    </Link>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>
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
