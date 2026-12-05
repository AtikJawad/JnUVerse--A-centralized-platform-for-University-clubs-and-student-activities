import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import Navbar from "../components/Navbar";
import { eventsAPI, extractErrorMessage } from "../services/api";
import LoadingState from "../components/LoadingState";
import ConfirmDialog from "../components/ConfirmDialog";
import Toast from "../components/Toast";
import EventRatingBreakdown from "../components/EventRatingBreakdown";
import HandIcon from "../components/HandIcon";
import { WHITE_TILE } from "../utils/iconTile";

/**
 * OperatorEvents — the club's events (walkthrough screen 22, Anik's choices)
 *
 * Four dashboard-style cards, status tabs (wrap on a phone), search, and one row per event with its photo,
 * status, date ("Mon, Dec 7, 2026 · 4:00 – 7:00 PM", Dhaka time, no "BST"), place and seats. Each row shows
 * its main action (Publish a draft, Edit an upcoming event, Attendees once it has ended), View, and a More
 * menu for the rest (Edit, Attendees, Report, Ratings, Cancel event). Publish and Cancel ask in the modern
 * popup with the event photo; results show as toasts. Data: GET /api/events/?mine=true (all pages).
 */

const CARD = "bg-surface-white rounded-3xl shadow-[0_4px_24px_rgba(43,52,185,0.04)]";

const dhaka = (iso, options) =>
  iso ? new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Dhaka", ...options }).format(new Date(iso)) : "";
const dayLabel = (iso) => dhaka(iso, { weekday: "short", month: "short", day: "numeric", year: "numeric" });
const timeLabel = (iso) => dhaka(iso, { hour: "numeric", minute: "2-digit", hour12: true });

/** "Mon, Dec 7, 2026 · 4:00 – 7:00 PM" (Dhaka time) */
function scheduleLabel(startsAt, endsAt) {
  if (!startsAt) return "Date to be announced";
  const day = dayLabel(startsAt);
  if (!endsAt) return `${day} · ${timeLabel(startsAt)}`;
  if (dayLabel(endsAt) === day) {
    const start = timeLabel(startsAt);
    const end = timeLabel(endsAt);
    // drop the first AM / PM when both times share it: "4:00 – 7:00 PM"
    const sameHalf = start.slice(-2) === end.slice(-2);
    return `${day} · ${sameHalf ? start.slice(0, -3) : start} – ${end}`;
  }
  return `${day}, ${timeLabel(startsAt)} – ${dayLabel(endsAt)}, ${timeLabel(endsAt)}`;
}

function seatsLabel(event) {
  const n = event.registered_count || 0;
  if (event.capacity === null || event.capacity === undefined) return `${n} registered`;
  const left = event.remaining_capacity ?? Math.max(event.capacity - n, 0);
  return `${n} of ${event.capacity} registered · ${left === 0 ? "full" : `${left} ${left === 1 ? "seat" : "seats"} left`}`;
}

const isEnded = (e) =>
  e.status === "published" && (Boolean(e.is_completed) || (e.ends_at && new Date(e.ends_at) <= new Date()));

/** Status of an event in the operator's list */
function lifecycleOf(event) {
  if (event.status === "cancelled") return { key: "cancelled", label: "Cancelled", pill: "bg-rose-100 text-rose-700" };
  if (event.status === "draft") return { key: "draft", label: "Draft", pill: "bg-amber-100 text-amber-800" };
  if (isEnded(event)) return { key: "completed", label: "Ended", pill: "bg-slate-200 text-slate-700" };
  return { key: "published", label: "Published", pill: "bg-emerald-100 text-emerald-800" };
}

function StatCard({ icon, iconClass, label, value, caption }) {
  return (
    <div className={`${CARD} p-6 flex items-start justify-between gap-4`}>
      <div className="flex flex-col gap-1 min-w-0">
        <span className="text-[12px] uppercase tracking-wider font-bold text-text-muted">{label}</span>
        <span className="text-[32px] leading-10 font-extrabold tracking-tight text-on-surface">{value}</span>
        <span className="text-[13px] text-text-muted">{caption}</span>
      </div>
      <div className={`w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 ${WHITE_TILE} ${iconClass}`}>
        <HandIcon name={icon} className="w-9 h-9 text-[24px]" />
      </div>
    </div>
  );
}

