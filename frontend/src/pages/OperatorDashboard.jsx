import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import Navbar from "../components/Navbar";
import ClubLogo from "../components/ClubLogo";
import Avatar from "../components/Avatar";
import ConfirmDialog from "../components/ConfirmDialog";
import Toast from "../components/Toast";
import api, { clubsAPI, dashboardAPI, eventsAPI, extractErrorMessage, noticesAPI } from "../services/api";
import { avatarUrl } from "../utils/avatars";
import HandIcon from "../components/HandIcon";
import { WHITE_TILE } from "../utils/iconTile";

/**
 * OperatorDashboard — Week 7 Stage 5, redesigned at walkthrough screen 19 (Anik's choices)
 *
 * From Stitch `jnuverse_club_operator_dashboard_minimal_redesign/code.html`, now in the same style as the
 * student dashboard: a hero banner (cover photo or lavender gradient, logo, welcome, to-do pills and a
 * drifting ribbon of the club's real items), four
 * stat cards with tinted icons, the membership requests list (Reject asks first; modern toasts), next and
 * recent events, colourful quick-action tiles and a mini club card. No "Verified" badge or "@handle".
 * Data: GET /api/dashboard/club/, GET /api/clubs/:slug/ and GET /api/clubs/:slug/membership-requests/.
 */

const CARD = "bg-surface-white rounded-3xl shadow-[0_4px_24px_rgba(43,52,185,0.04)]";

const dhaka = (iso, options) =>
  iso ? new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Dhaka", ...options }).format(new Date(iso)) : "";
const shortDate = (iso) => dhaka(iso, { month: "short", day: "numeric" });
const dayDate = (iso) => dhaka(iso, { weekday: "short", month: "short", day: "numeric" });
const plural = (n, word, many = `${word}s`) => `${n} ${n === 1 ? word : many}`;

function appliedAgo(iso) {
  if (!iso) return "";
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / (24 * 60 * 60 * 1000));
  if (days <= 0) return "Applied today";
  if (days === 1) return "Applied yesterday";
  return `Applied ${days} days ago`;
}

/**
 * Club-life ribbon (walkthrough screen 19, Anik): the club's real items (next events, latest notices, recently
 * rated events, mixed) drift sideways in a frosted-glass lane along the bottom of the hero, with a "Club life"
 * label. Calm reading pace (about 25 px a second, measured from the track); pauses on hover or focus. The list
 * is drawn twice for a seamless loop; the copy is hidden from screen readers and the keyboard.
 */
const RIBBON_SPEED = 25; // px per second

