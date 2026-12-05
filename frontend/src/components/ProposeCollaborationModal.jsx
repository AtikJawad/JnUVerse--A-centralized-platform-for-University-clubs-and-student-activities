import { useState, useEffect, useMemo, useRef } from "react";
import PropTypes from "prop-types";
import { collaborationsAPI, extractErrorMessage } from "../services/api";
import ClubLogo from "./ClubLogo";
import HandIcon from "./HandIcon";
import ConfirmDialog from "./ConfirmDialog";
import DialogA11y from "./DialogA11y";
import { WHITE_TILE } from "../utils/iconTile";

/**
 * ProposeCollaborationModal — ask another club to team up (walkthrough screen 26, Anik's choices)
 *
 * Pick the club from logo cards (a club with a request already waiting either way is shown but can't be picked:
 * the backend allows one waiting request per pair), a title, optional details, and optionally one of your own
 * published events that hasn't ended. Closing with typed text asks "Discard this request?".
 * POST /api/collaborations/ { target_club: slug, title, description?, event? }; the other club's operator is told.
 *
 * Props: clubs (all clubs, with logos), myClubSlug, waitingWith (Set of club slugs with a waiting request),
 * events (your upcoming published events), onClose, onSent(created).
 */

const TITLE_MAX = 200;

const initials = (name = "") =>
  name
    .split(/\s+/)
    .filter((w) => /^[A-Za-z]/.test(w) && !["and", "of", "the", "&"].includes(w.toLowerCase()))
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join("");

const eventDay = (iso) =>
  iso ? new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Dhaka", weekday: "short", month: "short", day: "numeric" }).format(new Date(iso)) : "";

