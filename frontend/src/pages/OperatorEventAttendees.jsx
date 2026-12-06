import { useState, useEffect, useCallback, useMemo } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { eventsAPI, extractErrorMessage, fetchAllPages } from "../services/api";
import Navbar from "../components/Navbar";
import LoadingState from "../components/LoadingState";
import EventRatingBreakdown from "../components/EventRatingBreakdown";
import HandIcon from "../components/HandIcon";
import Avatar from "../components/Avatar";
import Toast from "../components/Toast";
import ConfirmDialog from "../components/ConfirmDialog";
import { WHITE_TILE } from "../utils/iconTile";

/**
 * OperatorEventAttendees — who registered and who came (walkthrough screen 24, Anik's choices)
 *
 * No Stitch screen. Event card, three dashboard-style cards (Registered, Attended, Seats left), search,
 * All / Attended / Absent chips, Download CSV (no emails) and the list with each student's picture.
 * Attendance can be ticked once a published event has started; unsaved ticks show a bar at the bottom
 * with Save, the browser warns before leaving, and app links ask first ("Leave without saving?"). Results show as toasts.
 * Data: GET /api/events/:id/, GET /api/events/:id/registrations/ (all pages), PUT /api/events/:id/attendance/
 * (replaces the whole attended set, so the page always sends every ticked registration).
 */

const CARD =
  "bg-surface-white rounded-3xl shadow-[0_4px_24px_rgba(43,52,185,0.04)]";
const PAGE_SIZE = 20;

const dhaka = (iso, options) =>
  iso
    ? new Intl.DateTimeFormat("en-US", {
        timeZone: "Asia/Dhaka",
        ...options,
      }).format(new Date(iso))
    : "";