function ClubRibbon({ items }) {
  const trackRef = useRef(null);
  const [seconds, setSeconds] = useState(60);

  // one loop = half the track (the list is drawn twice)
  useEffect(() => {
    const el = trackRef.current;
    if (!el) return undefined;
    const measure = () => setSeconds(Math.max(30, Math.round(el.scrollWidth / 2 / RIBBON_SPEED)));
    measure();
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(measure) : null;
    ro?.observe(el);
    return () => ro?.disconnect();
  }, [items]);

  if (items.length === 0) return null;
  const card = (item, copy) => (
    <li key={`${copy ? "copy" : "item"}-${item.key}`} className="shrink-0" aria-hidden={copy || undefined}>
      <Link
        to={item.to}
        state={item.state}
        tabIndex={copy ? -1 : undefined}
        className="flex items-center gap-3 w-[270px] sm:w-[310px] h-[68px] pl-3 pr-4 rounded-2xl bg-surface-white/95 border border-white shadow-[0_8px_20px_-10px_rgba(43,52,185,0.35)] hover:shadow-[0_12px_26px_-8px_rgba(43,52,185,0.45)] hover:-translate-y-0.5 transition-all"
      >
        <span className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 bg-surface-white border border-border-subtle shadow-[0_6px_16px_-8px_rgba(43,52,185,0.25)] ${item.tint}`}>
          <HandIcon name={item.icon} className="w-7 h-7" />
        </span>
        <span className="flex flex-col min-w-0 text-left">
          <span className="text-[10.5px] font-bold uppercase tracking-wider text-text-muted">{item.label}</span>
          <span className="text-[13px] leading-[17px] font-semibold text-on-surface line-clamp-2">{item.title}</span>
        </span>
      </Link>
    </li>
  );
  return (
    <div className="mt-10 -mx-6 sm:-mx-10 -mb-10 sm:-mb-14 lg:-mb-16 bg-surface-white/45 backdrop-blur-md border-t border-white/80 flex flex-col sm:flex-row sm:items-center">
      <div className="shrink-0 flex items-center gap-2 px-6 pt-4 sm:py-0 sm:pl-8 sm:pr-5 sm:self-stretch sm:border-r sm:border-white/80">
        <span className="relative flex w-2.5 h-2.5">
          <span className="absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-70 animate-ping motion-reduce:animate-none" />
          <span className="relative inline-flex w-2.5 h-2.5 rounded-full bg-emerald-500" />
        </span>
        <span className="text-[11px] font-bold uppercase tracking-widest text-primary whitespace-nowrap">Club life</span>
      </div>
      <div
        className="jv-ribbon relative flex-1 min-w-0 overflow-hidden py-4"
        style={{
          maskImage: "linear-gradient(90deg, transparent, #000 6%, #000 94%, transparent)",
          WebkitMaskImage: "linear-gradient(90deg, transparent, #000 6%, #000 94%, transparent)",
        }}
      >
        <ul ref={trackRef} className="jv-marquee flex w-max gap-3 px-3" style={{ "--jv-marquee-time": `${seconds}s` }} aria-label="Club life">
          {items.map((item) => card(item, false))}
          {items.map((item) => card(item, true))}
        </ul>
      </div>
    </div>
  );
}

/** Stat card with a hand-drawn icon on a white tile (walkthrough screen 19 trial). */
/**
 * Get-started checklist for a new club (walkthrough screen 31, Anik): six steps that tick themselves from the
 * real club data, each linking to where it is done, with a small progress ring. Hidden once all are done.
 */
function GetStarted({ steps }) {
  const done = steps.filter((st) => st.done).length;
  if (done === steps.length) return null;
  const r = 22;
  const c = 2 * Math.PI * r;
  return (
    <section className={`${CARD} p-6 sm:p-8`} aria-labelledby="get-started-title">
      <div className="flex items-center gap-4 mb-5">
        <svg width="56" height="56" viewBox="0 0 56 56" role="img" aria-label={`${done} of ${steps.length} done`} className="shrink-0">
          <circle cx="28" cy="28" r={r} fill="none" stroke="#E2E4F3" strokeWidth="6" />
          <circle
            cx="28"
            cy="28"
            r={r}
            fill="none"
            stroke="#444ED0"
            strokeWidth="6"
            strokeLinecap="round"
            strokeDasharray={`${(done / steps.length) * c} ${c}`}
            transform="rotate(-90 28 28)"
          />
          <text x="28" y="32" textAnchor="middle" fontSize="13" fontWeight="800" fill="#181A2C">
            {done}/{steps.length}
          </text>
        </svg>
        <div>
          <h2 id="get-started-title" className="text-xl font-bold text-on-surface">
            Get your club ready
          </h2>
          <p className="text-[14px] text-text-muted">
            {done} of {steps.length} done. Students see your logo, cover photo and description first.
          </p>
        </div>
      </div>
      <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {steps.map((st) => (
          <li key={st.key}>
            <Link
              to={st.to}
              state={st.state}
              className={`flex items-center gap-3 p-3.5 rounded-2xl border transition-colors ${
                st.done
                  ? "border-emerald-100 bg-emerald-50/60 hover:bg-emerald-50"
                  : "border-border-subtle hover:border-primary/40 hover:bg-surface-lavender/50"
              }`}
            >
              <span className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${WHITE_TILE} ${st.done ? "text-emerald-600" : st.tone}`}>
                {st.done ? (
                  <span className="material-symbols-outlined text-[24px]">check</span>
                ) : (
                  <HandIcon name={st.icon} className="w-7 h-7 text-[20px]" />
                )}
              </span>
              <span className="min-w-0">
                <span className={`block text-[14px] font-bold ${st.done ? "text-emerald-800 line-through decoration-emerald-300" : "text-on-surface"}`}>
                  {st.title}
                </span>
                <span className="block text-[13px] text-text-muted">{st.done ? "Done" : st.hint}</span>
              </span>
              {!st.done && <span className="material-symbols-outlined text-[18px] text-primary ml-auto">arrow_forward</span>}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

function StatCard({ stat, icon, iconClass, label, value, caption, to, cta }) {
  return (
    <div className={`${CARD} p-6 flex flex-col justify-between gap-4 hover:-translate-y-0.5 hover:shadow-[0_14px_36px_-6px_rgba(43,52,185,0.12)] transition-all`}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-col gap-1" data-stat={stat}>
          <span className="text-[11px] uppercase tracking-wider font-bold text-text-muted">{label}</span>
          <span className="text-[32px] leading-10 font-extrabold tracking-tight text-on-surface">{value}</span>
          {caption && <span className="text-[13px] text-text-muted">{caption}</span>}
        </div>
        <div className={`w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 bg-surface-white border border-border-subtle shadow-[0_6px_16px_-8px_rgba(43,52,185,0.25)] ${iconClass}`}>
          <HandIcon name={icon} className="w-9 h-9" />
        </div>
      </div>
      {to && (
        <Link
          to={to}
          className="self-start inline-flex items-center gap-1 min-h-6 py-1 text-xs font-bold text-primary hover:text-primary-hover hover:gap-1.5 transition-all"
        >
          {cta}
          <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
        </Link>
      )}
    </div>
  );
}

export default function OperatorDashboard() {
  const { user } = useAuth();
  const slug = user?.club?.slug;

  const [dashboard, setDashboard] = useState(null);
  const [club, setClub] = useState(null);
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [rowBusy, setRowBusy] = useState({});
  const [toast, setToast] = useState(null); // {type, title, text, image}
  const [rejectTarget, setRejectTarget] = useState(null);
  const [notices, setNotices] = useState([]); // latest club notices, for the hero ribbon
  const [eventTotal, setEventTotal] = useState(null); // every event the club made (get-started checklist)
  // the checklist waits for both extra requests, so a set-up club never sees it flash while they load
  const [noticesReady, setNoticesReady] = useState(false);
  const [eventsReady, setEventsReady] = useState(false);

  const loadAll = useCallback(async () => {
    if (!slug) {
      setError("No club is linked to this operator account.");
      setLoading(false);
      return;
    }
    setLoading(true);
    setError("");
    try {
      const [dashRes, clubRes, reqRes] = await Promise.all([
        dashboardAPI.club(),
        clubsAPI.getBySlug(slug),
        api.get(`/api/clubs/${slug}/membership-requests/`, { params: { page_size: 50 } }),
      ]);
      setDashboard(dashRes.data);
      setClub(clubRes.data);
      setRequests(reqRes.data?.results || []);
      // the ribbon's notices are extra: the dashboard works without them
      noticesAPI
        .getAll({ mine: true, page_size: 10 })
        .then((res) => setNotices(res.data?.results || []))
        .catch(() => setNotices([]))
        .finally(() => setNoticesReady(true));
      eventsAPI
        .getAll({ mine: true, page_size: 1 })
        .then((res) => setEventTotal(res.data?.count ?? (res.data?.results || []).length))
        .catch(() => setEventTotal(null))
        .finally(() => setEventsReady(true));
    } catch (err) {
      setError(extractErrorMessage(err, "Failed to load your club dashboard."));
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const filteredRequests = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return requests;
    return requests.filter((r) =>
      [r.name, r.department, r.student_id].some((v) => (v || "").toLowerCase().includes(q))
    );
  }, [requests, search]);

  // Approve / reject inline (same endpoints as the Members page); counts refresh from the server
  const decide = async (request, action) => {
    setRowBusy((prev) => ({ ...prev, [request.id]: action }));
    try {
      // Explicit endpoints (auditable against openapi.yml)
      if (action === "approve") {
        await api.post(`/api/clubs/${slug}/memberships/${request.id}/approve/`);
      } else {
        await api.post(`/api/clubs/${slug}/memberships/${request.id}/reject/`);
      }
      setRequests((prev) => prev.filter((r) => r.id !== request.id));
      setToast(
        action === "approve"
          ? { type: "success", title: "Request approved", text: `${request.name} is now a member.`, image: avatarUrl(request.avatar) }
          : { type: "info", title: "Request rejected", text: `${request.name} will be told the request was not approved.`, image: avatarUrl(request.avatar) }
      );
      dashboardAPI
        .club()
        .then((res) => setDashboard(res.data))
        .catch(() => {});
    } catch (err) {
      setToast({ type: "error", title: "Something went wrong", text: extractErrorMessage(err, `Failed to ${action} this request.`) });
    } finally {
      setRowBusy((prev) => {
        const next = { ...prev };
        delete next[request.id];
        return next;
      });
    }
  };

  const counts = dashboard?.counts || {};
  const ratings = dashboard?.ratings || {};
  const clubName = club?.name || dashboard?.club?.name || user?.club?.name || "Your club";
  const publicPath = slug ? `/clubs/${slug}` : "/clubs";
  const EDIT_STATE = { edit: true }; // opens the club page in edit mode

  // Get-started checklist (screen 31): ticks come from the real club data
  const setupSteps = club
    ? [
        { key: "logo", title: "Add a logo", hint: "Shown on every card of your club", icon: "photo_camera", tone: "text-primary-container", done: Boolean(club.logo), to: publicPath, state: EDIT_STATE },
        { key: "cover", title: "Add a cover photo", hint: "The wide photo on your club page", icon: "palette", tone: "text-secondary", done: Boolean(club.cover), to: publicPath, state: EDIT_STATE },
        { key: "about", title: "Write a description", hint: "Tell students what your club does", icon: "edit_note", tone: "text-blue-600", done: Boolean((club.description || "").trim()), to: publicPath, state: EDIT_STATE },
        { key: "interests", title: "Pick interests", hint: "Helps students find your club", icon: "travel_explore", tone: "text-emerald-600", done: (club.interests || []).length > 0, to: publicPath, state: EDIT_STATE },
        { key: "event", title: "Create your first event", hint: "Start as a draft, publish when ready", icon: "event", tone: "text-amber-600", done: (eventTotal ?? 1) > 0, to: "/operator/events/new" },
        { key: "notice", title: "Post your first notice", hint: "Say hello to your followers", icon: "campaign", tone: "text-rose-500", done: notices.length > 0, to: "/operator/notices" },
      ]
    : [];
  // a club that has set nothing up yet is here for the first time
  const firstVisit = club && noticesReady && eventTotal === 0 && setupSteps.every((st) => !st.done);
  const pendingCount = counts.pending_membership_requests ?? requests.length;
  const nextEvent = dashboard?.next_events?.[0];

  // To-do pills in the hero; a pill with nothing to show is hidden
  const todos = dashboard
    ? [
        pendingCount > 0 && { href: "#requests", icon: "person_add", text: `${plural(pendingCount, "request")} to review` },
        counts.pending_collaboration_requests > 0 && {
          to: "/operator/collaborations",
          icon: "handshake",
          text: `${plural(counts.pending_collaboration_requests, "collaboration")} to answer`,
        },
        nextEvent
          ? { to: `/events/${nextEvent.id}`, icon: "event", text: `Next: ${nextEvent.title} · ${shortDate(nextEvent.starts_at)}` }
          : { to: "/operator/events/new", icon: "add_circle", text: "No upcoming event: create one" },
        counts.draft_events > 0 && { to: "/operator/events", icon: "edit_note", text: `${plural(counts.draft_events, "draft")} not published` },
      ].filter(Boolean)
    : [];

  // Hero ribbon: next events, latest notices, recently rated events (real club items), mixed so the
  // colours alternate instead of three cards of one kind in a row
  const ribbonGroups = dashboard
    ? [
        (dashboard.next_events || []).slice(0, 3).map((e) => ({
          key: `next-${e.id}`,
          icon: "event",
          tint: "text-secondary",
          label: `Next event · ${shortDate(e.starts_at)}`,
          title: e.title,
          to: `/events/${e.id}`,
        })),
        [...notices]
          .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
          .slice(0, 3)
          .map((n) => ({
            key: `notice-${n.id}`,
            icon: "campaign",
            tint: "text-amber-700",
            label: `Notice · ${shortDate(n.created_at)}`,
            title: n.title,
            to: publicPath,
            state: { noticeId: n.id },
          })),
        (dashboard.recent_events || [])
          .filter((e) => e.rating_count > 0 && typeof e.average_rating === "number")
          .slice(0, 3)
          .map((e) => ({
            key: `rated-${e.id}`,
            icon: "star",
            tint: "text-emerald-700",
            label: `Rated ★ ${e.average_rating.toFixed(1)}`,
            title: e.title,
            to: `/operator/events/${e.id}/analytics`,
          })),
      ]
    : [];
  const ribbonItems = [];
  for (let i = 0; i < Math.max(0, ...ribbonGroups.map((g) => g.length)); i += 1) {
    ribbonGroups.forEach((g) => g[i] && ribbonItems.push(g[i]));
  }

  const quickActions = [
    { to: "/operator/events/new", icon: "add_circle", title: "New event", text: "Create and publish", tint: "from-purple-100 to-purple-50", iconClass: "text-purple-700" },
    { to: "/operator/notices", icon: "campaign", title: "Post a notice", text: "Tell followers or members", tint: "from-amber-100 to-amber-50", iconClass: "text-amber-700" },
    { to: "/operator/members", icon: "groups", title: "Members", text: plural(counts.members ?? 0, "member"), tint: "from-sky-100 to-sky-50", iconClass: "text-primary-container" },
    { to: publicPath, state: EDIT_STATE, icon: "edit", title: "Edit profile", text: "Logo, cover, interests", tint: "from-emerald-100 to-emerald-50", iconClass: "text-emerald-700" },
  ];

  return (
    <div className="min-h-screen bg-canvas-base text-on-surface antialiased flex flex-col">
      <Navbar />

      {rejectTarget && (
        <ConfirmDialog
          icon="person_remove"
          image={avatarUrl(rejectTarget.avatar)}
          title={`Reject ${rejectTarget.name}'s request?`}
          body="They'll get a notification that the request was not approved. They can ask to join again later."
          confirmLabel="Reject request"
          busy={Boolean(rowBusy[rejectTarget.id])}
          onConfirm={async () => {
            await decide(rejectTarget, "reject");
            setRejectTarget(null);
          }}
          onCancel={() => setRejectTarget(null)}
        />
      )}

      <main className="w-full pt-20 flex-1">
        <div className="max-w-[1360px] w-full mx-auto px-5 md:px-10 lg:px-16 py-6 flex flex-col gap-12">
          {/* 1. HERO: the club's cover photo (or the lavender gradient), logo, welcome and to-do pills */}
          <section className="relative isolate w-full rounded-3xl lg:rounded-[2.5rem] bg-gradient-to-b from-[#e8ecff] via-[#f0f3ff] to-[#e4e9fc] border border-white/80 px-6 py-10 sm:px-10 sm:py-14 lg:py-16 overflow-hidden shadow-elevated">
            {club?.cover && (
              <>
                <img src={club.cover} alt="" className="absolute inset-0 w-full h-full object-cover -z-20" aria-hidden="true" />
                <div className="absolute inset-0 bg-gradient-to-b from-[#eef0ff]/90 via-[#f3f4ff]/90 to-[#e8ebff]/95 -z-10" aria-hidden="true" />
              </>
            )}
            <div className="absolute -top-24 -right-24 w-80 h-80 rounded-full bg-primary/10 blur-3xl pointer-events-none -z-10" />
            <div className="absolute -bottom-24 -left-24 w-80 h-80 rounded-full bg-secondary/15 blur-3xl pointer-events-none -z-10" />

            <div className="relative max-w-3xl mx-auto flex flex-col items-center text-center">
              {/* the logo floats gently with a soft breathing glow behind it (Anik) */}
              <div className="relative mb-6">
                <span className="jv-breathe absolute -inset-5 rounded-full bg-gradient-to-br from-primary-container/40 via-secondary-container/50 to-primary/30 blur-2xl" aria-hidden="true" />
                <ClubLogo
                  src={club?.logo}
                  name={clubName}
                  className="jv-logo-float relative w-20 h-20 rounded-3xl bg-primary text-white flex items-center justify-center ring-4 ring-white/90 shadow-[0_14px_30px_-8px_rgba(43,52,185,0.45)]"
                >
                  <span className="material-symbols-outlined text-[36px]">groups</span>
                </ClubLogo>
              </div>
              <h1 className="text-[28px] leading-9 sm:text-[40px] sm:leading-[48px] lg:text-[48px] lg:leading-[58px] font-bold text-on-surface tracking-tight mb-3">
                {firstVisit ? "Welcome to JnUVerse," : "Welcome back,"}{" "}
                <span className="bg-gradient-to-r from-primary via-primary-container to-secondary bg-clip-text text-transparent">
                  {clubName}.
                </span>
              </h1>
              <p className="text-[16px] leading-7 text-text-muted max-w-xl mx-auto mb-7">
                {firstVisit
                  ? "Your club's home on JnUVerse. Start with the steps below."
                  : "Your members, events and requests, all in one place."}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3">
                <Link
                  to={publicPath}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-gradient-to-r from-primary-container to-primary-hover text-on-primary text-sm font-bold shadow-[0_8px_20px_-4px_rgba(43,52,185,0.35)] hover:shadow-[0_12px_28px_-4px_rgba(43,52,185,0.5)] hover:-translate-y-0.5 transition-all"
                >
                  <span>View public page</span>
                  <span className="material-symbols-outlined text-[18px]">north_east</span>
                </Link>
                <Link
                  to={publicPath}
                  state={EDIT_STATE}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-surface-white text-on-surface text-sm font-semibold shadow-sm hover:text-primary hover:shadow-md hover:-translate-y-0.5 transition-all"
                >
                  <span className="material-symbols-outlined text-[18px] text-primary-container">edit</span>
                  <span>Edit profile</span>
                </Link>
              </div>

              {todos.length > 0 && (
                <ul className="mt-7 flex flex-wrap items-center justify-center gap-2 max-w-full" aria-label="To do">
                  {todos.map((item) => {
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
                          <a href={item.href} className={cls}>
                            {inner}
                          </a>
                        ) : (
                          <Link to={item.to} className={cls}>
                            {inner}
                          </Link>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            <ClubRibbon items={ribbonItems} />
          </section>

          {loading && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 animate-pulse" aria-label="Loading dashboard">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="h-40 rounded-3xl bg-surface-lavender/60" />
              ))}
            </div>
          )}

          {!loading && error && (
            <div className={`${CARD} p-8 flex flex-col items-center text-center gap-3`}>
              <span className="material-symbols-outlined text-[36px] text-error">warning</span>
              <p className="text-[15px] text-text-muted">{error}</p>
              <button
                type="button"
                onClick={loadAll}
                className="px-6 py-2.5 rounded-full bg-primary-container text-on-primary text-sm font-medium shadow-sm hover:bg-primary-hover"
              >
                Try again
              </button>
            </div>
          )}

          {!loading && !error && dashboard && (
            <>
              {noticesReady && eventsReady && <GetStarted steps={setupSteps} />}

              {/* 2. Four stat cards */}
              <section aria-label="Club numbers" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                <StatCard
                  stat="members"
                  icon="groups"
                  iconClass="text-primary-container"
                  label="Members"
                  value={counts.members ?? 0}
                  caption="Approved members"
                  to="/operator/members"
                  cta="Manage members"
                />
                <StatCard
                  stat="followers"
                  icon="favorite"
                  iconClass="text-pink-700"
                  label="Followers"
                  value={counts.followers ?? 0}
                  caption="Students following your club"
                />
                <StatCard
                  stat="upcoming"
                  icon="event_upcoming"
                  iconClass="text-secondary"
                  label="Upcoming events"
                  value={counts.upcoming_events ?? 0}
                  caption={
                    dashboard.registrations_last_7_days > 0
                      ? `${plural(dashboard.registrations_last_7_days, "new registration")} this week`
                      : "No new registrations this week"
                  }
                  to="/operator/events"
                  cta="Manage events"
                />
                <StatCard
                  stat="rating"
                  icon="star"
                  iconClass="text-amber-700"
                  label="Club rating"
                  value={typeof ratings.average === "number" ? ratings.average.toFixed(1) : "—"}
                  caption={ratings.count ? `From ${plural(ratings.count, "rating")} on ended events` : "No ratings yet"}
                  to="/operator/analytics"
                  cta="See analytics"
                />
              </section>

              {/* 3. Membership requests */}
              <section id="requests" className={`${CARD} p-6 sm:p-8 flex flex-col gap-5 scroll-mt-24`} aria-labelledby="requests-heading">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <h2 id="requests-heading" className="text-[20px] leading-7 font-bold tracking-tight text-on-surface">
                      Membership requests
                    </h2>
                    {pendingCount > 0 && (
                      <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[11px] font-bold whitespace-nowrap">
                        {pendingCount} to review
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="relative flex-1 sm:flex-none">
                      <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[18px] text-text-muted pointer-events-none">
                        search
                      </span>
                      <input
                        type="search"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search name or department"
                        aria-label="Search membership requests"
                        className="w-full sm:w-60 text-[13px] bg-canvas-base rounded-full pl-9 pr-3 py-2 text-on-surface placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all"
                      />
                    </div>
                    <Link
                      to="/operator/members"
                      className="shrink-0 inline-flex items-center gap-1 min-h-6 py-1 text-xs font-bold text-primary hover:text-primary-hover"
                    >
                      View all
                      <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
                    </Link>
                  </div>
                </div>

                <p className="flex items-center gap-2 text-[12px] text-text-muted">
                  <span className="material-symbols-outlined text-[16px]">lock</span>
                  Students&apos; email addresses are not shown to club operators.
                </p>

                {filteredRequests.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-10 text-center rounded-2xl bg-canvas-base">
                    <HandIcon name="task_alt" className="w-10 h-10 text-emerald-600 mb-2" />
                    <p className="text-[14px] font-semibold text-on-surface">
                      {requests.length === 0 ? "No requests to review" : "No requests match your search"}
                    </p>
                    <p className="text-[12px] text-text-muted mt-0.5">
                      {requests.length === 0 ? "New requests will show up here." : "Try another name or department."}
                    </p>
                  </div>
                ) : (
                  <ul className="flex flex-col gap-3">
                    {filteredRequests.slice(0, 5).map((request) => (
                      <li
                        key={request.id}
                        className="p-4 rounded-2xl bg-canvas-base hover:bg-surface-lavender/50 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <Avatar avatar={request.avatar} name={request.name} className="w-11 h-11" textClass="text-sm" />
                          <div className="flex flex-col min-w-0">
                            <span className="text-[14px] font-bold text-on-surface truncate">{request.name}</span>
                            <span className="text-[12px] text-text-muted">
                              {request.department} · Batch {request.batch} · <span className="font-mono">{request.student_id}</span>
                            </span>
                            <span className="text-[12px] text-text-muted/80">{appliedAgo(request.requested_at)}</span>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => decide(request, "approve")}
                            disabled={Boolean(rowBusy[request.id])}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-primary-container hover:bg-primary-hover text-white text-xs font-bold shadow-sm transition-colors disabled:opacity-60"
                          >
                            <span className="material-symbols-outlined text-[16px]">check</span>
                            {rowBusy[request.id] === "approve" ? "Approving…" : "Approve"}
                          </button>
                          <button
                            type="button"
                            onClick={() => setRejectTarget(request)}
                            disabled={Boolean(rowBusy[request.id])}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-surface-white text-text-muted hover:text-rose-700 hover:bg-rose-50 text-xs font-bold shadow-xs transition-colors disabled:opacity-60"
                          >
                            <span className="material-symbols-outlined text-[16px]">close</span>
                            Reject
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
                {filteredRequests.length > 5 && (
                  <Link to="/operator/members" className="self-start text-xs font-bold text-primary hover:text-primary-hover">
                    View {filteredRequests.length - 5} more →
                  </Link>
                )}
              </section>

              {/* 4. Events: next (published, not ended) and recent (ended, with ratings) */}
              <section className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch" aria-label="Club events">
                {[
                  {
                    key: "next",
                    title: "Next events",
                    icon: "event_upcoming",
                    iconClass: "text-secondary",
                    items: dashboard.next_events || [],
                    empty: "No published upcoming events.",
                    link: (e) => `/events/${e.id}`,
                    meta: (e) => `${dayDate(e.starts_at)} · ${e.registered_count}${e.capacity ? ` of ${e.capacity}` : ""} registered`,
                  },
                  {
                    key: "recent",
                    title: "Recent events",
                    icon: "star",
                    iconClass: "text-amber-700",
                    items: dashboard.recent_events || [],
                    empty: "No ended events yet.",
                    link: (e) => `/operator/events/${e.id}/analytics`,
                    meta: (e) =>
                      `Ended ${shortDate(e.ends_at)} · ${
                        e.rating_count > 0 && typeof e.average_rating === "number"
                          ? `★ ${e.average_rating.toFixed(1)} from ${plural(e.rating_count, "rating")}`
                          : "No ratings yet"
                      }`,
                  },
                ].map((col) => (
                  <div key={col.key} className={`${CARD} p-6 flex flex-col gap-4`}>
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <span className={`w-11 h-11 rounded-xl flex items-center justify-center bg-surface-white border border-border-subtle shadow-[0_6px_16px_-8px_rgba(43,52,185,0.25)] ${col.iconClass}`}>
                          <HandIcon name={col.icon} className="w-7 h-7" />
                        </span>
                        <h2 className="text-[17px] font-bold text-on-surface">{col.title}</h2>
                      </div>
                      <Link
                        to="/operator/events"
                        className="inline-flex items-center gap-1 min-h-6 py-1 text-xs font-bold text-primary hover:text-primary-hover"
                      >
                        Manage
                        <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
                      </Link>
                    </div>
                    {col.items.length === 0 && <p className="text-[13px] text-text-muted py-2">{col.empty}</p>}
                    {col.items.length > 0 && (
                      <ul className="flex flex-col gap-2">
                        {col.items.map((e) => (
                          <li key={e.id}>
                            <Link
                              to={col.link(e)}
                              className="p-3 rounded-2xl bg-canvas-base hover:bg-surface-lavender/60 flex flex-col sm:flex-row sm:items-center justify-between gap-1 sm:gap-3 group transition-colors"
                            >
                              <span className="text-[14px] font-semibold text-on-surface group-hover:text-primary">{e.title}</span>
                              <span className="text-[12px] text-text-muted shrink-0">{col.meta(e)}</span>
                            </Link>
                          </li>
                        ))}
                      </ul>
                    )}
                    {/* fill a short list with a way to add more (walkthrough screen 19) */}
                    {col.key === "next" && col.items.length < 3 && (
                      <Link
                        to="/operator/events/new"
                        className="p-3 rounded-2xl border-2 border-dashed border-secondary-container/70 text-primary hover:bg-surface-lavender/50 hover:border-primary/40 flex items-center justify-center gap-2 text-[13px] font-bold transition-colors"
                      >
                        <span className="material-symbols-outlined text-[18px]">add_circle</span>
                        Create a new event
                      </Link>
                    )}
                  </div>
                ))}
              </section>

              {/* 5. Quick actions (colourful tiles) + public snapshot (mini club card with the cover photo) */}
              <section className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
                <div className={`${CARD} p-6 flex flex-col gap-4`}>
                  <h2 className="text-[17px] font-bold text-on-surface">Quick actions</h2>
                  <div className="grid grid-cols-2 gap-3 flex-1">
                    {quickActions.map((a) => (
                      <Link
                        key={a.title}
                        to={a.to}
                        state={a.state}
                        className={`group p-4 rounded-2xl bg-gradient-to-br ${a.tint} flex flex-col gap-3 hover:-translate-y-0.5 hover:shadow-[0_12px_28px_-8px_rgba(43,52,185,0.25)] transition-all`}
                      >
                        <span className={`w-12 h-12 rounded-xl flex items-center justify-center bg-surface-white border border-border-subtle shadow-[0_6px_16px_-8px_rgba(43,52,185,0.25)] ${a.iconClass} group-hover:scale-105 transition-transform`}>
                          <HandIcon name={a.icon} className="w-8 h-8" />
                        </span>
                        <span className="flex flex-col">
                          <span className="text-[14px] font-bold text-on-surface">{a.title}</span>
                          <span className="text-[12px] text-text-muted">{a.text}</span>
                        </span>
                      </Link>
                    ))}
                  </div>
                </div>

                <div className={`${CARD} overflow-hidden flex flex-col`}>
                  <div className="relative h-32 bg-gradient-to-r from-primary-container to-secondary">
                    {club?.cover && <img src={club.cover} alt="" className="absolute inset-0 w-full h-full object-cover" />}
                    <span className="absolute top-3 left-3 px-3 py-1 rounded-full bg-surface-white/90 text-[11px] font-bold text-primary">
                      How students see your club
                    </span>
                  </div>
                  <div className="px-6 pb-6 -mt-8 flex flex-col gap-3 flex-1">
                    <ClubLogo
                      src={club?.logo}
                      name={clubName}
                      className="w-16 h-16 rounded-2xl bg-primary text-white flex items-center justify-center ring-4 ring-white shadow-md relative"
                    >
                      <span className="material-symbols-outlined text-[28px]">groups</span>
                    </ClubLogo>
                    <h2 className="text-[19px] font-bold text-on-surface">{clubName}</h2>
                    <p className="text-[13px] leading-6 text-text-muted line-clamp-3">
                      {club?.description || "No description yet. Add one from Edit profile so students know what your club does."}
                    </p>
                    {club?.interests?.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {club.interests.map((i) => (
                          <span key={i.id} className="px-2.5 py-0.5 text-[11px] rounded-full bg-surface-lavender text-primary font-bold">
                            {i.name}
                          </span>
                        ))}
                      </div>
                    )}
                    <div className="mt-auto pt-3 border-t border-border-subtle flex items-center justify-between gap-3 text-[12px] text-text-muted">
                      <span>
                        {plural(counts.followers ?? 0, "follower")} · {plural(counts.members ?? 0, "member")}
                      </span>
                      <Link to={publicPath} className="inline-flex items-center gap-1 min-h-6 py-1 font-bold text-primary hover:text-primary-hover">
                        View public page
                        <span className="material-symbols-outlined text-[16px]">north_east</span>
                      </Link>
                    </div>
                  </div>
                </div>
              </section>
            </>
          )}
        </div>
      </main>

      {toast && (
        <Toast
          key={`${toast.title}${toast.text}`}
          type={toast.type}
          title={toast.title}
          message={toast.text}
          image={toast.image}
          onClose={() => setToast(null)}
        />
      )}

      <footer className="w-full bg-surface-container-low border-t border-border-subtle mt-16">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-text-muted">
            <p>© 2026 JnUVerse · A student project for Jagannath University</p>
            <p>
              Centralized Student &amp; Club Portal ·{" "}
              <a href="https://www.streamlinehq.com" target="_blank" rel="noopener noreferrer" className="inline-flex items-center min-h-6 hover:text-primary underline-offset-2 hover:underline">
                Icons by Streamline
              </a>
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
