import { useState, useEffect, useCallback, useMemo } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import Navbar from "../components/Navbar";
import { eventsAPI, extractErrorMessage } from "../services/api";
import LoadingState from "../components/LoadingState";
import Input from "../components/Input";
import ImageUploadField from "../components/ImageUploadField";
import ConfirmDialog from "../components/ConfirmDialog";
import { bannerStyle } from "../utils/banner";

const BANNER_MAX_BYTES = 5 * 1024 * 1024;

/**
 * Converts ISO 8601 timestamp to HTML datetime-local format "YYYY-MM-DDTHH:mm"
 * in Asia/Dhaka wall-clock time (no manual hour maths, no browser time zone).
 */
export function isoToDhakaInput(isoString) {
  if (!isoString) return "";
  const date = new Date(isoString);
  if (isNaN(date.getTime())) return "";
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Dhaka",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const get = (type) => parts.find((p) => p.type === type)?.value;
  return `${get("year")}-${get("month")}-${get("day")}T${get("hour")}:${get("minute")}`;
}

/** HTML datetime-local "YYYY-MM-DDTHH:mm" → ISO 8601 with the +06:00 Dhaka offset. */
export function dhakaInputToIso(inputValue) {
  if (!inputValue) return "";
  return `${inputValue.slice(0, 16)}:00+06:00`;
}

const dhaka = (iso, options) => new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Dhaka", ...options }).format(new Date(iso));

/** Preview date line, the same words as Manage events: "Mon, Dec 7, 2026 · 4:00 – 7:00 PM" */
function previewSchedule(startsAtInput, endsAtInput) {
  if (!startsAtInput) return "Date to be announced";
  const start = dhakaInputToIso(startsAtInput);
  if (isNaN(new Date(start).getTime())) return "Date to be announced";
  const day = (iso) => dhaka(iso, { weekday: "short", month: "short", day: "numeric", year: "numeric" });
  const time = (iso) => dhaka(iso, { hour: "numeric", minute: "2-digit", hour12: true });
  const end = endsAtInput ? dhakaInputToIso(endsAtInput) : "";
  if (!end || isNaN(new Date(end).getTime())) return `${day(start)} · ${time(start)}`;
  if (day(start) === day(end)) {
    const a = time(start);
    const b = time(end);
    return `${day(start)} · ${a.slice(-2) === b.slice(-2) ? a.slice(0, -3) : a} – ${b}`;
  }
  return `${day(start)}, ${time(start)} – ${day(end)}, ${time(end)}`;
}

/** The start time plus some hours, as a datetime-local value (Dhaka time) */
function addHours(startsAtInput, hours) {
  const t = new Date(dhakaInputToIso(startsAtInput)).getTime();
  return isNaN(t) ? "" : isoToDhakaInput(new Date(t + hours * 3600 * 1000).toISOString());
}

const LENGTHS = [
  { label: "1 hour", hours: 1 },
  { label: "2 hours", hours: 2 },
  { label: "3 hours", hours: 3 },
  { label: "All day", allDay: true }, // 9:00 AM – 5:00 PM on the start day
];

/**
 * OperatorEventForm — new event and edit event for club operators (walkthrough screen 23, Anik's choices)
 *
 * Plain words (Details, Photo, When and where, Seats; times are Dhaka time), one line on when the photo
 * saves, an "Unsaved changes" note with a check before leaving, quick length buttons, a preview that looks
 * like the students' event card, Save and publish for new events and drafts, and back to Manage events
 * with a toast after saving.
 */
