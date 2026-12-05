import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { authAPI, clubsAPI, noticesAPI, extractErrorMessage, fetchAllPages } from "../services/api";
import Navbar from "../components/Navbar";
import LoadingState from "../components/LoadingState";
import HandIcon from "../components/HandIcon";
import Toast from "../components/Toast";
import ConfirmDialog from "../components/ConfirmDialog";
import DialogA11y from "../components/DialogA11y";
import { WHITE_TILE } from "../utils/iconTile";

/**
 * OperatorNotices — the club's notices (walkthrough screen 25, Anik's choices)
 *
 * No Stitch screen. Four dashboard-style cards, search, audience chips, Sort (newest / oldest) and the list: cards with a
 * date tile, a hand-drawn audience chip ("CSE students", not the full department name), "Edited" when changed and
 * View on club page / Edit / Delete with hand-drawn icons (Anik chose design A of three). New and Edit open one popup with audience
 * cards that say who can see the notice and who gets a notification, and a live preview of the club-page card;
 * closing with unsaved text asks first. Delete asks in the modern popup; results show as toasts.
 * Data: GET /api/notices/?mine=true (all pages), POST /api/notices/, PATCH and DELETE /api/notices/:id/,
 * GET /api/clubs/:slug/ (follower and member counts), GET /api/auth/departments/.
 * Backend rules: the audience can't change after posting; an edit doesn't notify again; deleting also
 * removes the notifications students got.
 */

const CARD = "bg-surface-white rounded-3xl shadow-[0_4px_24px_rgba(43,52,185,0.04)]";
const PAGE_SIZE = 20;
const TITLE_MAX = 200;

const dhaka = (iso, options) =>
  iso ? new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Dhaka", ...options }).format(new Date(iso)) : "";
const shortDate = (iso) => dhaka(iso, { month: "short", day: "numeric", year: "numeric" });
/** "Dec 1, 2026 · 7:07 PM" (Dhaka time) */
const postedLabel = (iso) => `${shortDate(iso)} · ${dhaka(iso, { hour: "numeric", minute: "2-digit", hour12: true })}`;
const wasEdited = (n) => n.updated_at && n.created_at && new Date(n.updated_at) - new Date(n.created_at) > 60 * 1000;
const plural = (n, word, many = `${word}s`) => `${n} ${n === 1 ? word : many}`;

/** "Computer Science and Engineering (CSE)" → "CSE students"; "Physics" → "Physics students". */
const deptShort = (department) => {
  if (!department) return "One department";
  const abbr = department.match(/\(([^)]+)\)\s*$/);
  return `${abbr ? abbr[1] : department} students`;
};

/** One label per audience (the department notice names its department once), with its hand-drawn icon. */
function audienceOf(audience, department) {
  switch (audience) {
    case "public":
      return { label: "Everyone", hand: "public", tone: "text-emerald-600", tint: "bg-emerald-50" };
    case "followers":
      return { label: "Followers & members", hand: "favorite", tone: "text-blue-600", tint: "bg-blue-50" };
    case "members":
      return { label: "Members only", hand: "groups", tone: "text-purple-600", tint: "bg-purple-50" };
    case "department":
      return { label: deptShort(department), full: department, hand: "school", tone: "text-amber-600", tint: "bg-amber-50" };
    default:
      return { label: "Notice", hand: "campaign", tone: "text-primary", tint: "bg-surface-lavender" };
  }
}

const FILTERS = [
  { id: "all", label: "All" },
  { id: "public", label: "Everyone" },
  { id: "followers", label: "Followers" },
  { id: "members", label: "Members" },
  { id: "department", label: "Department" },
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

const ICON_BTN =
  "inline-flex items-center gap-1.5 h-9 px-3 rounded-full text-[13px] font-semibold transition-colors whitespace-nowrap";

/** Actions shared by every card design: view on the club page, edit, delete (hand-drawn icons). */
function NoticeActions({ notice, clubSlug, onEdit, onDelete }) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {clubSlug && (
        <Link to={`/clubs/${clubSlug}`} state={{ noticeId: notice.id }} className={`${ICON_BTN} text-on-surface hover:text-primary hover:bg-surface-lavender`} aria-label={`View "${notice.title}" on your club page`}>
          <HandIcon name="hand_eye" className="w-5 h-5 text-[18px] text-primary" />
          <span className="sm:hidden">View</span>
          <span className="hidden sm:inline">View on club page</span>
        </Link>
      )}
      <button type="button" onClick={onEdit} className={`${ICON_BTN} text-on-surface hover:text-primary hover:bg-surface-lavender`}>
        <HandIcon name="hand_pencil" className="w-5 h-5 text-[18px] text-primary" />
        Edit
      </button>
      <button type="button" onClick={onDelete} className={`${ICON_BTN} text-rose-600 hover:bg-rose-50`}>
        <HandIcon name="hand_bin" className="w-5 h-5 text-[18px]" />
        Delete
      </button>
    </div>
  );
}

