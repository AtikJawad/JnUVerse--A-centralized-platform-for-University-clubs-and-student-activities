import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import Navbar from "../components/Navbar";
import HandIcon from "../components/HandIcon";
import { analyticsAPI, eventsAPI, extractErrorMessage } from "../services/api";
import { ChartFrame, RatingDistribution, SERIES } from "../components/charts";
import { formatCount, formatPercent, formatRating } from "../utils/format";
import { WHITE_TILE } from "../utils/iconTile";

/**
 * OperatorEventAnalytics — one event's report (walkthrough screen 28, Anik's choices)
 *
 * "Who came": department by department (registered, attended) with the top department, a chart and
 * Download CSV; "Ratings": the average, how many rated, the response, the rating window and the spread of
 * ratings. Before the event ends one card says when the report opens. Dashboard-style cards, plain words.
 * Data: GET /api/events/:id/, GET /api/analytics/events/:id/department-participation/ (409 until a
 * published event has ended), GET /api/analytics/events/:id/post-event-rating/ (409 unless published).
 * Backend rules: any registered student may rate 1–5 during the 7 days after the event ends; operators
 * only ever see totals.
 */

const CARD = "bg-surface-white rounded-3xl shadow-[0_4px_24px_rgba(43,52,185,0.04)]";
const RATING_WINDOW_DAYS = 7; // backend RATING_WINDOW

const dhaka = (iso, options) =>
  iso ? new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Dhaka", ...options }).format(new Date(iso)) : "";
const longDay = (iso) => dhaka(iso, { weekday: "short", month: "short", day: "numeric", year: "numeric" });
const shortDay = (iso) => dhaka(iso, { month: "short", day: "numeric", year: "numeric" });
const time = (iso) => dhaka(iso, { hour: "numeric", minute: "2-digit", hour12: true });

/** "Tue, Nov 10, 2026 · 3:00 – 6:00 PM" */
function scheduleLabel(startsAt, endsAt) {
  if (!startsAt) return "Date to be announced";
  const day = longDay(startsAt);
  if (!endsAt) return `${day} · ${time(startsAt)}`;
  if (longDay(endsAt) === day) {
    const a = time(startsAt);
    const b = time(endsAt);
    return `${day} · ${a.slice(-2) === b.slice(-2) ? a.slice(0, -3) : a} – ${b}`;
  }
  return `${day}, ${time(startsAt)} – ${longDay(endsAt)}, ${time(endsAt)}`;
}

function statusOf(event) {
  if (event.status === "cancelled") return { label: "Cancelled", cls: "bg-rose-100 text-rose-700" };
  if (event.status === "draft") return { label: "Draft", cls: "bg-amber-100 text-amber-800" };
  const ended = event.is_completed || (event.ends_at && new Date(event.ends_at) <= new Date());
  if (ended) return { label: "Ended", cls: "bg-slate-200 text-slate-700" };
  if (event.starts_at && new Date(event.starts_at) <= new Date()) return { label: "Happening now", cls: "bg-emerald-100 text-emerald-800" };
  return { label: "Upcoming", cls: "bg-blue-100 text-blue-800" };
}

/** CSV cell: quoted, and protected against spreadsheet formulas (a value starting with = + - @). */
const csvCell = (value) => {
  let v = value == null ? "" : String(value);
  if (/^[=+\-@]/.test(v)) v = `'${v}`;
  return `"${v.replace(/"/g, '""')}"`;
};

const PILL =
  "inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full bg-surface-white border border-border-subtle text-[13px] font-semibold text-on-surface hover:text-primary hover:bg-surface-lavender transition-colors whitespace-nowrap";

function StatCard({ icon, iconClass, label, value, caption }) {
  return (
    <div className={`${CARD} p-6 flex items-start justify-between gap-4`}>
      <div className="flex flex-col gap-1 min-w-0">
        <span className="text-[12px] uppercase tracking-wider font-bold text-text-muted">{label}</span>
        <span className="text-[32px] leading-10 font-extrabold tracking-tight text-on-surface">{value}</span>
        {caption && <span className="text-[13px] text-text-muted">{caption}</span>}
      </div>
      <div className={`w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 ${WHITE_TILE} ${iconClass}`}>
        <HandIcon name={icon} className="w-9 h-9 text-[24px]" />
      </div>
    </div>
  );
}

function Notice({ icon, title, children }) {
  return (
    <div className={`${CARD} p-8 sm:p-10 flex flex-col items-center text-center gap-3`}>
      <div className={`w-16 h-16 rounded-2xl flex items-center justify-center ${WHITE_TILE} text-primary-container`}>
        <HandIcon name={icon} className="w-10 h-10 text-[28px]" />
      </div>
      <h2 className="text-lg font-bold text-on-surface">{title}</h2>
      <div className="text-[15px] text-text-muted max-w-lg flex flex-col items-center gap-3">{children}</div>
    </div>
  );
}

