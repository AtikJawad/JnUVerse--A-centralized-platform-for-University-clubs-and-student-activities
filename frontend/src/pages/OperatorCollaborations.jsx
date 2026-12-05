import { useState, useEffect, useCallback, useMemo } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { collaborationsAPI, extractErrorMessage, fetchAllPages } from "../services/api";
import Navbar from "../components/Navbar";
import LoadingState from "../components/LoadingState";
import HandIcon from "../components/HandIcon";
import ClubLogo from "../components/ClubLogo";
import Toast from "../components/Toast";
import ConfirmDialog from "../components/ConfirmDialog";
import DialogA11y from "../components/DialogA11y";
import ProposeCollaborationModal from "../components/ProposeCollaborationModal";
import { WHITE_TILE } from "../utils/iconTile";

/**
 * OperatorCollaborations — requests between clubs (walkthrough screen 26, Anik's choices)
 *
 * From Stitch `jnuverse_collaboration_requests_management`, in plain words: four dashboard-style cards, a strip of
 * partner clubs, Received / Sent tabs, status chips, search and Sort, and one card per request with the other
 * club's hand-drawn logo. Accept / Decline (received) and Cancel request (sent) ask first in the modern popup and
 * say what really happens; Details opens a popup; results show as toasts. Propose a collaboration opens
 * ProposeCollaborationModal (club picked from logo cards).
 * Data: GET /api/collaborations/?box=received|sent (all pages), POST /api/collaborations/:id/accept|reject|cancel/,
 * GET /api/clubs/ (logos), GET /api/clubs/:slug/partners/, GET /api/events/?mine=true&upcoming=true.
 * Backend rules: only the other club answers; only the sender cancels; one waiting request per pair of clubs;
 * each answer notifies the other club's operator; an accepted partnership can't be undone.
 */

const CARD = "bg-surface-white rounded-3xl shadow-[0_4px_24px_rgba(43,52,185,0.04)]";
const PAGE_SIZE = 20;

const dhaka = (iso, options) =>
  iso ? new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Dhaka", ...options }).format(new Date(iso)) : "";
const shortDate = (iso) => dhaka(iso, { month: "short", day: "numeric", year: "numeric" });
const dayTime = (iso) => `${shortDate(iso)} · ${dhaka(iso, { hour: "numeric", minute: "2-digit", hour12: true })}`;
const eventDay = (iso) => dhaka(iso, { weekday: "short", month: "short", day: "numeric", year: "numeric" });
const plural = (n, word, many = `${word}s`) => `${n} ${n === 1 ? word : many}`;

const initials = (name = "") =>
  name
    .split(/\s+/)
    .filter((w) => /^[A-Za-z]/.test(w) && !["and", "of", "the"].includes(w.toLowerCase()))
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join("");

/** Status chip; "pending" reads differently for received and sent requests. */
function statusOf(status, box) {
  switch (status) {
    case "pending":
      return box === "received"
        ? { label: "Waiting for you", icon: "hourglass_top", cls: "bg-amber-50 text-amber-800" }
        : { label: "Waiting for their answer", icon: "hourglass_top", cls: "bg-amber-50 text-amber-800" };
    case "accepted":
      return { label: "Accepted", icon: "handshake", cls: "bg-emerald-50 text-emerald-800" };
    case "rejected":
      return { label: "Declined", icon: "block", cls: "bg-rose-50 text-rose-700" };
    case "cancelled":
      return { label: "Cancelled", icon: "undo", cls: "bg-slate-100 text-slate-600" };
    default:
      return { label: status, icon: "info", cls: "bg-surface-lavender text-primary" };
  }
}

const STATUS_FILTERS = [
  { id: "all", label: "All" },
  { id: "pending", label: "Waiting" },
  { id: "accepted", label: "Accepted" },
  { id: "rejected", label: "Declined" },
  { id: "cancelled", label: "Cancelled" },
];

const PILL =
  "inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full bg-surface-white border border-border-subtle text-[13px] font-semibold text-on-surface hover:text-primary hover:bg-surface-lavender transition-colors whitespace-nowrap";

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