/** When it was posted (and edited), with the hand-drawn clock. */
function PostedLine({ notice }) {
  return (
    <span className="inline-flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[13px] text-text-muted">
      <HandIcon name="hand_clock" className="w-[18px] h-[18px] text-[16px]" />
      <time dateTime={notice.created_at}>{postedLabel(notice.created_at)}</time>
      {wasEdited(notice) && <span className="italic">· Edited {shortDate(notice.updated_at)}</span>}
    </span>
  );
}

function NoticeCard({ notice, clubSlug, onEdit, onDelete }) {
  const a = audienceOf(notice.audience, notice.department);
  const actions = <NoticeActions notice={notice} clubSlug={clubSlug} onEdit={onEdit} onDelete={onDelete} />;

  // Anik's choice (design A of three): like the club page's board: date tile on the left, hand-drawn audience
  // chip and time on top, the text, then the actions
  return (
    <li className={`${CARD} p-4 sm:p-6 flex gap-3 sm:gap-5 hover:shadow-[0_10px_32px_rgba(43,52,185,0.08)] transition-shadow`}>
      <time dateTime={notice.created_at} className="w-12 sm:w-16 shrink-0 self-start rounded-2xl flex flex-col items-center justify-center py-2 sm:py-2.5 bg-surface-lavender text-primary">
        <span className="text-xl sm:text-2xl font-extrabold leading-none">{dhaka(notice.created_at, { day: "numeric" })}</span>
        <span className="text-[12px] font-bold uppercase tracking-wider mt-1">{dhaka(notice.created_at, { month: "short" })}</span>
      </time>
      <div className="flex-1 min-w-0 flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
          <span className={`inline-flex items-center gap-1.5 pl-1 pr-3 py-1 rounded-full text-[13px] font-semibold ${a.tint} ${a.tone}`} title={a.full}>
            <span className="w-6 h-6 rounded-full bg-surface-white flex items-center justify-center">
              <HandIcon name={a.hand} className="w-[18px] h-[18px] text-[15px]" />
            </span>
            {a.label}
          </span>
          <PostedLine notice={notice} />
        </div>
        <h2 className="text-lg font-bold text-on-surface leading-snug break-words">{notice.title}</h2>
        <p className="text-[15px] text-on-surface-variant leading-relaxed whitespace-pre-line break-words">{notice.body}</p>
        <div className="-ml-3 pt-1">{actions}</div>
      </div>
    </li>
  );
}

/** The notice as students see it on the club page (same date block, title, label and text). */
function NoticePreview({ title, body, audience, department }) {
  const now = new Date().toISOString();
  const a = audienceOf(audience, department);
  return (
    <div className="flex gap-4">
      <div className="w-14 shrink-0 rounded-2xl flex flex-col items-center justify-center py-2 bg-surface-lavender text-primary self-start">
        <span className="text-xl font-extrabold leading-none">{dhaka(now, { day: "numeric" })}</span>
        <span className="text-[11px] font-bold uppercase tracking-wider mt-1">{dhaka(now, { month: "short" })}</span>
      </div>
      <div className="flex-1 min-w-0 flex flex-col gap-2">
        <h3 className={`text-base font-bold leading-snug break-words ${title.trim() ? "text-on-surface" : "text-text-muted"}`}>
          {title.trim() || "Your title"}
        </h3>
        <div className="flex items-center gap-2 flex-wrap text-[12px] text-text-muted">
          <span className={`inline-flex items-center gap-1.5 pl-1 pr-2.5 py-0.5 rounded-full font-semibold ${a.tint} ${a.tone}`}>
            <span className="w-5 h-5 rounded-full bg-surface-white flex items-center justify-center">
              <HandIcon name={a.hand} className="w-4 h-4 text-[13px]" />
            </span>
            {a.label}
          </span>
          <span>just now</span>
        </div>
        <p className={`text-sm leading-relaxed whitespace-pre-line break-words ${body.trim() ? "text-on-surface-variant" : "text-text-muted"}`}>
          {body.trim() || "What you write appears here."}
        </p>
      </div>
    </div>
  );
}