export default function OperatorEventForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const isEditMode = Boolean(id);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [venue, setVenue] = useState("");
  const [startsAt, setStartsAt] = useState("");
  const [endsAt, setEndsAt] = useState("");
  const [capacity, setCapacity] = useState("");
  const [unlimitedCapacity, setUnlimitedCapacity] = useState(true);
  const [saved, setSaved] = useState(null); // what was last loaded or saved, for "Unsaved changes"

  const [existingEvent, setExistingEvent] = useState(null);
  const [originalStartsAt, setOriginalStartsAt] = useState("");
  const [loadingEvent, setLoadingEvent] = useState(isEditMode);
  const [submitting, setSubmitting] = useState(false);
  const [confirmPublish, setConfirmPublish] = useState(false);
  const [discardOpen, setDiscardOpen] = useState(false);

  // New event: the photo is held here and uploaded right after the draft is created
  const [pendingBanner, setPendingBanner] = useState(null);
  const [pendingBannerUrl, setPendingBannerUrl] = useState(null);
  useEffect(() => {
    if (!pendingBanner) {
      setPendingBannerUrl(null);
      return undefined;
    }
    const url = URL.createObjectURL(pendingBanner);
    setPendingBannerUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [pendingBanner]);

  const [fieldErrors, setFieldErrors] = useState({});
  const [generalError, setGeneralError] = useState("");

  const isReadOnly = useMemo(() => {
    if (!isEditMode || !existingEvent) return false;
    return (
      existingEvent.status === "cancelled" ||
      Boolean(existingEvent.is_completed) ||
      Boolean(existingEvent.ends_at && new Date(existingEvent.ends_at) <= new Date())
    );
  }, [isEditMode, existingEvent]);
  const readOnlyReason =
    isReadOnly && existingEvent?.status === "cancelled"
      ? "This event was cancelled, so it can't be edited."
      : isReadOnly
      ? "This event has ended, so it can't be edited."
      : "";
  const canPublish = !isEditMode || existingEvent?.status === "draft";

  const snapshot = (v) => JSON.stringify(v);
  const current = { title, description, venue, startsAt, endsAt, capacity, unlimitedCapacity, banner: Boolean(pendingBanner) };
  const dirty = !isReadOnly && saved !== null && snapshot(current) !== saved;

  // new event: the empty form is the starting point
  useEffect(() => {
    if (!isEditMode)
      setSaved(snapshot({ title: "", description: "", venue: "", startsAt: "", endsAt: "", capacity: "", unlimitedCapacity: true, banner: false }));
  }, [isEditMode]);

  // warn before closing the tab with unsaved edits
  useEffect(() => {
    if (!dirty) return undefined;
    const warn = (e) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const fetchEvent = useCallback(async () => {
    if (!id) return;
    setLoadingEvent(true);
    setGeneralError("");
    try {
      const { data } = await eventsAPI.getById(id);
      setExistingEvent(data);
      const values = {
        title: data.title || "",
        description: data.description || "",
        venue: data.venue || "",
        startsAt: isoToDhakaInput(data.starts_at),
        endsAt: isoToDhakaInput(data.ends_at),
        capacity: data.capacity === null || data.capacity === undefined ? "" : String(data.capacity),
        unlimitedCapacity: data.capacity === null || data.capacity === undefined,
        banner: false,
      };
      setTitle(values.title);
      setDescription(values.description);
      setVenue(values.venue);
      setOriginalStartsAt(data.starts_at || "");
      setStartsAt(values.startsAt);
      setEndsAt(values.endsAt);
      setCapacity(values.capacity);
      setUnlimitedCapacity(values.unlimitedCapacity);
      setSaved(snapshot(values));
    } catch (err) {
      setGeneralError(
        err.response?.status === 404
          ? "This event doesn't exist, or it isn't one of your club's events."
          : err.response?.status === 403
          ? "Only this club's operator can edit this event."
          : extractErrorMessage(err, "Failed to load the event.")
      );
    } finally {
      setLoadingEvent(false);
    }
  }, [id]);

  useEffect(() => {
    if (isEditMode) fetchEvent();
  }, [isEditMode, fetchEvent]);

  const bannerPreviewUrl = isEditMode ? existingEvent?.banner || null : pendingBannerUrl;

  // Edit: PUT/DELETE /api/events/:id/banner/ straight away; new event: keep the file for after the draft is created
  const handleBannerUpload = async (file) => {
    if (!isEditMode) {
      setPendingBanner(file);
      return;
    }
    const res = await eventsAPI.uploadBanner(id, file);
    setExistingEvent(res.data);
  };
  const handleBannerRemove = async () => {
    if (!isEditMode) {
      setPendingBanner(null);
      return;
    }
    await eventsAPI.deleteBanner(id);
    setExistingEvent((prev) => (prev ? { ...prev, banner: null } : prev));
  };

  const validateForm = () => {
    const errors = {};
    if (!title.trim()) errors.title = "Give the event a title.";
    else if (title.trim().length > 200) errors.title = "The title can be at most 200 characters.";
    if (!venue.trim()) errors.venue = "Say where the event takes place.";
    else if (venue.trim().length > 200) errors.venue = "The place can be at most 200 characters.";
    if (!startsAt) errors.starts_at = "Choose when it starts.";
    if (!endsAt) errors.ends_at = "Choose when it ends.";
    if (startsAt && endsAt) {
      const start = new Date(dhakaInputToIso(startsAt));
      const end = new Date(dhakaInputToIso(endsAt));
      // a new event must start in the future; when editing, only if the start was changed
      const startChanged = !isEditMode || (originalStartsAt && isoToDhakaInput(originalStartsAt) !== startsAt);
      if (startChanged && start <= new Date()) errors.starts_at = "The start must be in the future.";
      if (end <= start) errors.ends_at = "The end must be after the start.";
    }
    if (!unlimitedCapacity) {
      const num = Number(capacity.trim());
      if (!capacity.trim() || !Number.isInteger(num) || num < 1) errors.capacity = "Enter the number of seats (1 or more).";
      else if (isEditMode && existingEvent?.registered_count && num < existingEvent.registered_count)
        errors.capacity = `${existingEvent.registered_count} students have registered, so you need at least that many seats.`;
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const showServerErrors = (err) => {
    if (err.response?.status === 409) {
      setGeneralError(err.response.data?.detail || "Cancelled or ended events can't be edited.");
    } else if (err.response?.status === 400 && typeof err.response.data === "object") {
      const errors = {};
      let detail = "";
      Object.entries(err.response.data).forEach(([key, val]) => {
        const text = Array.isArray(val) ? val.join(" ") : String(val);
        if (key === "detail" || key === "non_field_errors") detail = text;
        else errors[key] = text;
      });
      setFieldErrors(errors);
      setGeneralError(detail || (Object.keys(errors).length ? "Please check the highlighted fields." : ""));
    } else if (err.response?.status === 403) {
      setGeneralError("Only this club's operator can manage this event.");
    } else {
      setGeneralError(extractErrorMessage(err, "Failed to save the event."));
    }
  };

  /** Save (and optionally publish), then go back to Manage events with a toast. */
  const save = async ({ publish = false } = {}) => {
    setGeneralError("");
    setSubmitting(true);
    let savedEvent = null;
    try {
      const payload = {
        title: title.trim(),
        description: description.trim(),
        venue: venue.trim(),
        starts_at: dhakaInputToIso(startsAt),
        ends_at: dhakaInputToIso(endsAt),
        capacity: unlimitedCapacity ? null : parseInt(capacity.trim(), 10),
      };
      savedEvent = isEditMode ? (await eventsAPI.update(id, payload)).data : (await eventsAPI.create(payload)).data;
      let bannerNote = "";
      if (!isEditMode && pendingBanner) {
        try {
          await eventsAPI.uploadBanner(savedEvent.id, pendingBanner);
        } catch (bannerErr) {
          bannerNote = ` The photo couldn't be uploaded (${extractErrorMessage(bannerErr, "upload failed")}); add it from Edit.`;
        }
      }
      setSaved(snapshot(current)); // nothing unsaved any more, so leaving is quiet
      if (publish) {
        try {
          await eventsAPI.publish(savedEvent.id);
          navigate("/operator/events", {
            state: { toast: { type: "success", title: "Event published", text: `"${savedEvent.title}" is live and students can register.${bannerNote}` } },
          });
        } catch (pubErr) {
          const why =
            pubErr.response?.data?.starts_at?.join?.(" ") || pubErr.response?.data?.detail || extractErrorMessage(pubErr, "publishing failed");
          navigate("/operator/events", {
            state: { toast: { type: "error", title: "Saved as a draft, not published", text: `${why} Publish it from your events list.${bannerNote}` } },
          });
        }
        return;
      }
      navigate("/operator/events", {
        state: {
          toast: isEditMode
            ? { type: "success", title: "Changes saved", text: `"${savedEvent.title}" is up to date.${existingEvent?.status === "published" ? " Registered students are told if the time or place changed." : ""}${bannerNote}` }
            : { type: "success", title: "Draft saved", text: `"${savedEvent.title}" is saved as a draft. Publish it when it's ready.${bannerNote}` },
        },
      });
    } catch (err) {
      showServerErrors(err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (isReadOnly) return setGeneralError(readOnlyReason);
    if (validateForm()) save();
  };
  const handleSaveAndPublish = () => {
    if (isReadOnly) return;
    if (validateForm()) setConfirmPublish(true);
  };
  const leave = () => navigate("/operator/events");
  const handleCancel = () => (dirty ? setDiscardOpen(true) : leave());

  const setLength = (opt) => {
    if (!startsAt) return;
    if (opt.allDay) {
      const day = startsAt.slice(0, 10);
      setStartsAt(`${day}T09:00`);
      setEndsAt(`${day}T17:00`);
    } else {
      setEndsAt(addHours(startsAt, opt.hours));
    }
    setFieldErrors((prev) => ({ ...prev, ends_at: "" }));
  };

  const clubName = existingEvent?.club?.name || user?.club?.name || user?.name || "Your club";
  const statusLabel = !isEditMode ? "Draft" : existingEvent?.status === "published" ? (isReadOnly ? "Ended" : "Published") : existingEvent?.status === "cancelled" ? "Cancelled" : "Draft";

  const labelCls = "block text-[13px] font-bold text-on-surface";
  const hintCls = "text-[12px] text-text-muted";
  const errCls = "text-[13px] text-error font-medium flex items-center gap-1 mt-1";
  const sectionTitle = (icon, text, note) => (
    <div>
      <h2 className="text-[17px] font-bold text-on-surface flex items-center gap-2">
        <span className="material-symbols-outlined text-primary text-[22px]">{icon}</span>
        {text}
      </h2>
      {note && <p className="text-[13px] text-text-muted mt-0.5">{note}</p>}
    </div>
  );
  const dateInputCls = (err) =>
    `w-full h-11 px-3.5 rounded-xl bg-surface-white text-on-surface text-[14px] border transition-all outline-none shadow-xs disabled:bg-surface-lavender/40 disabled:cursor-not-allowed ${
      err ? "border-error bg-error-container/10 focus:ring-2 focus:ring-error/20" : "border-border-subtle focus:border-primary focus:ring-2 focus:ring-primary/15"
    }`;

  if (loadingEvent) {
    return (
      <div className="min-h-screen bg-canvas-base flex flex-col text-on-surface antialiased">
        <Navbar />
        <main className="flex-1 flex items-center justify-center pt-20">
          <LoadingState message="Loading the event..." />
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-canvas-base flex flex-col text-on-surface antialiased">
      <Navbar />

      {confirmPublish && (
        <ConfirmDialog
          icon="rocket_launch"
          image={bannerPreviewUrl}
          title={`Publish "${title.trim()}"?`}
          body="It will be saved and published: students see it straight away and can register, and the club's followers and members get a notification."
          confirmLabel="Save and publish"
          danger={false}
          busy={submitting}
          onConfirm={async () => {
            await save({ publish: true });
            setConfirmPublish(false);
          }}
          onCancel={() => !submitting && setConfirmPublish(false)}
        >
          <div className="mt-1 p-3 rounded-2xl bg-canvas-base text-left text-[13px] flex flex-col gap-1">
            <span className="font-semibold text-on-surface">{previewSchedule(startsAt, endsAt)}</span>
            <span className="text-text-muted">{venue.trim()}</span>
          </div>
        </ConfirmDialog>
      )}

      {discardOpen && (
        <ConfirmDialog
          icon="edit_off"
          title="Discard your changes?"
          body={isEditMode ? "Your edits haven't been saved. A photo you changed is already saved." : "This new event hasn't been saved yet."}
          confirmLabel="Discard changes"
          cancelLabel="Keep editing"
          onConfirm={() => {
            setDiscardOpen(false);
            setSaved(snapshot(current));
            leave();
          }}
          onCancel={() => setDiscardOpen(false)}
        />
      )}

      <main className="flex-1 w-full pt-20">
        <div className="max-w-[1360px] w-full mx-auto px-5 md:px-10 lg:px-16 py-6 flex flex-col gap-6">
          <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-[13px] font-semibold text-text-muted">
            <Link to="/operator/events" className="hover:text-primary transition-colors inline-flex items-center gap-1 min-h-6 py-1">
              <span className="material-symbols-outlined text-[18px]">arrow_back</span>
              Your events
            </Link>
            <span>/</span>
            <span className="text-on-surface font-bold truncate">{isEditMode ? existingEvent?.title || "Edit event" : "New event"}</span>
          </nav>

          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="w-2.5 h-2.5 rounded-full bg-primary-container" />
                <span className="text-[12px] uppercase tracking-wider text-primary font-bold">{isEditMode ? `${statusLabel} event` : "Club events"}</span>
              </div>
              <h1 className="text-[32px] leading-10 sm:text-[40px] sm:leading-[48px] font-bold tracking-tight text-on-surface">
                {isEditMode ? "Edit event." : "New event."}
              </h1>
              <p className="text-[15px] leading-6 text-text-muted mt-1">
                {isEditMode
                  ? `Change the details, photo, time, place or seats for ${clubName}.`
                  : `Create an event for ${clubName}. It's saved as a draft until you publish it.`}
              </p>
            </div>
            {dirty && (
              <span className="self-start sm:self-auto inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-100 text-amber-800 text-[12px] font-bold">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                Unsaved changes
              </span>
            )}
          </div>

          {generalError && (
            <div role="alert" className="p-4 rounded-2xl bg-rose-50 text-rose-800 text-[14px] flex items-start justify-between gap-3">
              <span>{generalError}</span>
              <button type="button" onClick={() => setGeneralError("")} aria-label="Dismiss" className="w-7 h-7 rounded-full flex items-center justify-center hover:bg-rose-100 shrink-0">
                <span className="material-symbols-outlined text-[18px]">close</span>
              </button>
            </div>
          )}
          {isReadOnly && (
            <div role="status" className="p-4 rounded-2xl bg-amber-50 text-amber-900 text-[14px] flex items-center gap-3">
              <span className="material-symbols-outlined text-amber-600 text-[22px]">lock</span>
              {readOnlyReason}
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-7">
              <form onSubmit={handleSubmit} noValidate className="bg-surface-white rounded-3xl p-6 sm:p-8 shadow-[0_4px_24px_rgba(43,52,185,0.04)] flex flex-col gap-7">
                {/* Details */}
                <section className="flex flex-col gap-4">
                  {sectionTitle("edit_note", "Details", "The title and description students will see.")}
                  <div className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between">
                      <label htmlFor="event-title" className={labelCls}>
                        Title <span className="text-error">*</span>
                      </label>
                      <span className={hintCls}>{title.length} / 200</span>
                    </div>
                    <Input
                      id="event-title"
                      name="title"
                      value={title}
                      onChange={(e) => {
                        setTitle(e.target.value);
                        if (fieldErrors.title) setFieldErrors((p) => ({ ...p, title: "" }));
                      }}
                      placeholder="e.g. Robo Soccer Challenge"
                      maxLength={200}
                      required
                      disabled={submitting || isReadOnly}
                      error={fieldErrors.title}
                    />
                    {fieldErrors.title && <p className={errCls}>{fieldErrors.title}</p>}
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="event-description" className={labelCls}>
                      About the event <span className="font-normal text-text-muted">(optional)</span>
                    </label>
                    <textarea
                      id="event-description"
                      name="description"
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="What will happen, who it's for, and anything students should bring."
                      rows={4}
                      disabled={submitting || isReadOnly}
                      className="w-full p-4 rounded-xl bg-surface-white text-on-surface placeholder:text-text-muted border border-border-subtle focus:border-primary focus:ring-2 focus:ring-primary/15 transition-all outline-none text-[14px] leading-6 resize-y min-h-[110px]"
                    />
                  </div>
                </section>

                {/* Photo */}
                <section className="pt-6 border-t border-border-subtle flex flex-col gap-3">
                  <ImageUploadField
                    label="Photo"
                    description="Shown at the top of the event page and on event cards. Wide photos work best (16:9)."
                    itemName="Photo"
                    currentUrl={bannerPreviewUrl}
                    maxBytes={BANNER_MAX_BYTES}
                    shape="wide"
                    onUpload={handleBannerUpload}
                    onRemove={handleBannerRemove}
                    disabled={isReadOnly}
                    disabledReason="The photo can't be changed for a cancelled or ended event."
                  />
                  <p className="flex items-start gap-2 px-3.5 py-2.5 rounded-xl bg-surface-lavender/60 text-[13px] leading-5 text-on-surface">
                    <span className="material-symbols-outlined text-[18px] text-primary shrink-0">info</span>
                    {isEditMode
                      ? "A new or removed photo is saved straight away. The other fields save with Save changes."
                      : "The photo is uploaded together with the event when you save it."}
                  </p>
                </section>

                {/* When and where */}
                <section className="pt-6 border-t border-border-subtle flex flex-col gap-4">
                  {sectionTitle("event", "When and where", "Times are Dhaka time.")}
                  <div className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between">
                      <label htmlFor="event-venue" className={labelCls}>
                        Place <span className="text-error">*</span>
                      </label>
                      <span className={hintCls}>{venue.length} / 200</span>
                    </div>
                    <Input
                      id="event-venue"
                      name="venue"
                      value={venue}
                      onChange={(e) => {
                        setVenue(e.target.value);
                        if (fieldErrors.venue) setFieldErrors((p) => ({ ...p, venue: "" }));
                      }}
                      placeholder="e.g. Computer Lab 3, Academic Building"
                      maxLength={200}
                      required
                      disabled={submitting || isReadOnly}
                      error={fieldErrors.venue}
                      icon={<span className="material-symbols-outlined text-[18px]">location_on</span>}
                    />
                    {fieldErrors.venue && <p className={errCls}>{fieldErrors.venue}</p>}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="flex flex-col gap-1.5">
                      <label htmlFor="event-starts-at" className={labelCls}>
                        Starts <span className="text-error">*</span>
                      </label>
                      <input
                        id="event-starts-at"
                        name="starts_at"
                        type="datetime-local"
                        value={startsAt}
                        onChange={(e) => {
                          setStartsAt(e.target.value);
                          if (fieldErrors.starts_at) setFieldErrors((p) => ({ ...p, starts_at: "" }));
                        }}
                        required
                        disabled={submitting || isReadOnly}
                        className={dateInputCls(fieldErrors.starts_at)}
                      />
                      {fieldErrors.starts_at && <p className={errCls}>{fieldErrors.starts_at}</p>}
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label htmlFor="event-ends-at" className={labelCls}>
                        Ends <span className="text-error">*</span>
                      </label>
                      <input
                        id="event-ends-at"
                        name="ends_at"
                        type="datetime-local"
                        value={endsAt}
                        onChange={(e) => {
                          setEndsAt(e.target.value);
                          if (fieldErrors.ends_at) setFieldErrors((p) => ({ ...p, ends_at: "" }));
                        }}
                        required
                        disabled={submitting || isReadOnly}
                        className={dateInputCls(fieldErrors.ends_at)}
                      />
                      {fieldErrors.ends_at && <p className={errCls}>{fieldErrors.ends_at}</p>}
                    </div>
                  </div>
                  {/* quick length: fills the end time from the start */}
                  <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Event length">
                    <span className="text-[13px] text-text-muted mr-1">Length:</span>
                    {LENGTHS.map((opt) => (
                      <button
                        key={opt.label}
                        type="button"
                        onClick={() => setLength(opt)}
                        disabled={!startsAt || submitting || isReadOnly}
                        title={!startsAt ? "Choose the start first" : opt.allDay ? "9:00 AM – 5:00 PM on the start day" : `Ends ${opt.label} after the start`}
                        className="h-8 px-3.5 rounded-full bg-surface-white border border-border-subtle text-[13px] font-semibold text-on-surface hover:bg-surface-lavender hover:text-primary transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </section>

                {/* Seats */}
                <section className="pt-6 border-t border-border-subtle flex flex-col gap-4">
                  {sectionTitle("groups", "Seats", "Limit the seats, or let everyone register.")}
                  <label htmlFor="unlimited-capacity-check" className="flex items-center gap-3 p-3.5 rounded-2xl bg-surface-lavender/50 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      id="unlimited-capacity-check"
                      checked={unlimitedCapacity}
                      onChange={(e) => {
                        setUnlimitedCapacity(e.target.checked);
                        if (e.target.checked) {
                          setCapacity("");
                          setFieldErrors((p) => ({ ...p, capacity: "" }));
                        }
                      }}
                      disabled={submitting || isReadOnly}
                      className="w-5 h-5 rounded accent-primary cursor-pointer disabled:cursor-not-allowed"
                    />
                    <span className="text-[14px] font-semibold text-on-surface">Unlimited seats</span>
                  </label>
                  {!unlimitedCapacity && (
                    <div className="flex flex-col gap-1.5">
                      <label htmlFor="event-capacity" className={labelCls}>
                        Number of seats <span className="text-error">*</span>
                      </label>
                      <Input
                        id="event-capacity"
                        name="capacity"
                        type="number"
                        min="1"
                        value={capacity}
                        onChange={(e) => {
                          setCapacity(e.target.value);
                          if (fieldErrors.capacity) setFieldErrors((p) => ({ ...p, capacity: "" }));
                        }}
                        placeholder="e.g. 40"
                        required
                        disabled={submitting || isReadOnly}
                        error={fieldErrors.capacity}
                        icon={<span className="material-symbols-outlined text-[18px]">groups</span>}
                      />
                      {fieldErrors.capacity && <p className={errCls}>{fieldErrors.capacity}</p>}
                      {isEditMode && existingEvent?.registered_count > 0 && (
                        <p className={hintCls}>
                          {existingEvent.registered_count} students have registered, so the seats can&apos;t go below that.
                        </p>
                      )}
                    </div>
                  )}
                </section>

                {/* Actions */}
                <div className="pt-6 border-t border-border-subtle flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={handleCancel}
                    className="h-11 px-5 rounded-full text-[14px] font-semibold text-text-muted hover:text-on-surface hover:bg-surface-lavender transition-colors"
                  >
                    Cancel
                  </button>
                  <div className="flex flex-col sm:flex-row gap-2">
                    {canPublish && !isReadOnly && (
                      <button
                        type="button"
                        onClick={handleSaveAndPublish}
                        disabled={submitting}
                        className="h-11 px-5 rounded-full bg-surface-white border border-border-subtle text-[14px] font-bold text-primary hover:bg-surface-lavender transition-colors disabled:opacity-50 inline-flex items-center justify-center gap-1.5"
                      >
                        <span className="material-symbols-outlined text-[18px]">rocket_launch</span>
                        Save and publish
                      </button>
                    )}
                    <button
                      type="submit"
                      disabled={submitting || isReadOnly}
                      className="h-11 px-6 rounded-full bg-primary-container hover:bg-primary-hover text-white text-[14px] font-bold shadow-sm transition-colors disabled:opacity-50 inline-flex items-center justify-center gap-1.5"
                    >
                      <span className="material-symbols-outlined text-[18px]">save</span>
                      {submitting ? "Saving…" : isEditMode ? "Save changes" : "Save draft"}
                    </button>
                  </div>
                </div>
              </form>
            </div>

            {/* Preview: the students' event card */}
            <aside className="lg:col-span-5 flex flex-col gap-4 lg:sticky lg:top-24">
              <div className="flex items-center justify-between px-1">
                <h2 className="flex items-center gap-2 text-[15px] font-bold text-on-surface">
                  <span className="material-symbols-outlined text-primary text-[20px]">visibility</span>
                  Preview
                </h2>
                <span className="text-[12px] text-text-muted">How students will see it</span>
              </div>
              <article className="bg-surface-white rounded-3xl overflow-hidden shadow-xs border border-border-subtle" aria-label="Event card preview">
                <div
                  className="relative h-44 w-full overflow-hidden bg-gradient-to-br from-surface-lavender via-surface-container to-secondary-fixed/40 p-5 flex flex-col justify-between"
                  style={bannerStyle(bannerPreviewUrl, "light")}
                >
                  <div className="flex items-center justify-between">
                    <span className="w-9 h-9 rounded-xl bg-white/80 backdrop-blur-md flex items-center justify-center text-primary shadow-xs">
                      <span className="material-symbols-outlined text-[20px]">calendar_today</span>
                    </span>
                    <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold shadow-xs bg-white/90 text-primary">{statusLabel}</span>
                  </div>
                  <span className={`text-[11px] font-semibold uppercase tracking-wider block truncate ${bannerPreviewUrl ? "text-white drop-shadow" : "text-text-muted"}`}>
                    {clubName}
                  </span>
                </div>
                <div className="p-5 sm:p-6 flex flex-col gap-3">
                  <span className="text-xs font-semibold text-primary truncate">{clubName}</span>
                  <h3 className="text-lg text-on-surface font-bold leading-snug line-clamp-2">{title.trim() || "Your event title"}</h3>
                  <div className="flex flex-col gap-1.5 text-xs text-on-surface-variant">
                    <span className="flex items-center gap-2">
                      <span className="material-symbols-outlined text-[17px] text-primary">schedule</span>
                      {previewSchedule(startsAt, endsAt)}
                    </span>
                    <span className="flex items-center gap-2">
                      <span className="material-symbols-outlined text-[17px] text-primary">location_on</span>
                      {venue.trim() || "Place to be announced"}
                    </span>
                    <span className="flex items-center gap-2 text-text-muted">
                      <span className="material-symbols-outlined text-[17px] text-primary">confirmation_number</span>
                      {unlimitedCapacity || !capacity ? "No seat limit" : `${capacity} ${Number(capacity) === 1 ? "seat" : "seats"}`}
                    </span>
                  </div>
                  <span className="mt-2 w-full py-2.5 rounded-full bg-surface-lavender text-primary text-xs font-semibold flex items-center justify-center gap-1.5 opacity-70 select-none">
                    View Details
                  </span>
                </div>
              </article>
              <ul className="p-5 rounded-2xl bg-surface-lavender/50 flex flex-col gap-2 text-[13px] leading-5 text-on-surface">
                <li className="flex gap-2">
                  <span className="material-symbols-outlined text-[18px] text-primary">edit_note</span>
                  New events are drafts: only you can see them until you publish.
                </li>
                <li className="flex gap-2">
                  <span className="material-symbols-outlined text-[18px] text-primary">campaign</span>
                  Publishing tells the club&apos;s followers and members.
                </li>
                <li className="flex gap-2">
                  <span className="material-symbols-outlined text-[18px] text-primary">update</span>
                  You can edit a published event until it ends; registered students are told if the time or place changes.
                </li>
              </ul>
            </aside>
          </div>
        </div>
      </main>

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