function Logo({ club, size = "w-14 h-14", text = "text-[15px]" }) {
  return (
    <ClubLogo src={club?.logo} name={club?.name} className={`${size} rounded-2xl flex items-center justify-center shrink-0 font-bold ${text} text-primary ${WHITE_TILE}`}>
      {initials(club?.name)}
    </ClubLogo>
  );
}

export default function OperatorCollaborations() {
  const { user } = useAuth();
  const mySlug = user?.club?.slug;

  const [received, setReceived] = useState([]);
  const [sent, setSent] = useState([]);
  const [clubs, setClubs] = useState([]);
  const [partners, setPartners] = useState([]);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [box, setBox] = useState("received");
  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [sortOrder, setSortOrder] = useState("newest");
  const [shownCount, setShownCount] = useState(PAGE_SIZE);

  const [details, setDetails] = useState(null); // request
  const [confirm, setConfirm] = useState(null); // { kind: "accept" | "reject" | "cancel", req }
  const [busy, setBusy] = useState(false);
  const [proposing, setProposing] = useState(false);
  const [toast, setToast] = useState(null);
  const closeToast = useCallback(() => setToast(null), []);

  const loadPartners = useCallback(async () => {
    if (!mySlug) return;
    try {
      setPartners(await fetchAllPages(`/api/clubs/${mySlug}/partners/`));
    } catch {
      setPartners([]);
    }
  }, [mySlug]);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [inbox, outbox, allClubs] = await Promise.all([
        fetchAllPages("/api/collaborations/", { box: "received" }),
        fetchAllPages("/api/collaborations/", { box: "sent" }),
        fetchAllPages("/api/clubs/"),
      ]);
      setReceived(inbox);
      setSent(outbox);
      setClubs(allClubs);
    } catch (err) {
      setError(
        err.response?.status === 403
          ? "Only a club's operator can manage its collaborations."
          : extractErrorMessage(err, "Please check your connection and try again.")
      );
    } finally {
      setLoading(false);
    }
    loadPartners();
    fetchAllPages("/api/events/", { mine: "true", upcoming: "true" })
      .then((list) => setEvents(list.filter((e) => e.status === "published" && new Date(e.ends_at) > new Date())))
      .catch(() => setEvents([]));
  }, [loadPartners]);

  useEffect(() => {
    load();
  }, [load]);

  // the API's mini club has no logo: take it from the club list
  const clubBySlug = useMemo(() => Object.fromEntries(clubs.map((c) => [c.slug, c])), [clubs]);
  const withLogo = useCallback((c) => ({ ...c, ...(clubBySlug[c?.slug] || {}) }), [clubBySlug]);
  const otherClub = (req, side) => withLogo(side === "received" ? req.requesting_club : req.target_club);

  const list = box === "received" ? received : sent;
  const counts = useMemo(() => {
    const c = { all: list.length, pending: 0, accepted: 0, rejected: 0, cancelled: 0 };
    for (const r of list) if (c[r.status] !== undefined) c[r.status] += 1;
    return c;
  }, [list]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const out = list.filter((r) => {
      if (statusFilter !== "all" && r.status !== statusFilter) return false;
      if (!q) return true;
      const other = box === "received" ? r.requesting_club : r.target_club;
      return [r.title, r.description, other?.name, r.event?.title].some((v) => (v || "").toLowerCase().includes(q));
    });
    const t = (r) => new Date(r.created_at).getTime();
    return out.sort((a, b) => (sortOrder === "newest" ? t(b) - t(a) : t(a) - t(b)));
  }, [list, box, statusFilter, search, sortOrder]);
  useEffect(() => setShownCount(PAGE_SIZE), [box, statusFilter, search, sortOrder]);
  const shown = filtered.slice(0, shownCount);

  // clubs with a waiting request either way (the backend allows one per pair)
  const waitingWith = useMemo(() => {
    const s = new Set();
    for (const r of received) if (r.status === "pending") s.add(r.requesting_club?.slug);
    for (const r of sent) if (r.status === "pending") s.add(r.target_club?.slug);
    return s;
  }, [received, sent]);

  const replace = (updated) => {
    const swap = (arr) => arr.map((r) => (r.id === updated.id ? updated : r));
    setReceived(swap);
    setSent(swap);
    setDetails((d) => (d && d.id === updated.id ? updated : d));
  };

  const runAction = async () => {
    const { kind, req } = confirm;
    const side = kind === "cancel" ? "sent" : "received";
    const other = otherClub(req, side);
    setBusy(true);
    try {
      const call = kind === "accept" ? collaborationsAPI.accept : kind === "reject" ? collaborationsAPI.reject : collaborationsAPI.cancel;
      const res = await call(req.id);
      replace(res.data);
      if (kind === "accept") {
        loadPartners();
        setToast({ type: "success", title: "Collaboration accepted", message: `${other.name} is now a partner club and has been told.`, image: other.logo || undefined });
      } else if (kind === "reject") {
        setToast({ type: "info", title: "Request declined", message: `${other.name} has been told.`, image: other.logo || undefined });
      } else {
        setToast({ type: "info", title: "Request cancelled", message: `${other.name} has been told you cancelled it.`, image: other.logo || undefined });
      }
      setConfirm(null);
    } catch (err) {
      setConfirm(null);
      if (err.response?.status === 409) {
        setToast({ type: "error", title: "Already answered", message: "This request was answered or cancelled meanwhile. The list is up to date now." });
        load();
      } else {
        setToast({ type: "error", title: "That didn't work", message: extractErrorMessage(err, "Please try again.") });
      }
    } finally {
      setBusy(false);
    }
  };

  const handleSent = (created) => {
    setProposing(false);
    setSent((prev) => [created, ...prev]);
    setBox("sent");
    setStatusFilter("all");
    const other = withLogo(created.target_club);
    setToast({ type: "success", title: "Request sent", message: `${other.name} has been told and can accept or decline.`, image: other.logo || undefined });
  };

  const chipClass = (on) =>
    `inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full text-[13px] font-semibold transition-colors ${
      on
        ? "bg-primary text-white hover:bg-primary-hover"
        : "bg-surface-white border border-border-subtle text-on-surface-variant hover:text-primary hover:bg-surface-lavender"
    }`;
  const tabClass = (on) =>
    `inline-flex items-center gap-2 h-10 px-4 rounded-full text-[14px] font-bold transition-colors ${
      on ? "bg-primary text-white hover:bg-primary-hover" : "text-on-surface hover:text-primary hover:bg-surface-lavender"
    }`;

  const waitingForMe = received.filter((r) => r.status === "pending").length;
  const waitingForThem = sent.filter((r) => r.status === "pending").length;

  const confirmCopy = confirm
    ? (() => {
        const side = confirm.kind === "cancel" ? "sent" : "received";
        const other = otherClub(confirm.req, side);
        if (confirm.kind === "accept")
          return {
            icon: "handshake",
            image: other.logo || undefined,
            danger: false,
            title: `Accept ${other.name}'s request?`,
            body: `${other.name}'s operator will be told. Both clubs will show as partners on their club pages. This can't be undone.`,
            confirmLabel: "Accept",
            cancelLabel: "Not now",
          };
        if (confirm.kind === "reject")
          return {
            icon: "block",
            image: other.logo || undefined,
            danger: true,
            title: `Decline ${other.name}'s request?`,
            body: `${other.name}'s operator will be told. They can send a new request later.`,
            confirmLabel: "Decline",
            cancelLabel: "Keep it",
          };
        return {
          icon: "undo",
          image: other.logo || undefined,
          danger: true,
          title: `Cancel your request to ${other.name}?`,
          body: `${other.name}'s operator will be told you cancelled it. You can send a new one later.`,
          confirmLabel: "Cancel request",
          cancelLabel: "Keep it",
        };
      })()
    : null;

  /** Buttons for one request (used on the card and in Details). */
  const actionsFor = (req, side, inDetails = false) => (
    <>
      {side === "received" && req.status === "pending" && (
        <>
          <button
            type="button"
            onClick={() => setConfirm({ kind: "accept", req })}
            className="inline-flex items-center gap-1.5 h-10 px-4 rounded-full bg-primary text-white text-[14px] font-bold hover:bg-primary-hover transition-colors"
          >
            <span className="material-symbols-outlined text-[18px]">handshake</span>
            Accept
          </button>
          <button
            type="button"
            onClick={() => setConfirm({ kind: "reject", req })}
            className="inline-flex items-center gap-1.5 h-10 px-4 rounded-full bg-surface-white border border-rose-200 text-rose-600 text-[14px] font-semibold hover:bg-rose-50 hover:border-rose-300 transition-colors"
          >
            Decline
          </button>
        </>
      )}
      {side === "sent" && req.status === "pending" && (
        <button
          type="button"
          onClick={() => setConfirm({ kind: "cancel", req })}
          className="inline-flex items-center gap-1.5 h-10 px-4 rounded-full bg-surface-white border border-rose-200 text-rose-600 text-[14px] font-semibold hover:bg-rose-50 hover:border-rose-300 transition-colors"
        >
          Cancel request
        </button>
      )}
      {!inDetails && (
        <button type="button" onClick={() => setDetails(req)} className={`${PILL} h-10`}>
          Details
          <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
        </button>
      )}
    </>
  );

  return (
    <div className="min-h-screen bg-surface-lavender/30 text-on-surface flex flex-col font-sans">
      <Navbar />

      <main className="flex-1 w-full max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 pt-24 pb-16">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl sm:text-[34px] font-extrabold tracking-tight text-on-surface">Collaborations</h1>
            <p className="text-[15px] text-text-muted mt-1">Team up with other clubs: answer their requests and send your own.</p>
          </div>
          <button
            type="button"
            onClick={() => setProposing(true)}
            disabled={loading || Boolean(error)}
            className="inline-flex items-center justify-center gap-1.5 h-11 px-5 rounded-full bg-primary text-white text-[14px] font-bold shadow-sm hover:bg-primary-hover hover:shadow-md transition-all self-start sm:self-auto disabled:opacity-60"
          >
            <span className="material-symbols-outlined text-[20px]">add</span>
            Propose a collaboration
          </button>
        </div>

        {loading ? (
          <div className={`${CARD} p-10`}>
            <LoadingState message="Loading your collaborations…" />
          </div>
        ) : error ? (
          <div className={`${CARD} max-w-xl mx-auto p-8 sm:p-10 text-center flex flex-col items-center gap-3`}>
            <div className={`w-16 h-16 rounded-2xl flex items-center justify-center ${WHITE_TILE} text-rose-500`}>
              <HandIcon name="cloud_off" className="w-10 h-10 text-[28px]" />
            </div>
            <h2 className="text-xl font-bold text-on-surface">Couldn&apos;t load your collaborations</h2>
            <p className="text-[15px] text-text-muted">{error}</p>
            <button
              type="button"
              onClick={load}
              className="inline-flex items-center gap-1.5 h-10 px-5 mt-2 rounded-full bg-primary text-white text-[14px] font-semibold hover:bg-primary-hover transition-colors"
            >
              <span className="material-symbols-outlined text-[18px]">refresh</span>
              Try again
            </button>
          </div>
        ) : (
          <>
            {/* Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-6 mb-6">
              <StatCard icon="inbox" iconClass="text-primary-container" label="Received" value={received.length} caption="Requests from other clubs" />
              <StatCard
                icon="hourglass_top"
                iconClass="text-amber-500"
                label="Waiting for you"
                value={waitingForMe}
                caption={waitingForMe ? "Answer them below" : "Nothing to answer"}
              />
              <StatCard icon="rocket_launch" iconClass="text-blue-600" label="Sent" value={sent.length} caption={`${waitingForThem} waiting for an answer`} />
              <StatCard icon="handshake" iconClass="text-emerald-600" label="Partners" value={partners.length} caption="Shown on your club page" />
            </div>

            {/* Partner clubs */}
            <section className={`${CARD} p-5 sm:p-6 mb-8`}>
              <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
                <h2 className="text-lg font-bold text-on-surface">Your partner clubs</h2>
                {mySlug && (
                  <Link to={`/clubs/${mySlug}`} className="inline-flex items-center min-h-6 text-[13px] font-semibold text-primary hover:underline">
                    See them on your club page
                  </Link>
                )}
              </div>
              {partners.length === 0 ? (
                <p className="text-[14px] text-text-muted">
                  No partners yet. When a club accepts your request, or you accept theirs, it shows here and on your club page.
                </p>
              ) : (
                <ul className="flex flex-wrap gap-3">
                  {partners.map((p) => (
                    <li key={p.slug}>
                      <Link
                        to={`/clubs/${p.slug}`}
                        className="flex items-center gap-3 pl-2 pr-4 py-2 rounded-2xl border border-border-subtle hover:border-primary/40 hover:bg-surface-lavender/50 transition-colors"
                      >
                        <Logo club={withLogo(p)} size="w-11 h-11" text="text-[13px]" />
                        <span>
                          <span className="block text-[14px] font-bold text-on-surface">{p.name}</span>
                          <span className="block text-[13px] text-text-muted">
                            {p.partner_since ? `Partners since ${shortDate(p.partner_since)}` : "Partner club"}
                          </span>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {/* Tabs, chips, search, sort */}
            <div className="flex flex-col gap-3 mb-5">
              <div className="flex flex-wrap items-center gap-3">
                <div className="inline-flex p-1 rounded-full bg-surface-white border border-border-subtle" role="tablist" aria-label="Requests">
                  <button type="button" role="tab" aria-selected={box === "received"} onClick={() => setBox("received")} className={tabClass(box === "received")}>
                    Received ({received.length})
                  </button>
                  <button type="button" role="tab" aria-selected={box === "sent"} onClick={() => setBox("sent")} className={tabClass(box === "sent")}>
                    Sent ({sent.length})
                  </button>
                </div>
                <div className="flex flex-wrap gap-2" role="group" aria-label="Show">
                  {STATUS_FILTERS.map((f) => (
                    <button key={f.id} type="button" aria-pressed={statusFilter === f.id} onClick={() => setStatusFilter(f.id)} className={chipClass(statusFilter === f.id)}>
                      {f.label}
                      <span className={statusFilter === f.id ? "text-white/80" : "text-text-muted"}>{counts[f.id]}</span>
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                <label className="relative flex-1 sm:max-w-md">
                  <span className="sr-only">Search requests</span>
                  <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-[20px] text-text-muted pointer-events-none">search</span>
                  <input
                    type="search"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search by club, title or event"
                    className="w-full h-11 pl-11 pr-4 rounded-full bg-surface-white border border-border-subtle text-[14px] focus:outline-none focus:ring-2 focus:ring-primary/30 hover:border-primary/40 transition-colors"
                  />
                </label>
                <label className="flex items-center gap-2 h-11 pl-4 pr-3 rounded-full bg-surface-white border border-border-subtle text-[13px] text-text-muted hover:border-primary/40 transition-colors self-start sm:self-auto">
                  Sort
                  <select
                    value={sortOrder}
                    onChange={(e) => setSortOrder(e.target.value)}
                    aria-label="Sort requests"
                    className="h-9 bg-transparent text-on-surface font-semibold text-[13px] focus:outline-none cursor-pointer"
                  >
                    <option value="newest">Newest first</option>
                    <option value="oldest">Oldest first</option>
                  </select>
                </label>
              </div>
            </div>

            {/* Requests */}
            {list.length === 0 ? (
              <div className={`${CARD} p-10 sm:p-14 text-center flex flex-col items-center gap-3`}>
                <div className={`w-16 h-16 rounded-2xl flex items-center justify-center ${WHITE_TILE} text-primary-container`}>
                  <HandIcon name="handshake" className="w-10 h-10 text-[28px]" />
                </div>
                <h2 className="text-lg font-bold text-on-surface">{box === "received" ? "No requests yet" : "You haven't sent any requests"}</h2>
                <p className="text-[14px] text-text-muted max-w-md">
                  {box === "received"
                    ? "When another club wants to team up with you, its request shows here."
                    : "Propose a collaboration to another club to plan something together."}
                </p>
              </div>
            ) : filtered.length === 0 ? (
              <div className={`${CARD} p-10 text-center flex flex-col items-center gap-3`}>
                <p className="text-[15px] text-text-muted">No requests match.</p>
                <button
                  type="button"
                  onClick={() => {
                    setSearch("");
                    setStatusFilter("all");
                  }}
                  className={PILL}
                >
                  Show all requests
                </button>
              </div>
            ) : (
              <ul className="flex flex-col gap-4">
                {shown.map((r) => {
                  const other = otherClub(r, box);
                  const st = statusOf(r.status, box);
                  return (
                    <li key={r.id} className={`${CARD} p-5 sm:p-6 flex flex-col md:flex-row gap-4 md:gap-6 hover:shadow-[0_10px_32px_rgba(43,52,185,0.08)] transition-shadow`}>
                      <div className="flex gap-4 flex-1 min-w-0">
                        <Logo club={other} />
                        <div className="flex-1 min-w-0 flex flex-col gap-1.5">
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                            <Link to={`/clubs/${other.slug}`} className="inline-flex items-center min-h-6 text-[15px] font-bold text-on-surface hover:text-primary hover:underline">
                              {box === "received" ? `From ${other.name}` : `To ${other.name}`}
                            </Link>
                            <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[12px] font-bold ${st.cls}`}>
                              <span className="material-symbols-outlined text-[15px]">{st.icon}</span>
                              {st.label}
                            </span>
                          </div>
                          <h3 className="text-lg font-bold text-on-surface leading-snug break-words">{r.title}</h3>
                          {r.description && <p className="text-[15px] text-on-surface-variant leading-relaxed whitespace-pre-line break-words line-clamp-3">{r.description}</p>}
                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-1 text-[13px] text-text-muted">
                            {r.event && (
                              <span className="inline-flex items-center gap-1.5 text-on-surface-variant">
                                <HandIcon name="event" className="w-[18px] h-[18px] text-[16px] text-primary" />
                                {r.event.title} · {eventDay(r.event.starts_at)}
                              </span>
                            )}
                            <span className="inline-flex items-center gap-1.5">
                              <HandIcon name="hand_clock" className="w-[18px] h-[18px] text-[16px]" />
                              Sent {shortDate(r.created_at)}
                            </span>
                            {r.responded_at && (
                              <span>
                                {r.status === "cancelled" ? "Cancelled" : "Answered"} {shortDate(r.responded_at)}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 md:self-center md:justify-end shrink-0">{actionsFor(r, box)}</div>
                    </li>
                  );
                })}
              </ul>
            )}

            {filtered.length > shown.length && (
              <div className="flex justify-center mt-6">
                <button type="button" onClick={() => setShownCount((c) => c + PAGE_SIZE)} className={PILL}>
                  Show more ({filtered.length - shown.length} left)
                </button>
              </div>
            )}
          </>
        )}
      </main>

      {/* Details */}
      {details && !confirm && (() => {
        const side = sent.some((r) => r.id === details.id) ? "sent" : "received";
        const from = withLogo(details.requesting_club);
        const to = withLogo(details.target_club);
        const st = statusOf(details.status, side);
        return (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#141733]/45 backdrop-blur-sm jv-fade-in" onClick={() => setDetails(null)}>
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="collab-details-title"
              className="w-full max-w-xl max-h-[92vh] overflow-y-auto rounded-t-[28px] sm:rounded-[28px] bg-surface-white shadow-[0_30px_70px_-20px_rgba(20,23,51,0.45)] jv-pop-in"
              onClick={(e) => e.stopPropagation()}
            >
              <DialogA11y onClose={() => setDetails(null)} />
              <div className="flex items-start justify-between gap-4 px-6 sm:px-8 pt-6 sm:pt-7">
                <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[12px] font-bold ${st.cls}`}>
                  <span className="material-symbols-outlined text-[15px]">{st.icon}</span>
                  {st.label}
                </span>
                <button
                  type="button"
                  onClick={() => setDetails(null)}
                  aria-label="Close"
                  className="w-10 h-10 -mt-1.5 shrink-0 rounded-full flex items-center justify-center text-text-muted hover:text-primary hover:bg-surface-lavender transition-colors"
                >
                  <span className="material-symbols-outlined">close</span>
                </button>
              </div>
              <div className="px-6 sm:px-8 pb-6 flex flex-col gap-5">
                <h2 id="collab-details-title" className="text-xl font-bold text-on-surface leading-snug">
                  {details.title}
                </h2>
                <div className="flex items-center gap-3">
                  <Link to={`/clubs/${from.slug}`} className="flex items-center gap-2 min-w-0 hover:text-primary">
                    <Logo club={from} size="w-11 h-11" text="text-[13px]" />
                    <span className="text-[14px] font-semibold truncate">{from.name}</span>
                  </Link>
                  <span className="material-symbols-outlined text-text-muted">arrow_forward</span>
                  <Link to={`/clubs/${to.slug}`} className="flex items-center gap-2 min-w-0 hover:text-primary">
                    <Logo club={to} size="w-11 h-11" text="text-[13px]" />
                    <span className="text-[14px] font-semibold truncate">{to.name}</span>
                  </Link>
                </div>
                {details.description ? (
                  <p className="text-[15px] text-on-surface-variant leading-relaxed whitespace-pre-line break-words p-4 rounded-2xl bg-surface-lavender/40">{details.description}</p>
                ) : (
                  <p className="text-[14px] text-text-muted">No details were added.</p>
                )}
                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[14px]">
                  {details.event && (
                    <div className="sm:col-span-2 p-3 rounded-2xl border border-border-subtle">
                      <dt className="text-[12px] uppercase tracking-wider font-bold text-text-muted">Linked event</dt>
                      <dd className="mt-1 font-semibold text-on-surface">
                        <Link to={`/events/${details.event.id}`} className="hover:text-primary hover:underline">
                          {details.event.title}
                        </Link>{" "}
                        · {eventDay(details.event.starts_at)}
                      </dd>
                    </div>
                  )}
                  <div className="p-3 rounded-2xl border border-border-subtle">
                    <dt className="text-[12px] uppercase tracking-wider font-bold text-text-muted">Sent</dt>
                    <dd className="mt-1 font-semibold text-on-surface">{dayTime(details.created_at)}</dd>
                  </div>
                  <div className="p-3 rounded-2xl border border-border-subtle">
                    <dt className="text-[12px] uppercase tracking-wider font-bold text-text-muted">{details.status === "cancelled" ? "Cancelled" : "Answered"}</dt>
                    <dd className="mt-1 font-semibold text-on-surface">{details.responded_at ? dayTime(details.responded_at) : "Not yet"}</dd>
                  </div>
                </dl>
                {(details.status === "pending" || details.status === "accepted") && (
                  <p className="text-[13px] text-text-muted">
                    {details.status === "accepted"
                      ? "Both clubs show as partners on their club pages."
                      : side === "received"
                        ? "If you accept, both clubs show as partners on their club pages."
                        : "Their operator can accept or decline. You can cancel it while it's waiting."}
                  </p>
                )}
                <div className="flex flex-wrap justify-end gap-2">
                  {actionsFor(details, side, true)}
                  <button
                    type="button"
                    onClick={() => setDetails(null)}
                    className="h-10 px-5 rounded-full bg-surface-lavender text-on-surface text-[14px] font-semibold hover:bg-surface-variant transition-colors"
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {confirm && confirmCopy && (
        <ConfirmDialog
          icon={confirmCopy.icon}
          image={confirmCopy.image}
          title={confirmCopy.title}
          body={confirmCopy.body}
          confirmLabel={confirmCopy.confirmLabel}
          cancelLabel={confirmCopy.cancelLabel}
          danger={confirmCopy.danger}
          busy={busy}
          onConfirm={runAction}
          onCancel={() => setConfirm(null)}
        >
          <p className="text-[14px] font-semibold text-on-surface text-center">&ldquo;{confirm.req.title}&rdquo;</p>
        </ConfirmDialog>
      )}

      {proposing && (
        <ProposeCollaborationModal
          clubs={clubs}
          myClubSlug={mySlug}
          waitingWith={waitingWith}
          events={events}
          onClose={() => setProposing(false)}
          onSent={handleSent}
        />
      )}

      {toast && (
        <Toast key={`${toast.title}${toast.message}`} type={toast.type} title={toast.title} message={toast.message} image={toast.image} onClose={closeToast} />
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