/** New or Edit popup. `notice` = null for a new notice. */
function NoticeComposer({ notice, departments, reach, onClose, onSaved, onError }) {
  const isEdit = Boolean(notice);
  const start = useMemo(
    () => ({
      title: notice?.title || "",
      body: notice?.body || "",
      audience: notice?.audience || "followers",
      department: notice?.department || "",
    }),
    [notice]
  );
  const [form, setForm] = useState(start);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [askDiscard, setAskDiscard] = useState(false);
  const askRef = useRef(false);
  askRef.current = askDiscard;

  const dirty = form.title !== start.title || form.body !== start.body || form.audience !== start.audience || form.department !== start.department;
  const set = (key, value) => {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => ({ ...e, [key]: undefined }));
  };

  // Escape, the X, Cancel and the backdrop all come here; unsaved text asks first
  const requestClose = () => {
    if (saving || askRef.current) return;
    if (dirty) setAskDiscard(true);
    else onClose();
  };

  const audiences = [
    {
      id: "public",
      title: "Everyone",
      sees: "Anyone can read it on your club page, even without an account.",
      notifies: `Notifies your ${plural(reach.followers, "follower")} and ${plural(reach.members, "member")}.`,
    },
    {
      id: "followers",
      title: "Followers & members",
      sees: "Only students who follow your club or are members.",
      notifies: `Notifies your ${plural(reach.followers, "follower")} and ${plural(reach.members, "member")}.`,
    },
    {
      id: "members",
      title: "Members only",
      sees: "Only your approved members.",
      notifies: `Notifies your ${plural(reach.members, "member")}.`,
    },
    {
      id: "department",
      title: "One department",
      sees: "Students of the department you pick.",
      notifies: "Notifies every student in that department, even if they don't follow your club.",
    },
  ];
  const chosen = audiences.find((a) => a.id === form.audience);

  const submit = async (e) => {
    e.preventDefault();
    const next = {};
    if (!form.title.trim()) next.title = "Add a title.";
    if (!form.body.trim()) next.body = "Write what you want to tell students.";
    if (!isEdit && form.audience === "department" && !form.department) next.department = "Pick a department.";
    setErrors(next);
    if (Object.keys(next).length) return;
    setSaving(true);
    try {
      const res = isEdit
        ? await noticesAPI.update(notice.id, { title: form.title.trim(), body: form.body.trim() })
        : await noticesAPI.create({
            title: form.title.trim(),
            body: form.body.trim(),
            audience: form.audience,
            ...(form.audience === "department" ? { department: form.department } : {}),
          });
      onSaved(res.data, isEdit);
    } catch (err) {
      const data = err.response?.data || {};
      const fieldErrors = {};
      for (const key of ["title", "body", "audience", "department"]) {
        if (data[key]) fieldErrors[key] = [].concat(data[key]).join(" ");
      }
      if (Object.keys(fieldErrors).length) setErrors(fieldErrors);
      else onError(extractErrorMessage(err, "Please try again."), isEdit);
    } finally {
      setSaving(false);
    }
  };

  const inputClass = (bad) =>
    `w-full rounded-2xl bg-surface-white border px-4 text-[15px] text-on-surface placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-primary/30 transition-colors ${
      bad ? "border-rose-400" : "border-border-subtle hover:border-primary/40"
    }`;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#141733]/45 backdrop-blur-sm jv-fade-in" onClick={requestClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="notice-composer-title"
        className="w-full max-w-5xl max-h-[92vh] overflow-y-auto rounded-t-[28px] sm:rounded-[28px] bg-surface-white shadow-[0_30px_70px_-20px_rgba(20,23,51,0.45)] jv-pop-in"
        onClick={(e) => e.stopPropagation()}
      >
        <DialogA11y onClose={requestClose} />
        <form onSubmit={submit} noValidate>
          <div className="flex items-start justify-between gap-4 px-6 sm:px-8 pt-6 sm:pt-7 pb-4 border-b border-border-subtle">
            <div className="flex items-center gap-3">
              <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${WHITE_TILE} text-primary-container`}>
                <HandIcon name={isEdit ? "edit" : "campaign"} className="w-8 h-8 text-[24px]" />
              </div>
              <div>
                <h2 id="notice-composer-title" className="text-xl font-bold text-on-surface">
                  {isEdit ? "Edit notice" : "New notice"}
                </h2>
                <p className="text-[14px] text-text-muted">
                  {isEdit ? "Fix the title or text. Students won't be notified again." : "It goes live straight away."}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={requestClose}
              aria-label="Close"
              className="w-10 h-10 shrink-0 rounded-full flex items-center justify-center text-text-muted hover:text-primary hover:bg-surface-lavender transition-colors"
            >
              <span className="material-symbols-outlined">close</span>
            </button>
          </div>

          <div className="grid lg:grid-cols-[minmax(0,1fr)_340px] gap-6 lg:gap-8 px-6 sm:px-8 py-6">
            <div className="flex flex-col gap-5 min-w-0">
              {/* Title */}
              <div>
                <div className="flex items-baseline justify-between mb-1.5">
                  <label htmlFor="notice-title" className="text-[14px] font-semibold text-on-surface">
                    Title
                  </label>
                  <span className={`text-[12px] ${form.title.length > TITLE_MAX ? "text-rose-600" : "text-text-muted"}`}>
                    {form.title.length} / {TITLE_MAX}
                  </span>
                </div>
                <input
                  id="notice-title"
                  value={form.title}
                  maxLength={TITLE_MAX}
                  onChange={(e) => set("title", e.target.value)}
                  placeholder="e.g. Lab open for members this week"
                  className={`${inputClass(errors.title)} h-12`}
                />
                {errors.title && <p className="mt-1.5 text-[13px] text-rose-600">{errors.title}</p>}
              </div>

              {/* Audience */}
              <div>
                <p className="text-[14px] font-semibold text-on-surface mb-1.5">Who is it for?</p>
                {isEdit ? (
                  <div className="flex items-start gap-3 p-4 rounded-2xl bg-surface-lavender/60 border border-border-subtle">
                    <span className="material-symbols-outlined text-[20px] text-primary">lock</span>
                    <div>
                      <p className="text-[14px] font-semibold text-on-surface">
                        {notice.audience === "department" ? `${notice.department} students` : audienceOf(notice.audience).label}
                      </p>
                      <p className="text-[13px] text-text-muted">Who a notice is for can&apos;t be changed after it&apos;s posted.</p>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="grid sm:grid-cols-2 gap-2.5" role="radiogroup" aria-label="Who is it for?">
                      {audiences.map((a) => {
                        const on = form.audience === a.id;
                        return (
                          <button
                            key={a.id}
                            type="button"
                            role="radio"
                            aria-checked={on}
                            onClick={() => set("audience", a.id)}
                            className={`text-left p-4 rounded-2xl border-2 transition-colors flex gap-3 ${
                              on ? "border-primary bg-primary/[0.04] hover:bg-primary/[0.07]" : "border-border-subtle hover:border-primary/40 hover:bg-surface-lavender/50"
                            }`}
                          >
                            <span className={`w-10 h-10 shrink-0 rounded-xl flex items-center justify-center ${WHITE_TILE} ${audienceOf(a.id).tone}`}>
                              <HandIcon name={audienceOf(a.id).hand} className="w-7 h-7 text-[20px]" />
                            </span>
                            <span className="min-w-0">
                              <span className="block text-[14px] font-bold text-on-surface">{a.title}</span>
                              <span className="block text-[13px] text-text-muted leading-snug mt-0.5">{a.sees}</span>
                            </span>
                          </button>
                        );
                      })}
                    </div>
                    <p className="mt-2.5 flex items-start gap-2 text-[13px] text-on-surface-variant">
                      <span className="material-symbols-outlined text-[18px] text-primary">notifications</span>
                      {chosen.notifies}
                    </p>
                    {form.audience === "department" && (
                      <div className="mt-3">
                        <label htmlFor="notice-department" className="sr-only">
                          Department
                        </label>
                        <select
                          id="notice-department"
                          value={form.department}
                          onChange={(e) => set("department", e.target.value)}
                          className={`${inputClass(errors.department)} h-12 cursor-pointer`}
                        >
                          <option value="">Pick a department…</option>
                          {departments.map((d) => (
                            <option key={d} value={d}>
                              {d}
                            </option>
                          ))}
                        </select>
                        {errors.department && <p className="mt-1.5 text-[13px] text-rose-600">{errors.department}</p>}
                      </div>
                    )}
                    {errors.audience && <p className="mt-1.5 text-[13px] text-rose-600">{errors.audience}</p>}
                  </>
                )}
              </div>

              {/* Text */}
              <div>
                <label htmlFor="notice-body" className="block text-[14px] font-semibold text-on-surface mb-1.5">
                  Text
                </label>
                <textarea
                  id="notice-body"
                  rows={6}
                  value={form.body}
                  onChange={(e) => set("body", e.target.value)}
                  placeholder="What should students know? Add the time, place and anything they need to bring."
                  className={`${inputClass(errors.body)} py-3 resize-y leading-relaxed`}
                />
                {errors.body && <p className="mt-1.5 text-[13px] text-rose-600">{errors.body}</p>}
              </div>
            </div>

            {/* Live preview */}
            <aside className="flex flex-col gap-3">
              <p className="text-[12px] uppercase tracking-wider font-bold text-text-muted">Preview on your club page</p>
              <div className="p-5 rounded-3xl bg-surface-lavender/30 border border-border-subtle">
                <NoticePreview title={form.title} body={form.body} audience={form.audience} department={form.department} />
              </div>
            </aside>
          </div>

          <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-3 px-6 sm:px-8 py-5 border-t border-border-subtle bg-surface-lavender/20">
            <p className="text-[13px] text-text-muted">{dirty ? "Unsaved changes" : " "}</p>
            <div className="flex gap-2 justify-end">
              <button
                type="button"
                onClick={requestClose}
                disabled={saving}
                className="h-11 px-5 rounded-full bg-surface-lavender text-on-surface text-[14px] font-semibold hover:bg-surface-variant transition-colors disabled:opacity-60"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving || (isEdit && !dirty)}
                className="inline-flex items-center gap-1.5 h-11 px-6 rounded-full bg-primary text-white text-[14px] font-bold hover:bg-primary-hover transition-colors disabled:opacity-60"
              >
                <span className="material-symbols-outlined text-[18px]">{isEdit ? "save" : "send"}</span>
                {saving ? "Saving…" : isEdit ? "Save changes" : "Post notice"}
              </button>
            </div>
          </div>
        </form>
      </div>

      {askDiscard && (
        <div onClick={(e) => e.stopPropagation()}>
          <ConfirmDialog
            icon="warning"
            title={isEdit ? "Discard your changes?" : "Discard this notice?"}
            body={isEdit ? "The notice stays as it was." : "What you wrote will be lost."}
            confirmLabel={isEdit ? "Discard changes" : "Discard"}
            cancelLabel="Keep writing"
            onConfirm={onClose}
            onCancel={() => setAskDiscard(false)}
          />
        </div>
      )}
    </div>
  );
}

export default function OperatorNotices() {
  const { user } = useAuth();
  const clubSlug = user?.club?.slug;

  const [notices, setNotices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [departments, setDepartments] = useState([]);
  const [reach, setReach] = useState({ followers: 0, members: 0 });

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [shownCount, setShownCount] = useState(PAGE_SIZE);
  const [sortOrder, setSortOrder] = useState("newest"); // "newest" | "oldest"

  const [composer, setComposer] = useState(null); // { notice } — notice null for New
  const [deleting, setDeleting] = useState(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [toast, setToast] = useState(null);
  const closeToast = useCallback(() => setToast(null), []);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const list = await fetchAllPages("/api/notices/", { mine: true });
      setNotices(list);
    } catch (err) {
      setError(
        err.response?.status === 403
          ? "Only a club's operator can manage its notices."
          : extractErrorMessage(err, "Please check your connection and try again.")
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // Departments for the "One department" choice, and follower / member counts for the reach lines
  useEffect(() => {
    authAPI
      .getDepartments()
      .then((res) => setDepartments(Array.isArray(res.data?.departments) ? res.data.departments : []))
      .catch(() => setDepartments([]));
    if (clubSlug) {
      clubsAPI
        .getBySlug(clubSlug)
        .then((res) => setReach({ followers: res.data?.follower_count || 0, members: res.data?.member_count || 0 }))
        .catch(() => {});
    }
  }, [clubSlug]);

  const counts = useMemo(() => {
    const c = { all: notices.length, public: 0, followers: 0, members: 0, department: 0 };
    for (const n of notices) if (c[n.audience] !== undefined) c[n.audience] += 1;
    return c;
  }, [notices]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = notices.filter((n) => {
      if (filter !== "all" && n.audience !== filter) return false;
      if (!q) return true;
      return [n.title, n.body, n.department].some((v) => (v || "").toLowerCase().includes(q));
    });
    const time = (n) => new Date(n.created_at).getTime();
    return list.sort((x, y) => (sortOrder === "newest" ? time(y) - time(x) : time(x) - time(y)));
  }, [notices, search, filter, sortOrder]);
  useEffect(() => setShownCount(PAGE_SIZE), [search, filter, sortOrder]);
  const shown = filtered.slice(0, shownCount);

  const handleSaved = (saved, isEdit) => {
    setComposer(null);
    if (isEdit) {
      setNotices((prev) => prev.map((n) => (n.id === saved.id ? saved : n)));
      setToast({ type: "success", title: "Notice updated", message: `"${saved.title}" now shows the new text.` });
    } else {
      setNotices((prev) => [saved, ...prev]);
      const who =
        saved.audience === "members"
          ? "your members"
          : saved.audience === "department"
            ? `${saved.department} students`
            : "your followers and members";
      setToast({ type: "success", title: "Notice posted", message: `It's on your club page and ${who} were notified.` });
    }
  };

  const confirmDelete = async () => {
    setDeleteBusy(true);
    try {
      await noticesAPI.delete(deleting.id);
      setNotices((prev) => prev.filter((n) => n.id !== deleting.id));
      setToast({ type: "info", title: "Notice deleted", message: `"${deleting.title}" is gone from your club page.` });
      setDeleting(null);
    } catch (err) {
      setToast({ type: "error", title: "Couldn't delete the notice", message: extractErrorMessage(err, "Please try again.") });
      setDeleting(null);
    } finally {
      setDeleteBusy(false);
    }
  };

  const chipClass = (on) =>
    `inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full text-[13px] font-semibold transition-colors ${
      on
        ? "bg-primary text-white hover:bg-primary-hover"
        : "bg-surface-white border border-border-subtle text-on-surface-variant hover:text-primary hover:bg-surface-lavender"
    }`;

  const latest = notices[0]?.created_at;

  return (
    <div className="min-h-screen bg-surface-lavender/30 text-on-surface flex flex-col font-sans">
      <Navbar />

      <main className="flex-1 w-full max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 pt-24 pb-16">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl sm:text-[34px] font-extrabold tracking-tight text-on-surface">Notices</h1>
            <p className="text-[15px] text-text-muted mt-1">
              Post news for everyone, your followers, your members or one department.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setComposer({ notice: null })}
            className="inline-flex items-center justify-center gap-1.5 h-11 px-5 rounded-full bg-primary text-white text-[14px] font-bold shadow-sm hover:bg-primary-hover hover:shadow-md transition-all self-start sm:self-auto"
          >
            <span className="material-symbols-outlined text-[20px]">add</span>
            New notice
          </button>
        </div>

        {loading ? (
          <div className={`${CARD} p-10`}>
            <LoadingState message="Loading your notices…" />
          </div>
        ) : error ? (
          <div className={`${CARD} max-w-xl mx-auto p-8 sm:p-10 text-center flex flex-col items-center gap-3`}>
            <div className={`w-16 h-16 rounded-2xl flex items-center justify-center ${WHITE_TILE} text-rose-500`}>
              <HandIcon name="cloud_off" className="w-10 h-10 text-[28px]" />
            </div>
            <h2 className="text-xl font-bold text-on-surface">Couldn&apos;t load your notices</h2>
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
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-6 mb-8">
              <StatCard
                icon="campaign"
                iconClass="text-primary-container"
                label="Notices"
                value={counts.all}
                caption={latest ? `Latest ${shortDate(latest)}` : "None posted yet"}
              />
              <StatCard icon="travel_explore" iconClass="text-emerald-600" label="Everyone" value={counts.public} caption="Anyone can read them" />
              <StatCard
                icon="groups"
                iconClass="text-blue-600"
                label="Followers & members"
                value={counts.followers + counts.members}
                caption={`Followers ${counts.followers} · Members only ${counts.members}`}
              />
              <StatCard icon="school" iconClass="text-amber-500" label="Department" value={counts.department} caption="For one department" />
            </div>

            {/* Search and chips */}
            <div className="flex flex-col lg:flex-row lg:items-center gap-3 mb-5">
              <label className="relative flex-1 lg:max-w-md">
                <span className="sr-only">Search notices</span>
                <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-[20px] text-text-muted pointer-events-none">search</span>
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search by title, text or department"
                  className="w-full h-11 pl-11 pr-4 rounded-full bg-surface-white border border-border-subtle text-[14px] focus:outline-none focus:ring-2 focus:ring-primary/30 hover:border-primary/40 transition-colors"
                />
              </label>
              <div className="flex flex-wrap gap-2 lg:ml-auto" role="group" aria-label="Show">
                {FILTERS.map((f) => (
                  <button key={f.id} type="button" aria-pressed={filter === f.id} onClick={() => setFilter(f.id)} className={chipClass(filter === f.id)}>
                    {f.label}
                    <span className={filter === f.id ? "text-white/80" : "text-text-muted"}>{counts[f.id]}</span>
                  </button>
                ))}
              </div>
              <label className="flex items-center gap-2 h-11 pl-4 pr-3 rounded-full bg-surface-white border border-border-subtle text-[13px] text-text-muted hover:border-primary/40 transition-colors self-start lg:self-auto">
                Sort
                <select
                  value={sortOrder}
                  onChange={(e) => setSortOrder(e.target.value)}
                  aria-label="Sort notices"
                  className="h-9 bg-transparent text-on-surface font-semibold text-[13px] focus:outline-none cursor-pointer"
                >
                  <option value="newest">Newest first</option>
                  <option value="oldest">Oldest first</option>
                </select>
              </label>
            </div>

            {/* List */}
            {notices.length === 0 ? (
              <div className={`${CARD} p-10 sm:p-14 text-center flex flex-col items-center gap-3`}>
                <div className={`w-16 h-16 rounded-2xl flex items-center justify-center ${WHITE_TILE} text-primary-container`}>
                  <HandIcon name="campaign" className="w-10 h-10 text-[28px]" />
                </div>
                <h2 className="text-lg font-bold text-on-surface">No notices yet</h2>
                <p className="text-[14px] text-text-muted max-w-md">Post your first notice to tell students about lab hours, deadlines or news.</p>
                <button type="button" onClick={() => setComposer({ notice: null })} className={`${PILL} mt-1`}>
                  <span className="material-symbols-outlined text-[18px]">add</span>
                  New notice
                </button>
              </div>
            ) : filtered.length === 0 ? (
              <div className={`${CARD} p-10 text-center flex flex-col items-center gap-3`}>
                <p className="text-[15px] text-text-muted">No notices match.</p>
                <button
                  type="button"
                  onClick={() => {
                    setSearch("");
                    setFilter("all");
                  }}
                  className={PILL}
                >
                  Show all notices
                </button>
              </div>
            ) : (
              <ul className="flex flex-col gap-4">
                {shown.map((n) => (
                  <NoticeCard
                    key={n.id}
                    notice={n}
                    clubSlug={clubSlug}
                    onEdit={() => setComposer({ notice: n })}
                    onDelete={() => setDeleting(n)}
                  />
                ))}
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

      {composer && (
        <NoticeComposer
          notice={composer.notice}
          departments={departments}
          reach={reach}
          onClose={() => setComposer(null)}
          onSaved={handleSaved}
          onError={(message, isEdit) =>
            setToast({ type: "error", title: isEdit ? "Notice not saved" : "Notice not posted", message })
          }
        />
      )}

      {deleting && (
        <ConfirmDialog
          icon="delete"
          title="Delete this notice?"
          body={`"${deleting.title}" will be removed from your club page, along with the notifications students got about it. This can't be undone.`}
          confirmLabel="Delete notice"
          cancelLabel="Keep it"
          busy={deleteBusy}
          onConfirm={confirmDelete}
          onCancel={() => setDeleting(null)}
        />
      )}

      {toast && <Toast key={`${toast.title}${toast.message}`} type={toast.type} title={toast.title} message={toast.message} onClose={closeToast} />}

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