const dayLabel = (iso) =>
  dhaka(iso, {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
const timeLabel = (iso) =>
  dhaka(iso, { hour: "numeric", minute: "2-digit", hour12: true });
const shortDate = (iso) =>
  dhaka(iso, { month: "short", day: "numeric", year: "numeric" });

/** "Mon, Dec 7, 2026 · 4:00 – 7:00 PM" (Dhaka time) */
function scheduleLabel(startsAt, endsAt) {
  if (!startsAt) return "Date to be announced";
  const day = dayLabel(startsAt);
  if (!endsAt) return `${day} · ${timeLabel(startsAt)}`;
  if (dayLabel(endsAt) === day) {
    const start = timeLabel(startsAt);
    const end = timeLabel(endsAt);
    const sameHalf = start.slice(-2) === end.slice(-2);
    return `${day} · ${sameHalf ? start.slice(0, -3) : start} – ${end}`;
  }
  return `${day}, ${timeLabel(startsAt)} – ${dayLabel(endsAt)}, ${timeLabel(endsAt)}`;
}

const isEnded = (e) =>
  e.status === "published" &&
  (Boolean(e.is_completed) || (e.ends_at && new Date(e.ends_at) <= new Date()));

function lifecycleOf(event) {
  if (event.status === "cancelled")
    return { label: "Cancelled", pill: "bg-rose-100 text-rose-700" };
  if (event.status === "draft")
    return { label: "Draft", pill: "bg-amber-100 text-amber-800" };
  if (isEnded(event))
    return { label: "Ended", pill: "bg-slate-200 text-slate-700" };
  return { label: "Published", pill: "bg-emerald-100 text-emerald-800" };
}

const plural = (n, word, many = `${word}s`) => `${n} ${n === 1 ? word : many}`;

/** CSV cell: quoted, and protected against spreadsheet formulas (a value starting with = + - @). */
const csvCell = (value) => {
  let v = value == null ? "" : String(value);
  if (/^[=+\-@]/.test(v)) v = `'${v}`;
  return `"${v.replace(/"/g, '""')}"`;
};

const FILTERS = [
  { id: "all", label: "All" },
  { id: "attended", label: "Attended" },
  { id: "absent", label: "Absent" },
];

const PILL =
  "inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full bg-surface-white border border-border-subtle text-[13px] font-semibold text-on-surface hover:text-primary hover:bg-surface-lavender transition-colors whitespace-nowrap";

function StatCard({ icon, iconClass, label, value, caption }) {
  return (
    <div className={`${CARD} p-6 flex items-start justify-between gap-4`}>
      <div className="flex flex-col gap-1 min-w-0">
        <span className="text-[12px] uppercase tracking-wider font-bold text-text-muted">
          {label}
        </span>
        <span className="text-[32px] leading-10 font-extrabold tracking-tight text-on-surface">
          {value}
        </span>
        <span className="text-[13px] text-text-muted">{caption}</span>
      </div>
      <div
        className={`w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 ${WHITE_TILE} ${iconClass}`}
      >
        <HandIcon name={icon} className="w-9 h-9 text-[24px]" />
      </div>
    </div>
  );
}

/** Tick box with its word; a plain word when attendance can't be changed. */
function AttendanceControl({ checked, editable, name, onToggle }) {
  if (!editable) {
    return checked ? (
      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 text-[13px] font-semibold">
        <span className="material-symbols-outlined text-[16px]">check</span>
        Attended
      </span>
    ) : (
      <span className="text-[13px] text-text-muted">Absent</span>
    );
  }
  return (
    <label className="inline-flex items-center gap-2 min-h-9 px-2 -mx-2 rounded-xl cursor-pointer select-none hover:bg-surface-lavender transition-colors">
      <span
        className={`text-[13px] font-semibold ${checked ? "text-primary" : "text-text-muted"}`}
      >
        {checked ? "Attended" : "Absent"}
      </span>
      <input
        type="checkbox"
        checked={checked}
        onChange={onToggle}
        aria-label={`${name || "Student"} attended`}
        className="w-5 h-5 rounded border-border-subtle accent-primary cursor-pointer"
      />
    </label>
  );
}

export default function OperatorEventAttendees() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [event, setEvent] = useState(null);
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null); // { title, text, retry }
  const [showRatings, setShowRatings] = useState(false);

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [page, setPage] = useState(1);

  // PUT /attendance/ replaces the whole attended set, so saved and draft cover every registration
  const [savedAttended, setSavedAttended] = useState(() => new Set());
  const [draftAttended, setDraftAttended] = useState(() => new Set());
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState(null); // { type, title, message }
  const [leaveTo, setLeaveTo] = useState(null); // in-page link waiting for "Leave without saving?"
  const closeToast = useCallback(() => setToast(null), []);

  const applyRows = (list) => {
    const attended = new Set(list.filter((r) => r.attended).map((r) => r.id));
    setRows(list);
    setSavedAttended(attended);
    setDraftAttended(new Set(attended));
  };

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [eventRes, list] = await Promise.all([
        eventsAPI.getById(id),
        fetchAllPages(`/api/events/${id}/registrations/`),
      ]);
      setEvent(eventRes.data);
      applyRows(list);
    } catch (err) {
      const code = err.response?.status;
      if (code === 403) {
        setError({
          title: "You can't open this page",
          text: "Only the club that runs this event can see who registered.",
          retry: false,
        });
      } else if (code === 404) {
        setError({
          title: "Event not found",
          text: "This event doesn't exist, or it isn't one of your club's events.",
          retry: false,
        });
      } else {
        setError({
          title: "Couldn't load the attendees",
          text: extractErrorMessage(
            err,
            "Please check your connection and try again.",
          ),
          retry: true,
        });
      }
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  // Attendance: only a published event that has started can be marked (the backend answers 409 otherwise)
  const started =
    Boolean(event?.starts_at) && new Date(event.starts_at) <= new Date();
  const showAttendance =
    Boolean(event) &&
    event.status !== "draft" &&
    (started || savedAttended.size > 0);
  const canMark = Boolean(event) && event.status === "published" && started;
  const lockNote = !event
    ? ""
    : event.status === "draft"
      ? "Publish the event first. Attendance can be marked once it starts."
      : event.status === "cancelled"
        ? "This event was cancelled, so attendance can't be marked."
        : !started
          ? `You can mark attendance from ${dayLabel(event.starts_at)} · ${timeLabel(event.starts_at)}.`
          : "";

  const dirty = useMemo(() => {
    if (savedAttended.size !== draftAttended.size) return true;
    for (const rid of draftAttended) if (!savedAttended.has(rid)) return true;
    return false;
  }, [savedAttended, draftAttended]);

  // Browser warning when closing or reloading with unsaved ticks
  useEffect(() => {
    if (!dirty) return undefined;
    const warn = (e) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  // Any in-app link (back link, Report, sidebar, top bar) asks first while ticks are unsaved.
  // Capture phase on window runs before React Router's own click handler.
  useEffect(() => {
    if (!dirty) return undefined;
    const onClick = (e) => {
      const a = e.target.closest?.("a[href]");
      if (!a || a.target === "_blank" || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const url = new URL(a.href, window.location.href);
      if (url.origin !== window.location.origin || url.pathname === window.location.pathname) return;
      e.preventDefault();
      e.stopPropagation();
      setLeaveTo(`${url.pathname}${url.search}`);
    };
    window.addEventListener("click", onClick, true);
    return () => window.removeEventListener("click", onClick, true);
  }, [dirty]);

  const toggle = (rid) =>
    setDraftAttended((prev) => {
      const next = new Set(prev);
      if (next.has(rid)) next.delete(rid);
      else next.add(rid);
      return next;
    });

  const saveAttendance = async () => {
    setSaving(true);
    try {
      const ids = Array.from(draftAttended);
      const res = await eventsAPI.setAttendance(id, ids);
      const attended = res.data?.attended ?? ids.length;
      const registered = res.data?.registered ?? rows.length;
      setSavedAttended(new Set(ids));
      setRows((prev) =>
        prev.map((r) => ({ ...r, attended: draftAttended.has(r.id) })),
      );
      setToast({
        type: "success",
        title: "Attendance saved",
        message: `${attended} of ${plural(registered, "registered student")} attended.`,
      });
    } catch (err) {
      const data = err.response?.data;
      const text =
        (data &&
          (data.detail ||
            (data.registration_ids &&
              [].concat(data.registration_ids).join(" ")))) ||
        extractErrorMessage(err, "Please try again.");
      if (err.response?.status === 400) {
        // someone registered or cancelled meanwhile: reload the list, keep the ticks that still apply
        try {
          const list = await fetchAllPages(`/api/events/${id}/registrations/`);
          const ticked = new Set(draftAttended);
          applyRows(list);
          setDraftAttended(
            new Set(list.filter((r) => ticked.has(r.id)).map((r) => r.id)),
          );
        } catch {
          /* the toast below explains; the next save tries again */
        }
        setToast({
          type: "error",
          title: "The list changed",
          message:
            "Someone registered or cancelled. Check the ticks and save again.",
        });
      } else {
        setToast({
          type: "error",
          title: "Attendance not saved",
          message: text,
        });
      }
    } finally {
      setSaving(false);
    }
  };

  const counts = useMemo(
    () => ({
      all: rows.length,
      attended: rows.filter((r) => draftAttended.has(r.id)).length,
      absent: rows.filter((r) => !draftAttended.has(r.id)).length,
    }),
    [rows, draftAttended],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((r) => {
      if (showAttendance && filter === "attended" && !draftAttended.has(r.id))
        return false;
      if (showAttendance && filter === "absent" && draftAttended.has(r.id))
        return false;
      if (!q) return true;
      return (
        (r.name || "").toLowerCase().includes(q) ||
        (r.student_id || "").toLowerCase().includes(q)
      );
    });
  }, [rows, search, filter, showAttendance, draftAttended]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const shown = filtered.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  );
  useEffect(() => setPage(1), [search, filter]);

  const downloadCsv = () => {
    const header = [
      "Name",
      "Student ID",
      "Department",
      "Batch",
      "Registered on",
      ...(showAttendance ? ["Attended"] : []),
    ];
    const lines = filtered.map((r) => [
      r.name,
      r.student_id,
      r.department,
      r.batch,
      shortDate(r.registered_at),
      ...(showAttendance ? [savedAttended.has(r.id) ? "Yes" : "No"] : []),
    ]);
    const csv = [header, ...lines]
      .map((l) => l.map(csvCell).join(","))
      .join("\r\n");
    const blob = new Blob([String.fromCharCode(0xfeff) + csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const slug = (event?.title || "event")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    a.href = url;
    a.download = `${slug}-attendees-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const chipClass = (on) =>
    `inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full text-[13px] font-semibold transition-colors ${
      on
        ? "bg-primary text-white hover:bg-primary-hover"
        : "bg-surface-white border border-border-subtle text-on-surface-variant hover:text-primary hover:bg-surface-lavender"
    }`;

  // ---- cards ----
  const registered = rows.length;
  const capacity = event?.capacity;
  const seatsLeft =
    capacity == null
      ? null
      : (event?.remaining_capacity ?? Math.max(capacity - registered, 0));
  const attendedSaved = savedAttended.size;
  const attendedCard = showAttendance
    ? {
        value: registered ? `${attendedSaved} of ${registered}` : "0",
        caption: registered
          ? `${Math.round((attendedSaved / registered) * 100)}% came`
          : "No one registered",
      }
    : {
        value: "–",
        caption:
          event?.status === "published" && !started
            ? `From ${dayLabel(event.starts_at).replace(/, \d{4}$/, "")}`
            : "Not marked",
      };

  const emptyText = !event
    ? ""
    : event.status === "draft"
      ? "Publish the event so students can register."
      : event.status === "cancelled"
        ? "This event was cancelled, so no one can register."
        : "No one has registered yet. Students who register will show up here.";

  const status = event ? lifecycleOf(event) : null;

  return (
    <div className="min-h-screen bg-surface-lavender/30 text-on-surface flex flex-col font-sans">
      <Navbar />

      <main
        className={`flex-1 w-full max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 pt-24 ${dirty ? "pb-36" : "pb-16"}`}
      >
        {/* Top row: back link and the event's other pages */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <Link
            to="/operator/events"
            className="inline-flex items-center gap-2 min-h-9 text-[14px] font-semibold text-primary hover:text-primary-hover transition-colors group whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-[20px] transition-transform group-hover:-translate-x-0.5">
              arrow_back
            </span>
            Manage events
          </Link>
          {event && (
            <div className="flex flex-wrap items-center gap-2">
              {event.status === "published" && (
                <button
                  type="button"
                  onClick={() => setShowRatings((v) => !v)}
                  aria-expanded={showRatings}
                  className={
                    showRatings
                      ? "inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full bg-primary text-white text-[13px] font-semibold hover:bg-primary-hover transition-colors whitespace-nowrap"
                      : PILL
                  }
                >
                  <span
                    className={`material-symbols-outlined text-[18px] ${showRatings ? "" : "text-amber-500"}`}
                  >
                    star
                  </span>
                  {showRatings ? "Hide ratings" : "Ratings"}
                </button>
              )}
              {event.status !== "draft" && (
                <Link
                  to={`/operator/events/${event.id}/analytics`}
                  className={PILL}
                >
                  <span className="material-symbols-outlined text-[18px] text-primary">
                    insights
                  </span>
                  Report
                </Link>
              )}
              {/* same tab: a sign-in without "Remember me" lives in this tab only (sessionStorage) */}
              <Link to={`/events/${event.id}`} className={PILL}>
                <span className="material-symbols-outlined text-[18px] text-primary">
                  visibility
                </span>
                View event
              </Link>
            </div>
          )}
        </div>

        {loading ? (
          <div className={`${CARD} p-10`}>
            <LoadingState message="Loading attendees…" />
          </div>
        ) : error ? (
          <div
            className={`${CARD} max-w-xl mx-auto p-8 sm:p-10 text-center flex flex-col items-center gap-3`}
          >
            <div
              className={`w-16 h-16 rounded-2xl flex items-center justify-center ${WHITE_TILE} text-rose-500`}
            >
              <HandIcon
                name={error.retry ? "cloud_off" : "lock"}
                className="w-10 h-10 text-[28px]"
              />
            </div>
            <h1 className="text-xl font-bold text-on-surface">{error.title}</h1>
            <p className="text-[15px] text-text-muted">{error.text}</p>
            <div className="flex flex-wrap justify-center gap-2 mt-2">
              {error.retry && (
                <button
                  type="button"
                  onClick={load}
                  className="inline-flex items-center gap-1.5 h-10 px-5 rounded-full bg-primary text-white text-[14px] font-semibold hover:bg-primary-hover transition-colors"
                >
                  <span className="material-symbols-outlined text-[18px]">
                    refresh
                  </span>
                  Try again
                </button>
              )}
              <button
                type="button"
                onClick={() => navigate("/operator/events")}
                className={`${PILL} h-10 px-5 text-[14px]`}
              >
                Back to Manage events
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* Event card */}
            <section className={`${CARD} p-6 sm:p-8 mb-6`}>
              <div className="flex flex-wrap items-center gap-2 mb-3">
                <span
                  className={`inline-flex items-center px-3 py-1 rounded-full text-[13px] font-semibold ${status.pill}`}
                >
                  {status.label}
                </span>
                {event.club?.name && (
                  <span className="text-[14px] text-text-muted">
                    by{" "}
                    <span className="font-semibold text-on-surface">
                      {event.club.name}
                    </span>
                  </span>
                )}
              </div>
              <h1 className="text-2xl sm:text-[28px] font-extrabold tracking-tight text-on-surface mb-3">
                {event.title}
              </h1>
              <div className="flex flex-col sm:flex-row sm:flex-wrap gap-x-6 gap-y-2 text-[14px] text-on-surface-variant">
                <span className="inline-flex items-center gap-2">
                  <span className="material-symbols-outlined text-[18px] text-primary">
                    calendar_month
                  </span>
                  {scheduleLabel(event.starts_at, event.ends_at)}
                </span>
                <span className="inline-flex items-center gap-2">
                  <span className="material-symbols-outlined text-[18px] text-primary">
                    location_on
                  </span>
                  {event.venue || "Place to be announced"}
                </span>
              </div>
              <p className="mt-4 inline-flex items-center gap-2 text-[13px] text-text-muted">
                <span className="material-symbols-outlined text-[16px]">
                  lock
                </span>
                Students&apos; emails and phone numbers are not shown here.
              </p>
            </section>

            {/* Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6 mb-6">
              <StatCard
                icon="groups"
                iconClass="text-primary-container"
                label="Registered"
                value={registered}
                caption={
                  capacity == null
                    ? "No seat limit"
                    : `of ${plural(capacity, "seat")}`
                }
              />
              <StatCard
                icon="how_to_reg"
                iconClass="text-emerald-600"
                label="Attended"
                value={attendedCard.value}
                caption={attendedCard.caption}
              />
              <StatCard
                icon="event_available"
                iconClass="text-amber-500"
                label="Seats left"
                value={seatsLeft == null ? "Unlimited" : seatsLeft}
                caption={
                  // registration closes when the event starts (backend); ended / cancelled events take no one
                  event.status === "cancelled"
                    ? "Event cancelled"
                    : started
                      ? "Registration closed"
                      : seatsLeft == null
                    ? "Anyone can register"
                    : seatsLeft === 0
                      ? "The event is full"
                      : "Students can still register"
                }
              />
            </div>

            {showRatings && (
              <div className="mb-6">
                <EventRatingBreakdown
                  eventId={event.id}
                  eventTitle={event.title}
                  onClose={() => setShowRatings(false)}
                />
              </div>
            )}

            {/* Attendees */}
            <section className={`${CARD} overflow-hidden`}>
              <div className="p-5 sm:p-6 border-b border-border-subtle flex flex-col gap-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-bold text-on-surface">
                      Attendees ({registered})
                    </h2>
                    <p className="text-[14px] text-text-muted">
                      {canMark
                        ? "Tick the students who came, then save."
                        : lockNote || "Students who registered for this event."}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {canMark && registered > 0 && (
                      <>
                        <button
                          type="button"
                          onClick={() =>
                            setDraftAttended(new Set(rows.map((r) => r.id)))
                          }
                          className={PILL}
                        >
                          <span className="material-symbols-outlined text-[18px]">
                            done_all
                          </span>
                          Mark all
                        </button>
                        <button
                          type="button"
                          onClick={() => setDraftAttended(new Set())}
                          className={PILL}
                        >
                          <span className="material-symbols-outlined text-[18px]">
                            remove_done
                          </span>
                          Clear all
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={downloadCsv}
                      disabled={filtered.length === 0}
                      className={`${PILL} disabled:opacity-50 disabled:pointer-events-none`}
                    >
                      <span className="material-symbols-outlined text-[18px]">
                        download
                      </span>
                      Download CSV
                    </button>
                  </div>
                </div>

                {registered > 0 && (
                  <div className="flex flex-col md:flex-row md:items-center gap-3">
                    <label className="relative flex-1 md:max-w-sm">
                      <span className="sr-only">Search attendees</span>
                      <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-[20px] text-text-muted pointer-events-none">
                        search
                      </span>
                      <input
                        type="search"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search by name or student ID"
                        className="w-full h-10 pl-11 pr-4 rounded-full bg-surface-lavender/40 border border-border-subtle text-[14px] focus:outline-none focus:ring-2 focus:ring-primary/30 hover:border-primary/40 transition-colors"
                      />
                    </label>
                    {showAttendance && (
                      <div
                        className="flex flex-wrap gap-2"
                        role="group"
                        aria-label="Show"
                      >
                        {FILTERS.map((f) => (
                          <button
                            key={f.id}
                            type="button"
                            aria-pressed={filter === f.id}
                            onClick={() => setFilter(f.id)}
                            className={chipClass(filter === f.id)}
                          >
                            {f.label}
                            <span
                              className={
                                filter === f.id
                                  ? "text-white/80"
                                  : "text-text-muted"
                              }
                            >
                              {counts[f.id]}
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {registered === 0 ? (
                <div className="p-10 sm:p-14 text-center flex flex-col items-center gap-3">
                  <div
                    className={`w-16 h-16 rounded-2xl flex items-center justify-center ${WHITE_TILE} text-primary-container`}
                  >
                    <HandIcon name="groups" className="w-10 h-10 text-[28px]" />
                  </div>
                  <h3 className="text-base font-bold text-on-surface">
                    No attendees yet
                  </h3>
                  <p className="text-[14px] text-text-muted max-w-md">
                    {emptyText}
                  </p>
                </div>
              ) : filtered.length === 0 ? (
                <div className="p-10 text-center flex flex-col items-center gap-3">
                  <p className="text-[15px] text-text-muted">
                    No students match.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearch("");
                      setFilter("all");
                    }}
                    className={PILL}
                  >
                    Show everyone
                  </button>
                </div>
              ) : (
                <>
                  {/* Desktop table */}
                  <div className="hidden md:block overflow-x-auto">
                    <table className="w-full text-left">
                      <thead>
                        <tr className="bg-surface-lavender/40 text-[12px] font-bold uppercase tracking-wider text-text-muted border-b border-border-subtle">
                          <th className="py-3 pl-6 pr-2 w-12">#</th>
                          <th className="py-3 px-4">Student</th>
                          <th className="py-3 px-4">Department</th>
                          <th className="py-3 px-4">Batch</th>
                          <th className="py-3 px-4">Registered</th>
                          {showAttendance && (
                            <th className="py-3 pl-4 pr-6 text-right">
                              Attended
                            </th>
                          )}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border-subtle">
                        {shown.map((r, i) => (
                          <tr
                            key={r.id}
                            className="hover:bg-surface-lavender/30 transition-colors"
                          >
                            <td className="py-3.5 pl-6 pr-2 text-[13px] text-text-muted">
                              {(currentPage - 1) * PAGE_SIZE + i + 1}
                            </td>
                            <td className="py-3.5 px-4">
                              <div className="flex items-center gap-3">
                                <Avatar
                                  avatar={r.avatar}
                                  name={r.name}
                                  className="w-10 h-10"
                                  textClass="text-[13px]"
                                />
                                <div className="min-w-0">
                                  <p className="text-[15px] font-semibold text-on-surface">
                                    {r.name || "Student"}
                                  </p>
                                  <p className="text-[13px] text-text-muted font-mono">
                                    {r.student_id}
                                  </p>
                                </div>
                              </div>
                            </td>
                            <td className="py-3.5 px-4 text-[14px] text-on-surface-variant max-w-[280px]">
                              {r.department || "—"}
                            </td>
                            <td className="py-3.5 px-4 text-[14px] text-on-surface-variant whitespace-nowrap">
                              {r.batch ? `Batch ${r.batch}` : "—"}
                            </td>
                            <td className="py-3.5 px-4 text-[14px] text-on-surface-variant whitespace-nowrap">
                              {shortDate(r.registered_at)}
                            </td>
                            {showAttendance && (
                              <td className="py-3.5 pl-4 pr-6 text-right">
                                <AttendanceControl
                                  checked={draftAttended.has(r.id)}
                                  editable={canMark}
                                  name={r.name}
                                  onToggle={() => toggle(r.id)}
                                />
                              </td>
                            )}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Phone cards */}
                  <ul className="md:hidden divide-y divide-border-subtle">
                    {shown.map((r) => (
                      <li key={r.id} className="p-4 flex flex-col gap-3">
                        <div className="flex items-center gap-3">
                          <Avatar
                            avatar={r.avatar}
                            name={r.name}
                            className="w-11 h-11"
                            textClass="text-[13px]"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="text-[15px] font-semibold text-on-surface">
                              {r.name || "Student"}
                            </p>
                            <p className="text-[13px] text-text-muted font-mono">
                              {r.student_id}
                            </p>
                          </div>
                          {showAttendance && (
                            <AttendanceControl
                              checked={draftAttended.has(r.id)}
                              editable={canMark}
                              name={r.name}
                              onToggle={() => toggle(r.id)}
                            />
                          )}
                        </div>
                        <p className="text-[13px] text-on-surface-variant">
                          {[r.department, r.batch ? `Batch ${r.batch}` : null]
                            .filter(Boolean)
                            .join(" · ")}
                        </p>
                        <p className="text-[13px] text-text-muted">
                          Registered {shortDate(r.registered_at)}
                        </p>
                      </li>
                    ))}
                  </ul>

                  {totalPages > 1 && (
                    <div className="flex items-center justify-between gap-3 px-5 sm:px-6 py-4 border-t border-border-subtle">
                      <button
                        type="button"
                        onClick={() => setPage(currentPage - 1)}
                        disabled={currentPage === 1}
                        className={`${PILL} disabled:opacity-50 disabled:pointer-events-none`}
                      >
                        <span className="material-symbols-outlined text-[18px]">
                          chevron_left
                        </span>
                        Previous
                      </button>
                      <span className="text-[13px] text-text-muted">
                        Page {currentPage} of {totalPages}
                      </span>
                      <button
                        type="button"
                        onClick={() => setPage(currentPage + 1)}
                        disabled={currentPage === totalPages}
                        className={`${PILL} disabled:opacity-50 disabled:pointer-events-none`}
                      >
                        Next
                        <span className="material-symbols-outlined text-[18px]">
                          chevron_right
                        </span>
                      </button>
                    </div>
                  )}
                </>
              )}
            </section>
          </>
        )}
      </main>

      {/* Unsaved ticks: bar at the bottom with Save */}
      {dirty && (
        <div className="fixed bottom-4 inset-x-0 z-40 px-4 pointer-events-none">
          <div
            role="region"
            aria-label="Unsaved attendance"
            className="pointer-events-auto max-w-2xl mx-auto flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4 p-4 pl-5 rounded-2xl bg-on-surface text-white shadow-[0_12px_40px_rgba(15,23,42,0.35)] jv-drawer-in"
          >
            <div className="flex-1 min-w-0">
              <p className="text-[15px] font-bold">Unsaved changes</p>
              <p className="text-[13px] text-white/75">
                {counts.attended} of {plural(registered, "student")} ticked as
                attended.
              </p>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setDraftAttended(new Set(savedAttended))}
                disabled={saving}
                className="h-10 px-4 rounded-full text-[14px] font-semibold text-white/90 hover:bg-white/10 transition-colors"
              >
                Undo
              </button>
              <button
                type="button"
                onClick={saveAttendance}
                disabled={saving}
                className="inline-flex items-center gap-1.5 h-10 px-5 rounded-full bg-white text-primary text-[14px] font-bold hover:bg-surface-lavender transition-colors disabled:opacity-70"
              >
                <span className="material-symbols-outlined text-[18px]">
                  save
                </span>
                {saving ? "Saving…" : "Save attendance"}
              </button>
            </div>
          </div>
        </div>
      )}

      {leaveTo && (
        <ConfirmDialog
          icon="warning"
          title="Leave without saving?"
          body="Your attendance ticks haven't been saved yet."
          confirmLabel="Leave"
          cancelLabel="Stay and save"
          danger
          onConfirm={() => {
            const to = leaveTo;
            setLeaveTo(null);
            navigate(to);
          }}
          onCancel={() => setLeaveTo(null)}
        />
      )}

      {toast && (
        <Toast
          key={`${toast.title}${toast.message}`}
          type={toast.type}
          title={toast.title}
          message={toast.message}
          onClose={closeToast}
        />
      )}

      <footer className="w-full bg-surface-container-low border-t border-border-subtle mt-16">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-text-muted">
            <p>© 2026 JnUVerse · A student project for Jagannath University</p>
            <p>
              Centralized Student &amp; Club Portal ·{" "}
              <a
                href="https://www.streamlinehq.com"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center min-h-6 hover:text-primary underline-offset-2 hover:underline"
              >
                Icons by Streamline
              </a>
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