/** "More" menu for the actions that are not the row's main one; closes on outside click and Escape. */
function MoreMenu({ items }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false);
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);
  if (items.length === 0) return null;
  const itemClass = (danger) =>
    `w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-left text-[13px] font-semibold transition-colors ${
      danger ? "text-rose-700 hover:bg-rose-50" : "text-on-surface hover:bg-surface-lavender hover:text-primary"
    }`;
  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="inline-flex items-center gap-1 h-9 px-3.5 rounded-full bg-surface-white border border-border-subtle text-[13px] font-semibold text-on-surface hover:bg-surface-lavender hover:text-primary transition-colors"
      >
        More
        <span className="material-symbols-outlined text-[18px]">{open ? "expand_less" : "expand_more"}</span>
      </button>
      {open && (
        <div role="menu" className="absolute right-0 top-11 z-30 w-56 p-1.5 rounded-2xl bg-surface-white border border-border-subtle shadow-[0_16px_36px_-8px_rgba(43,52,185,0.25)] jv-pop-in">
          {items.map((item) =>
            item.to ? (
              <Link key={item.label} role="menuitem" to={item.to} className={itemClass(item.danger)} onClick={() => setOpen(false)}>
                <span className="material-symbols-outlined text-[18px]">{item.icon}</span>
                {item.label}
              </Link>
            ) : (
              <button
                key={item.label}
                type="button"
                role="menuitem"
                className={itemClass(item.danger)}
                onClick={() => {
                  setOpen(false);
                  item.onClick();
                }}
              >
                <span className="material-symbols-outlined text-[18px]">{item.icon}</span>
                {item.label}
              </button>
            )
          )}
        </div>
      )}
    </div>
  );
}