// Promise.allSettled result → { data } or { status, message }
function settle(result, fallback) {
  if (result.status === "fulfilled") return { data: result.value.data };
  const err = result.reason;
  return { status: err.response?.status, message: err.response?.data?.detail || extractErrorMessage(err, fallback) };
}

export default function OperatorEventAnalytics() {
  const { id } = useParams();
  const [event, setEvent] = useState(null);
  const [departments, setDepartments] = useState(null);
  const [ratings, setRatings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const [eventRes, deptRes, ratingRes] = await Promise.allSettled([
      eventsAPI.getById(id),
      analyticsAPI.departmentParticipation(id),
      analyticsAPI.postEventRatings(id),
    ]);
    if (eventRes.status === "rejected") {
      const status = eventRes.reason.response?.status;
      setError(status === 404 ? "This event doesn't exist, or it isn't one of your club's events." : extractErrorMessage(eventRes.reason, "Please try again."));
    } else {
      setEvent(eventRes.value.data);
      setDepartments(settle(deptRes, "Please try again."));
      setRatings(settle(ratingRes, "Please try again."));
      const forbidden = [deptRes, ratingRes].some((r) => r.status === "rejected" && r.reason.response?.status === 403);
      if (forbidden) setError("Only the club that runs this event can see its report.");
    }
    setLoading(false);
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const dept = departments?.data;
  const rate = ratings?.data;
  const notEndedYet = departments?.status === 409;
  const noAttendanceYet = dept && dept.totals?.registered > 0 && dept.totals?.attended === 0;
  const top = dept?.departments?.[0];

  // rating window: the 7 days after the event ends
  const windowEnd = event?.ends_at ? new Date(new Date(event.ends_at).getTime() + RATING_WINDOW_DAYS * 24 * 60 * 60 * 1000) : null;
  const ratingWindowLine = !windowEnd
    ? ""
    : windowEnd > new Date()
      ? `Students who registered can rate until ${shortDay(windowEnd.toISOString())} (7 days after the event).`
      : `Rating closed on ${shortDay(windowEnd.toISOString())}, 7 days after the event.`;

  const downloadCsv = () => {
    const header = ["Department", "Registered", "Attended", "Attendance %"];
    const lines = (dept?.departments || []).map((d) => [d.department, d.registered, d.attended, d.attendance_rate ?? ""]);
    const csv = [header, ...lines].map((l) => l.map(csvCell).join(",")).join("\r\n");
    const blob = new Blob([String.fromCharCode(0xfeff) + csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const slug = (event?.title || "event").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    a.href = url;
    a.download = `${slug}-departments.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const st = event ? statusOf(event) : null;

  return (
    <div className="min-h-screen bg-surface-lavender/30 text-on-surface flex flex-col font-sans">
      <Navbar />

      <main className="flex-1 w-full max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 pt-24 pb-16 flex flex-col gap-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link to="/operator/analytics" className="inline-flex items-center gap-2 min-h-9 text-[14px] font-semibold text-primary hover:text-primary-hover transition-colors group">
            <span className="material-symbols-outlined text-[20px] transition-transform group-hover:-translate-x-0.5">arrow_back</span>
            Analytics
          </Link>
          {event && (
            <div className="flex flex-wrap gap-2">
              <Link to={`/operator/events/${event.id}/attendees`} className={PILL}>
                <span className="material-symbols-outlined text-[18px] text-primary">how_to_reg</span>
                Attendees
              </Link>
              <Link to={`/events/${event.id}`} className={PILL}>
                <span className="material-symbols-outlined text-[18px] text-primary">visibility</span>
                View event
              </Link>
            </div>
          )}
        </div>

        {loading && (
          <div className="flex flex-col gap-4 animate-pulse" aria-label="Loading the report">
            <div className="h-28 bg-surface-white rounded-3xl" />
            <div className="h-32 bg-surface-white rounded-3xl" />
            <div className="h-64 bg-surface-white rounded-3xl" />
          </div>
        )}

        {!loading && error && (
          <Notice icon="lock" title="You can't open this report">
            <p>{error}</p>
            <Link to="/operator/events" className={PILL}>
              Back to Manage events
            </Link>
          </Notice>
        )}

        {!loading && !error && event && (
          <>
            {/* Event card */}
            <section className={`${CARD} p-6 sm:p-8`}>
              <div className="flex flex-wrap items-center gap-2 mb-3">
                <span className={`inline-flex items-center px-3 py-1 rounded-full text-[13px] font-semibold ${st.cls}`}>{st.label}</span>
                <span className="text-[14px] text-text-muted">Event report</span>
              </div>
              <h1 className="text-2xl sm:text-[28px] font-extrabold tracking-tight text-on-surface mb-3">{event.title}</h1>
              <div className="flex flex-col sm:flex-row sm:flex-wrap gap-x-6 gap-y-2 text-[14px] text-on-surface-variant">
                <span className="inline-flex items-center gap-2">
                  <span className="material-symbols-outlined text-[18px] text-primary">calendar_month</span>
                  {scheduleLabel(event.starts_at, event.ends_at)}
                </span>
                <span className="inline-flex items-center gap-2">
                  <span className="material-symbols-outlined text-[18px] text-primary">location_on</span>
                  {event.venue || "Place to be announced"}
                </span>
              </div>
            </section>

            {notEndedYet ? (
              /* One card before the event ends */
              <Notice icon="hourglass_top" title="The report opens after the event ends">
                <p>
                  {event.status === "published" && event.ends_at
                    ? `Come back after ${longDay(event.ends_at)} · ${time(event.ends_at)}. Then you'll see who came from each department and how students rated it.`
                    : event.status === "cancelled"
                      ? "This event was cancelled, so it has no report."
                      : "Publish the event first. The report opens after it ends."}
                </p>
                {event.status === "published" && (
                  <p className="text-[14px]">
                    So far <span className="font-bold text-on-surface">{formatCount(event.registered_count || 0)}</span> students have registered.
                  </p>
                )}
                <Link to={`/operator/events/${event.id}/attendees`} className={PILL}>
                  See who registered
                </Link>
              </Notice>
            ) : (
              <>
                {/* ---------------- Who came ---------------- */}
                <section className="flex flex-col gap-5" aria-labelledby="dept-report">
                  <div className="flex flex-col gap-1">
                    <h2 id="dept-report" className="text-xl font-bold tracking-tight text-on-surface">
                      Who came
                    </h2>
                    <p className="text-[14px] text-text-muted">Registered and attended students, department by department.</p>
                  </div>

                  {departments?.message ? (
                    <Notice icon="cloud_off" title="Couldn't load this part">
                      <p>{departments.message}</p>
                      <button type="button" onClick={load} className={PILL}>
                        Try again
                      </button>
                    </Notice>
                  ) : (
                    dept && (
                      <>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6">
                          <StatCard icon="groups" iconClass="text-blue-600" label="Registered" value={formatCount(dept.totals?.registered)} />
                          <StatCard icon="how_to_reg" iconClass="text-emerald-600" label="Attended" value={formatCount(dept.totals?.attended)} />
                          <StatCard
                            icon="insights"
                            iconClass="text-primary-container"
                            label="Attendance"
                            value={formatPercent(dept.totals?.attendance_rate)}
                            caption="of registered students came"
                          />
                        </div>
                        {noAttendanceYet && (
                          <p className="text-[14px] text-amber-800 bg-amber-50 rounded-2xl px-4 py-3 flex flex-wrap items-center gap-2">
                            <span className="material-symbols-outlined text-[18px]">info</span>
                            No attendance has been marked for this event yet.
                            <Link to={`/operator/events/${event.id}/attendees`} className="font-semibold underline inline-flex items-center min-h-6">
                              Mark attendance
                            </Link>
                          </p>
                        )}
                        <ChartFrame
                          title="Attended by department"
                          subtitle="Most attended first · each bar shows how many of that department's registered students came"
                          table={{
                            columns: [
                              { key: "department", label: "Department" },
                              { key: "registered", label: "Registered", align: "right" },
                              { key: "attended", label: "Attended", align: "right" },
                              { key: "rate", label: "Attendance", align: "right" },
                            ],
                            rows: (dept.departments || []).map((d) => ({
                              department: d.department,
                              registered: formatCount(d.registered),
                              attended: formatCount(d.attended),
                              rate: formatPercent(d.attendance_rate),
                            })),
                          }}
                        >
                          {dept.departments?.length ? (
                            <div className="flex flex-col gap-5">
                              <div className="flex flex-col sm:flex-row sm:items-stretch gap-3">
                                {top && top.attended > 0 && (
                                  <p className="flex-1 flex items-center gap-3 px-4 py-3 rounded-2xl bg-amber-50 border border-amber-100 text-[15px] font-medium text-amber-950">
                                    <HandIcon name="school" className="w-7 h-7 text-[22px] text-amber-600 shrink-0" />
                                    <span>
                                      Most came from {top.department}: {formatCount(top.attended)} of the {formatCount(dept.totals?.attended)} who came
                                    </span>
                                  </p>
                                )}
                                <button type="button" onClick={downloadCsv} className={`${PILL} h-auto min-h-11 px-5 text-[14px] rounded-2xl justify-center sm:ml-auto`}>
                                  <span className="material-symbols-outlined text-[20px]">download</span>
                                  Download CSV
                                </button>
                              </div>
                              {/* Anik's design: a rounded bar per department on a light track, filled to that department's
                                  attendance (attended of registered); the numbers are written beside every bar */}
                              <ul className="flex flex-col gap-4" aria-label="Attendance by department">
                                {dept.departments.map((d) => {
                                  const share = d.registered ? Math.round((d.attended / d.registered) * 100) : 0;
                                  return (
                                    <li
                                      key={d.department}
                                      className="grid grid-cols-[1fr_auto] sm:grid-cols-[minmax(0,15rem)_1fr_auto] items-center gap-x-4 gap-y-2 rounded-2xl px-2 py-1.5 -mx-2 hover:bg-surface-lavender/40 transition-colors"
                                    >
                                      <span className="text-[15px] text-on-surface leading-snug col-span-2 sm:col-span-1">{d.department}</span>
                                      <span
                                        className="h-[18px] rounded-full bg-[#E9ECF5] overflow-hidden"
                                        role="img"
                                        aria-label={`${d.department}: ${d.attended} of ${d.registered} came, ${share}%`}
                                      >
                                        <span className="block h-full rounded-full" style={{ width: `${share}%`, backgroundColor: SERIES[0] }} />
                                      </span>
                                      <span className="text-[15px] text-on-surface tabular-nums whitespace-nowrap text-right min-w-[7.5rem] sm:min-w-[8.5rem]">
                                        {formatCount(d.attended)} of {formatCount(d.registered)} · {share}%
                                      </span>
                                    </li>
                                  );
                                })}
                              </ul>
                            </div>
                          ) : (
                            <p className="text-[14px] text-text-muted py-8 text-center">Nobody registered for this event.</p>
                          )}
                        </ChartFrame>
                      </>
                    )
                  )}
                </section>

                {/* ---------------- Ratings ---------------- */}
                <section className="flex flex-col gap-5" aria-labelledby="rating-report">
                  <div className="flex flex-col gap-1">
                    <h2 id="rating-report" className="text-xl font-bold tracking-tight text-on-surface">
                      Ratings
                    </h2>
                    <p className="text-[14px] text-text-muted">{ratingWindowLine}</p>
                  </div>

                  {ratings?.message ? (
                    <Notice icon="cloud_off" title="Couldn't load this part">
                      <p>{ratings.message}</p>
                      <button type="button" onClick={load} className={PILL}>
                        Try again
                      </button>
                    </Notice>
                  ) : (
                    rate && (
                      <>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6">
                          <StatCard
                            icon="star"
                            iconClass="text-amber-500"
                            label="Average rating"
                            value={rate.average == null ? "—" : `★ ${formatRating(rate.average)}`}
                            caption="out of 5"
                          />
                          <StatCard icon="reviews" iconClass="text-primary-container" label="Ratings" value={formatCount(rate.total_ratings)} caption={`from ${formatCount(rate.attended)} who came`} />
                          <StatCard
                            icon="forum"
                            iconClass="text-emerald-600"
                            label="Response"
                            value={formatPercent(rate.response_rate)}
                            caption="of those who came rated it"
                          />
                        </div>
                        <ChartFrame
                          title="How students rated it"
                          subtitle="Number of ratings at each star level"
                          table={{
                            columns: [
                              { key: "rating", label: "Rating" },
                              { key: "count", label: "Ratings", align: "right" },
                              { key: "percent", label: "Share", align: "right" },
                            ],
                            rows: [...(rate.distribution || [])].reverse().map((b) => ({
                              rating: `${b.rating} ${b.rating === 1 ? "star" : "stars"}`,
                              count: formatCount(b.count),
                              percent: formatPercent(b.percent),
                            })),
                          }}
                        >
                          <RatingDistribution distribution={rate.distribution || []} total={rate.total_ratings} average={rate.average} />
                          <p className="flex items-start gap-2 text-[13px] text-text-muted">
                            <span className="material-symbols-outlined text-[18px] text-primary">lock</span>
                            You only see totals, never who gave which rating.
                          </p>
                        </ChartFrame>
                      </>
                    )
                  )}
                </section>
              </>
            )}
          </>
        )}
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