export default function ProposeCollaborationModal({ clubs, myClubSlug, waitingWith, events, onClose, onSent }) {
  const [club, setClub] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [eventId, setEventId] = useState("");
  const [search, setSearch] = useState("");
  const [errors, setErrors] = useState({});
  const [sending, setSending] = useState(false);
  const [askDiscard, setAskDiscard] = useState(false);
  const askRef = useRef(false);
  askRef.current = askDiscard;

  const others = useMemo(() => clubs.filter((c) => c.slug !== myClubSlug), [clubs, myClubSlug]);
  const shown = useMemo(() => {
    const q = search.trim().toLowerCase();
    return q ? others.filter((c) => c.name.toLowerCase().includes(q)) : others;
  }, [others, search]);
  const chosen = others.find((c) => c.slug === club);

  const dirty = Boolean(club || title || description || eventId);
  const requestClose = () => {
    if (sending || askRef.current) return;
    if (dirty) setAskDiscard(true);
    else onClose();
  };

  useEffect(() => setErrors((e) => ({ ...e, target_club: undefined })), [club]);

  const submit = async (e) => {
    e.preventDefault();
    const next = {};
    if (!club) next.target_club = "Pick a club.";
    if (!title.trim()) next.title = "Add a title.";
    setErrors(next);
    if (Object.keys(next).length) return;
    setSending(true);
    try {
      const res = await collaborationsAPI.create({
        target_club: club,
        title: title.trim(),
        ...(description.trim() ? { description: description.trim() } : {}),
        ...(eventId ? { event: eventId } : {}),
      });
      onSent(res.data);
    } catch (err) {
      const data = err.response?.data || {};
      if (err.response?.status === 409) {
        setErrors({ target_club: `A request with ${chosen?.name || "this club"} is already waiting for an answer.` });
      } else if (err.response?.status === 400 && typeof data === "object") {
        const fieldErrors = {};
        for (const key of ["target_club", "title", "description", "event"]) {
          if (data[key]) fieldErrors[key] = [].concat(data[key]).join(" ");
        }
        setErrors(Object.keys(fieldErrors).length ? fieldErrors : { form: extractErrorMessage(err, "Please try again.") });
      } else {
        setErrors({ form: extractErrorMessage(err, "Please try again.") });
      }
    } finally {
      setSending(false);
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
        aria-labelledby="propose-title"
        className="w-full max-w-3xl max-h-[92vh] overflow-y-auto rounded-t-[28px] sm:rounded-[28px] bg-surface-white shadow-[0_30px_70px_-20px_rgba(20,23,51,0.45)] jv-pop-in"
        onClick={(e) => e.stopPropagation()}
      >
        <DialogA11y onClose={requestClose} />
        <form onSubmit={submit} noValidate>
          <div className="flex items-start justify-between gap-4 px-6 sm:px-8 pt-6 sm:pt-7 pb-4 border-b border-border-subtle">
            <div className="flex items-center gap-3">
              <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${WHITE_TILE} text-primary-container`}>
                <HandIcon name="handshake" className="w-8 h-8 text-[24px]" />
              </div>
              <div>
                <h2 id="propose-title" className="text-xl font-bold text-on-surface">
                  Propose a collaboration
                </h2>
                <p className="text-[14px] text-text-muted">Their club&apos;s operator is told and can accept or decline.</p>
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

          <div className="px-6 sm:px-8 py-6 flex flex-col gap-5">
            {/* Club */}
            <div>
              <div className="flex flex-wrap items-baseline justify-between gap-2 mb-2">
                <p className="text-[14px] font-semibold text-on-surface">Which club?</p>
                {others.length > 6 && (
                  <input
                    type="search"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search clubs"
                    aria-label="Search clubs"
                    className="h-9 px-4 rounded-full bg-surface-lavender/40 border border-border-subtle text-[13px] focus:outline-none focus:ring-2 focus:ring-primary/30"
                  />
                )}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5" role="radiogroup" aria-label="Which club?">
                {shown.map((c) => {
                  const on = club === c.slug;
                  const waiting = waitingWith.has(c.slug);
                  return (
                    <button
                      key={c.slug}
                      type="button"
                      role="radio"
                      aria-checked={on}
                      disabled={waiting}
                      onClick={() => setClub(c.slug)}
                      className={`text-left p-3 rounded-2xl border-2 flex items-center gap-3 transition-colors ${
                        waiting
                          ? "border-border-subtle opacity-60 cursor-not-allowed"
                          : on
                            ? "border-primary bg-primary/[0.04] hover:bg-primary/[0.07]"
                            : "border-border-subtle hover:border-primary/40 hover:bg-surface-lavender/50"
                      }`}
                    >
                      <ClubLogo src={c.logo} name={c.name} className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 font-bold text-[14px] text-primary ${WHITE_TILE}`}>
                        {initials(c.name)}
                      </ClubLogo>
                      <span className="min-w-0">
                        <span className="block text-[14px] font-bold text-on-surface">{c.name}</span>
                        <span className="block text-[13px] text-text-muted">
                          {waiting ? "A request is already waiting" : `${c.member_count ?? 0} members · ${c.follower_count ?? 0} followers`}
                        </span>
                      </span>
                      {on && <span className="material-symbols-outlined text-primary ml-auto">check_circle</span>}
                    </button>
                  );
                })}
                {shown.length === 0 && <p className="text-[14px] text-text-muted">No clubs match.</p>}
              </div>
              {errors.target_club && <p className="mt-2 text-[13px] text-rose-600">{errors.target_club}</p>}
            </div>

            {/* Title */}
            <div>
              <div className="flex items-baseline justify-between mb-1.5">
                <label htmlFor="propose-name" className="text-[14px] font-semibold text-on-surface">
                  What do you want to do together?
                </label>
                <span className="text-[12px] text-text-muted">
                  {title.length} / {TITLE_MAX}
                </span>
              </div>
              <input
                id="propose-name"
                value={title}
                maxLength={TITLE_MAX}
                onChange={(e) => {
                  setTitle(e.target.value);
                  setErrors((x) => ({ ...x, title: undefined }));
                }}
                placeholder="e.g. Joint robot show at the Green Week"
                className={`${inputClass(errors.title)} h-12`}
              />
              {errors.title && <p className="mt-1.5 text-[13px] text-rose-600">{errors.title}</p>}
            </div>

            {/* Details */}
            <div>
              <label htmlFor="propose-details" className="block text-[14px] font-semibold text-on-surface mb-1.5">
                Details <span className="font-normal text-text-muted">(optional)</span>
              </label>
              <textarea
                id="propose-details"
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="What each club would do, when and where."
                className={`${inputClass(errors.description)} py-3 resize-y leading-relaxed`}
              />
              {errors.description && <p className="mt-1.5 text-[13px] text-rose-600">{errors.description}</p>}
            </div>

            {/* Event */}
            <div>
              <label htmlFor="propose-event" className="block text-[14px] font-semibold text-on-surface mb-1.5">
                Link one of your events <span className="font-normal text-text-muted">(optional)</span>
              </label>
              <select
                id="propose-event"
                value={eventId}
                onChange={(e) => setEventId(e.target.value)}
                className={`${inputClass(errors.event)} h-12 cursor-pointer`}
              >
                <option value="">No event</option>
                {events.map((ev) => (
                  <option key={ev.id} value={ev.id}>
                    {ev.title} · {eventDay(ev.starts_at)}
                  </option>
                ))}
              </select>
              <p className="mt-1.5 text-[13px] text-text-muted">
                {events.length ? "Only your published events that haven't ended can be linked." : "You have no published upcoming events to link."}
              </p>
              {errors.event && <p className="mt-1.5 text-[13px] text-rose-600">{errors.event}</p>}
            </div>

            {errors.form && <p className="text-[14px] text-rose-600">{errors.form}</p>}
          </div>

          <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-3 px-6 sm:px-8 py-5 border-t border-border-subtle bg-surface-lavender/20">
            <p className="text-[13px] text-text-muted">{chosen ? `To ${chosen.name}` : " "}</p>
            <div className="flex gap-2 justify-end">
              <button
                type="button"
                onClick={requestClose}
                disabled={sending}
                className="h-11 px-5 rounded-full bg-surface-lavender text-on-surface text-[14px] font-semibold hover:bg-surface-variant transition-colors disabled:opacity-60"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={sending}
                className="inline-flex items-center gap-1.5 h-11 px-6 rounded-full bg-primary text-white text-[14px] font-bold hover:bg-primary-hover transition-colors disabled:opacity-60"
              >
                <span className="material-symbols-outlined text-[18px]">send</span>
                {sending ? "Sending…" : "Send request"}
              </button>
            </div>
          </div>
        </form>
      </div>

      {askDiscard && (
        <div onClick={(e) => e.stopPropagation()}>
          <ConfirmDialog
            icon="warning"
            title="Discard this request?"
            body="What you wrote will be lost."
            confirmLabel="Discard"
            cancelLabel="Keep writing"
            onConfirm={onClose}
            onCancel={() => setAskDiscard(false)}
          />
        </div>
      )}
    </div>
  );
}

ProposeCollaborationModal.propTypes = {
  clubs: PropTypes.array.isRequired,
  myClubSlug: PropTypes.string,
  waitingWith: PropTypes.instanceOf(Set).isRequired,
  events: PropTypes.array.isRequired,
  onClose: PropTypes.func.isRequired,
  onSent: PropTypes.func.isRequired,
};