export default function OperatorEvents() {
  const { user } = useAuth();

  const [allEvents, setAllEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [toast, setToast] = useState(null); // {type, title, text, image}
  const location = useLocation();
  const navigate = useNavigate();

  // A toast handed over by the event form after saving (walkthrough screen 23), shown once
  useEffect(() => {
    if (location.state?.toast) {
      setToast(location.state.toast);
      navigate(location.pathname, { replace: true, state: null });
    }
  }, [location.state, location.pathname, navigate]);

  const [activeTab, setActiveTab] = useState("all"); // "all" | "draft" | "published" | "cancelled" | "completed"
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;

  const [eventToPublish, setEventToPublish] = useState(null);
  const [eventToCancel, setEventToCancel] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [modalError, setModalError] = useState("");
  const [expandedRatingEventId, setExpandedRatingEventId] = useState(null);

  const fetchOperatorEvents = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      let accumulated = [];
      let pageNum = 1;
      let hasMore = true;
      while (hasMore) {
        const res = await eventsAPI.getAll({ mine: "true", page: pageNum, page_size: 50 });
        const data = res.data;
        const results = Array.isArray(data) ? data : data.results || [];
        accumulated = accumulated.concat(results);
        const totalCount = data.count ?? accumulated.length;
        if (!data.next || accumulated.length >= totalCount || results.length === 0) hasMore = false;
        else pageNum += 1;
      }
      const seen = new Set();
      setAllEvents(accumulated.filter((e) => e && e.id && !seen.has(e.id) && seen.add(e.id)));
    } catch (err) {
      setError(
        err.response?.status === 403
          ? "Only club operators can manage events."
          : extractErrorMessage(err, "Failed to load your events.")
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOperatorEvents();
  }, [fetchOperatorEvents]);

  const handlePublishConfirm = async () => {
    if (!eventToPublish) return;
    setActionLoading(true);
    setModalError("");
    try {
      await eventsAPI.publish(eventToPublish.id);
      setToast({
        type: "success",
        title: "Event published",
        text: `"${eventToPublish.title}" is live. Followers and members have been told, and students can register.`,
        image: eventToPublish.banner,
      });
      setEventToPublish(null);
      await fetchOperatorEvents();
    } catch (err) {
      if (err.response?.status === 400 && err.response.data?.starts_at) {
        const s = err.response.data.starts_at;
        setModalError(Array.isArray(s) ? s.join(" ") : String(s));
      } else if (err.response?.status === 409) {
        setModalError(err.response.data?.detail || "Only draft events can be published.");
      } else {
        setModalError(extractErrorMessage(err, "Failed to publish this event."));
      }
    } finally {
      setActionLoading(false);
    }
  };

  const handleCancelConfirm = async () => {
    if (!eventToCancel) return;
    setActionLoading(true);
    setModalError("");
    try {
      await eventsAPI.cancel(eventToCancel.id);
      setToast({
        type: "info",
        title: "Event cancelled",
        text: `"${eventToCancel.title}" is cancelled. Registered students have been told.`,
        image: eventToCancel.banner,
      });
      setEventToCancel(null);
      await fetchOperatorEvents();
    } catch (err) {
      setModalError(
        err.response?.status === 409
          ? err.response.data?.detail || "Only published events that have not ended can be cancelled."
          : extractErrorMessage(err, "Failed to cancel this event.")
      );
    } finally {
      setActionLoading(false);
    }
  };

  const metrics = useMemo(() => {
    const m = { total: allEvents.length, published: 0, draft: 0, cancelled: 0, completed: 0, registrations: 0 };
    allEvents.forEach((e) => {
      m.registrations += e.registered_count || 0;
      if (e.status === "cancelled") m.cancelled += 1;
      else if (e.status === "draft") m.draft += 1;
      else if (isEnded(e)) m.completed += 1;
      else if (e.status === "published") m.published += 1;
    });
    return m;
  }, [allEvents]);

  const filteredEvents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allEvents.filter((event) => {
      const key = lifecycleOf(event).key;
      if (activeTab !== "all" && key !== activeTab) return false;
      if (q && ![event.title, event.venue, event.description].some((v) => (v || "").toLowerCase().includes(q))) return false;
      return true;
    });
  }, [allEvents, activeTab, searchQuery]);

  const totalPages = Math.ceil(filteredEvents.length / pageSize) || 1;
  const paginatedEvents = useMemo(
    () => filteredEvents.slice((currentPage - 1) * pageSize, currentPage * pageSize),
    [filteredEvents, currentPage]
  );

  const handleTabChange = (tabKey) => {
    setActiveTab(tabKey);
    setCurrentPage(1);
    setExpandedRatingEventId(null);
  };

  const clubName = user?.club?.name || user?.name || "your club";
  const TABS = [
    { key: "all", label: "All", count: metrics.total },
    { key: "published", label: "Published", count: metrics.published },
    { key: "draft", label: "Drafts", count: metrics.draft },
    { key: "completed", label: "Ended", count: metrics.completed },
    { key: "cancelled", label: "Cancelled", count: metrics.cancelled },
  ];

  const mainBtn =
    "inline-flex items-center gap-1.5 h-9 px-4 rounded-full bg-primary-container hover:bg-primary-hover text-white text-[13px] font-bold shadow-sm transition-colors";
  const softBtn =
    "inline-flex items-center gap-1.5 h-9 px-4 rounded-full bg-surface-white border border-border-subtle text-[13px] font-semibold text-on-surface hover:bg-surface-lavender hover:text-primary transition-colors";

  return (
    <div className="min-h-screen bg-canvas-base flex flex-col text-on-surface antialiased">
      <Navbar />

      {eventToPublish && (
        <ConfirmDialog
          icon="rocket_launch"
          image={eventToPublish.banner}
          title={`Publish "${eventToPublish.title}"?`}
          body="Students will see it straight away and can register. The club's followers and members get a notification."
          confirmLabel="Publish event"
          danger={false}
          busy={actionLoading}
          onConfirm={handlePublishConfirm}
          onCancel={() => !actionLoading && setEventToPublish(null)}
        >
          <div className="mt-1 p-3 rounded-2xl bg-canvas-base text-left text-[13px] flex flex-col gap-1">
            <span className="font-semibold text-on-surface">{scheduleLabel(eventToPublish.starts_at, eventToPublish.ends_at)}</span>
            <span className="text-text-muted">{eventToPublish.venue}</span>
          </div>
          {eventToPublish.starts_at && new Date(eventToPublish.starts_at) <= new Date() && (
            <p className="mt-2 p-3 rounded-xl bg-amber-50 text-amber-900 text-[13px] text-left">
              The start time has already passed. Edit the event and choose a new time before publishing.
            </p>
          )}
          {modalError && <p className="mt-2 p-3 rounded-xl bg-rose-50 text-rose-800 text-[13px] text-left">{modalError}</p>}
        </ConfirmDialog>
      )}

      {eventToCancel && (
        <ConfirmDialog
          icon="cancel"
          image={eventToCancel.banner}
          title={`Cancel "${eventToCancel.title}"?`}
          body="This can't be undone: the event can't be published or edited again. Students see it marked as cancelled and no one new can register."
          confirmLabel="Cancel event"
          cancelLabel="Keep event"
          busy={actionLoading}
          onConfirm={handleCancelConfirm}
          onCancel={() => !actionLoading && setEventToCancel(null)}
        >
          <p className="mt-1 p-3 rounded-2xl bg-canvas-base text-[13px] text-left text-on-surface">
            {eventToCancel.registered_count || 0} registered{" "}
            {(eventToCancel.registered_count || 0) === 1 ? "student gets" : "students get"} a notification; their
            registrations stay on your attendee list.
          </p>
          {modalError && <p className="mt-2 p-3 rounded-xl bg-rose-50 text-rose-800 text-[13px] text-left">{modalError}</p>}
        </ConfirmDialog>
      )}

      <main className="flex-1 w-full pt-20">
        <div className="max-w-[1360px] w-full mx-auto px-5 md:px-10 lg:px-16 py-6 flex flex-col gap-8">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="w-2.5 h-2.5 rounded-full bg-primary-container" />
                <span className="text-[12px] uppercase tracking-wider text-primary font-bold">Club events</span>
              </div>
              <h1 className="text-[32px] leading-10 sm:text-[40px] sm:leading-[48px] font-bold tracking-tight text-on-surface">
                Manage your events.
              </h1>
              <p className="text-[15px] leading-6 text-text-muted mt-1">
                Create events, publish drafts and follow registrations for {clubName}.
              </p>
            </div>
            <Link to="/operator/events/new" className="self-start sm:self-auto inline-flex items-center gap-2 h-11 px-6 rounded-full bg-gradient-to-r from-primary-container to-primary-hover text-white text-[14px] font-bold shadow-[0_8px_20px_-4px_rgba(43,52,185,0.35)] hover:shadow-[0_12px_28px_-4px_rgba(43,52,185,0.5)] hover:-translate-y-0.5 transition-all">
              <span className="material-symbols-outlined text-[20px]">add</span>
              New event
            </Link>
          </div>

          {/* Cards */}
          <section aria-label="Events at a glance" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-6">
            <StatCard icon="event" iconClass="text-primary-container" label="Events" value={metrics.total} caption="All your events" />
            <StatCard icon="rocket_launch" iconClass="text-emerald-700" label="Published" value={metrics.published} caption="Upcoming and open to register" />
            <StatCard icon="edit_note" iconClass="text-amber-700" label="Drafts" value={metrics.draft} caption="Not published yet" />
            <StatCard icon="how_to_reg" iconClass="text-secondary" label="Registrations" value={metrics.registrations} caption="Across all your events" />
          </section>

          <section className={`${CARD} p-5 sm:p-7 flex flex-col gap-5`} aria-label="Your events">
            {/* Tabs + search */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div role="tablist" aria-label="Event status" className="flex flex-wrap items-center gap-2">
                {TABS.map((tab) => {
                  const on = activeTab === tab.key;
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      role="tab"
                      aria-selected={on}
                      onClick={() => handleTabChange(tab.key)}
                      className={`h-10 px-4 rounded-full text-[13px] font-bold transition-all flex items-center gap-1.5 ${
                        on ? "bg-primary text-white shadow-xs hover:bg-primary-hover" : "bg-surface-white text-on-surface border border-border-subtle hover:bg-surface-lavender hover:text-primary"
                      }`}
                    >
                      {tab.label}
                      <span className={`px-1.5 rounded-full text-[11px] ${on ? "bg-white/20" : "bg-surface-lavender text-primary"}`}>{tab.count}</span>
                    </button>
                  );
                })}
              </div>
              <div className="relative lg:w-72">
                <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted text-[20px] pointer-events-none">search</span>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setCurrentPage(1);
                  }}
                  placeholder="Search title or place"
                  aria-label="Search events"
                  className="w-full h-10 pl-10 pr-9 rounded-full bg-canvas-base text-[14px] text-on-surface placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery("");
                      setCurrentPage(1);
                    }}
                    className="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full flex items-center justify-center text-text-muted hover:text-on-surface hover:bg-surface-lavender"
                    aria-label="Clear search"
                  >
                    <span className="material-symbols-outlined text-[18px]">close</span>
                  </button>
                )}
              </div>
            </div>

            {error && (
              <div className="p-5 rounded-2xl bg-rose-50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <p className="text-[14px] text-rose-800">{error}</p>
                <button type="button" onClick={fetchOperatorEvents} className="self-start px-4 py-2 rounded-full bg-surface-white text-[13px] font-bold text-primary hover:bg-surface-lavender">
                  Try again
                </button>
              </div>
            )}

            {loading ? (
              <div className="py-16 flex justify-center">
                <LoadingState message="Loading your events..." />
              </div>
            ) : filteredEvents.length === 0 && !error ? (
              <div className="py-12 text-center rounded-2xl bg-canvas-base flex flex-col items-center">
                <div className={`w-16 h-16 rounded-2xl text-primary flex items-center justify-center mb-4 ${WHITE_TILE}`}>
                  <HandIcon name="event_busy" className="w-[42px] h-[42px] text-[32px]" />
                </div>
                <p className="text-[16px] font-bold text-on-surface">
                  {searchQuery ? "No event matches your search" : activeTab !== "all" ? "Nothing here yet" : "You haven't created an event yet"}
                </p>
                <p className="text-[13px] text-text-muted mt-1 max-w-sm">
                  {searchQuery ? "Try other words." : activeTab !== "all" ? "Events with this status will show up here." : "Create your first event and publish it when it's ready."}
                </p>
                <div className="mt-5 flex flex-wrap justify-center gap-2">
                  {(searchQuery || activeTab !== "all") && (
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery("");
                        handleTabChange("all");
                      }}
                      className={softBtn}
                    >
                      Show all events
                    </button>
                  )}
                  <Link to="/operator/events/new" className={mainBtn}>
                    <span className="material-symbols-outlined text-[18px]">add</span>
                    New event
                  </Link>
                </div>
              </div>
            ) : (
              <ul className="flex flex-col gap-3">
                {paginatedEvents.map((event) => {
                  const life = lifecycleOf(event);
                  const isDraft = life.key === "draft";
                  const isUpcoming = life.key === "published";
                  const canCancel = isUpcoming;
                  const canEdit = isDraft || isUpcoming;
                  const startPassed = isDraft && event.starts_at && new Date(event.starts_at) <= new Date();
                  const editLink = `/operator/events/${event.id}/edit`;
                  const attendeesLink = `/operator/events/${event.id}/attendees`;
                  const toggleRatings = () => setExpandedRatingEventId((prev) => (prev === event.id ? null : event.id));

                  // main action by status; everything else goes in "More"
                  const main = isDraft
                    ? { label: "Publish", icon: "rocket_launch", onClick: () => { setModalError(""); setEventToPublish(event); } }
                    : isUpcoming
                    ? { label: "Edit", icon: "edit", to: editLink }
                    : { label: "Attendees", icon: "group", to: attendeesLink };
                  const more = [
                    canEdit && main.label !== "Edit" && { label: "Edit event", icon: "edit", to: editLink },
                    !isDraft && main.label !== "Attendees" && { label: `Attendees (${event.registered_count || 0})`, icon: "group", to: attendeesLink },
                    !isDraft && { label: "Report", icon: "insights", to: `/operator/events/${event.id}/analytics` },
                    event.status === "published" && {
                      label: expandedRatingEventId === event.id ? "Hide ratings" : `Ratings${event.rating_count ? ` (${event.rating_count})` : ""}`,
                      icon: "star",
                      onClick: toggleRatings,
                    },
                    canCancel && { label: "Cancel event", icon: "cancel", danger: true, onClick: () => { setModalError(""); setEventToCancel(event); } },
                  ].filter(Boolean);

                  return (
                    <li key={event.id} className="rounded-2xl bg-canvas-base hover:bg-surface-lavender/50 transition-colors">
                      <div className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center gap-4">
                        <div className="hidden sm:block w-32 aspect-video rounded-xl overflow-hidden bg-surface-lavender shrink-0">
                          {event.banner ? (
                            <img src={event.banner} alt="" className="w-full h-full object-cover" loading="lazy" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-primary/60">
                              <HandIcon name="event" className="w-9 h-9 text-[24px]" />
                            </div>
                          )}
                        </div>
                        <div className="flex-1 min-w-0 flex flex-col gap-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className={`px-2.5 py-0.5 rounded-full text-[12px] font-bold ${life.pill}`}>{life.label}</span>
                            <span className="text-[13px] text-text-muted">{scheduleLabel(event.starts_at, event.ends_at)}</span>
                          </div>
                          <Link to={`/events/${event.id}`} className="text-[17px] leading-6 font-bold text-on-surface hover:text-primary transition-colors">
                            {event.title}
                          </Link>
                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-text-muted">
                            <span className="inline-flex items-center gap-1.5">
                              <span className="material-symbols-outlined text-[17px] text-primary">location_on</span>
                              {event.venue || "Place to be announced"}
                            </span>
                            <span className="inline-flex items-center gap-1.5">
                              <span className="material-symbols-outlined text-[17px] text-primary">groups</span>
                              {seatsLabel(event)}
                            </span>
                          </div>
                          {startPassed && (
                            <span className="self-start mt-1 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-50 text-amber-900 text-[12px] font-semibold">
                              <span className="material-symbols-outlined text-[16px]">warning</span>
                              The start time has passed: edit it before publishing.
                            </span>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          {main.to ? (
                            <Link to={main.to} className={isUpcoming || isDraft ? mainBtn : softBtn}>
                              <span className="material-symbols-outlined text-[18px]">{main.icon}</span>
                              {main.label}
                            </Link>
                          ) : (
                            <button type="button" onClick={main.onClick} className={mainBtn}>
                              <span className="material-symbols-outlined text-[18px]">{main.icon}</span>
                              {main.label}
                            </button>
                          )}
                          <Link to={`/events/${event.id}`} className={softBtn}>
                            <span className="material-symbols-outlined text-[18px]">visibility</span>
                            View
                          </Link>
                          <MoreMenu items={more} />
                        </div>
                      </div>
                      {expandedRatingEventId === event.id && (
                        <div className="px-4 sm:px-5 pb-5">
                          <EventRatingBreakdown eventId={event.id} eventTitle={event.title} onClose={() => setExpandedRatingEventId(null)} />
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}

            {totalPages > 1 && !loading && (
              <div className="flex flex-wrap items-center justify-between gap-3 text-[13px] text-text-muted">
                <span>
                  {(currentPage - 1) * pageSize + 1}–{Math.min(currentPage * pageSize, filteredEvents.length)} of {filteredEvents.length} events
                </span>
                <div className="flex items-center gap-2">
                  <button type="button" disabled={currentPage === 1} onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))} className={`${softBtn} disabled:opacity-40`}>
                    Previous
                  </button>
                  <span className="font-semibold text-on-surface px-1">
                    Page {currentPage} of {totalPages}
                  </span>
                  <button type="button" disabled={currentPage === totalPages} onClick={() => setCurrentPage((p) => Math.min(p + 1, totalPages))} className={`${softBtn} disabled:opacity-40`}>
                    Next
                  </button>
                </div>
              </div>
            )}
          </section>
        </div>
      </main>

      {toast && (
        <Toast key={`${toast.title}${toast.text}`} type={toast.type} title={toast.title} message={toast.text} image={toast.image} onClose={() => setToast(null)} />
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
