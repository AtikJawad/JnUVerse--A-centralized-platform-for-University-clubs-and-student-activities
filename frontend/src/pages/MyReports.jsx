import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Navbar from "../components/Navbar";
import { fetchAllPages, extractErrorMessage, REPORT_REASONS, REPORT_STATUS_LABELS } from "../services/api";
import HandIcon from "../components/HandIcon";

/**
 * MyReports — Week 7 Stage 6 (students and club operators)
 *
 * Built from Stitch `jnuverse_reports_interface/code.html`, simplified at walkthrough screen 18:
 * one "How reports work" card says the privacy rules once; no count tiles, report codes or record
 * badges; each report shows its progress (Received → Under review → Resolved / Dismissed) with one
 * line on what the step means, and when the status last changed; a status guide explains the four
 * statuses. Each report is a card tinted by its status with a faint watermark and a glassy progress
 * panel; "How reports work" is a gradient card with the rules in glassy tiles (Anik: more modern cards).
 * Data: GET /api/reports/ (the user's own reports only).
 */

const CARD = "bg-surface-white rounded-3xl shadow-[0_4px_24px_rgba(43,52,185,0.04)]";
const REASON_LABELS = Object.fromEntries(REPORT_REASONS.map((r) => [r.value, r.label]));

// Where a report stands: its step (0-2), what it means, the card tint, watermark and status pill
const STATUS = {
  open: {
    step: 0,
    meaning: "The JnUVerse team has your report and will look at it soon.",
    tint: "from-[#E4E7FF] via-[#F3F4FF] to-[#FBFBFF]",
    mark: "mark_email_read",
    markColor: "text-primary-container",
    pill: "bg-surface-lavender text-primary",
    dot: "bg-primary-container",
  },
  under_review: {
    step: 1,
    meaning: "The team is looking into it.",
    tint: "from-[#DEE1FF] via-[#F0F1FF] to-[#FBFBFF]",
    mark: "manage_search",
    markColor: "text-primary-container",
    pill: "bg-[#DCDEFB] text-primary",
    dot: "bg-primary-container",
  },
  resolved: {
    step: 2,
    meaning: "The team reviewed it and dealt with the problem.",
    tint: "from-[#D9F4EA] via-[#EEFAF5] to-[#FAFDFC]",
    mark: "verified",
    markColor: "text-emerald-600",
    pill: "bg-emerald-100 text-emerald-800",
    dot: "bg-emerald-600",
    end: "bg-emerald-600",
    endText: "text-emerald-700",
  },
  dismissed: {
    step: 2,
    meaning: "The team reviewed it and found nothing against the rules.",
    tint: "from-[#E6E9EF] via-[#F2F4F7] to-[#FBFBFC]",
    mark: "do_not_disturb_on",
    markColor: "text-slate-500",
    pill: "bg-slate-200 text-slate-700",
    dot: "bg-slate-500",
    end: "bg-slate-500",
    endText: "text-slate-600",
  },
};

const GUIDE = ["open", "under_review", "resolved", "dismissed"];

const formatDate = (iso) =>
  iso
    ? new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Dhaka", month: "short", day: "numeric", year: "numeric" }).format(
        new Date(iso)
      )
    : "";

// The status changed after the report was sent (the team edits it in Django admin)
const wasUpdated = (report) =>
  report.status !== "open" &&
  report.updated_at &&
  new Date(report.updated_at).getTime() - new Date(report.created_at).getTime() > 60 * 1000;

/** Received → Under review → Resolved / Dismissed, current step highlighted */
function ProgressSteps({ status }) {
  const info = STATUS[status] || STATUS.open;
  const labels = ["Received", "Under review", info.step === 2 ? REPORT_STATUS_LABELS[status] : "Decision"];
  return (
    <ol className="flex items-start w-full max-w-[300px] mx-auto" aria-label={`Progress: ${REPORT_STATUS_LABELS[status] || status}`}>
      {labels.map((label, i) => {
        const done = i < info.step;
        const current = i === info.step;
        const isEnd = i === 2 && info.step === 2;
        const fill = isEnd ? info.end : "bg-primary-container";
        return (
          <li key={label} className="flex-1 flex flex-col items-center gap-1.5 relative" aria-current={current ? "step" : undefined}>
            {i > 0 && (
              <span
                className={`absolute top-[9px] right-1/2 w-full h-[2px] -z-0 ${i <= info.step ? "bg-primary-container" : "bg-slate-200"}`}
                aria-hidden="true"
              />
            )}
            <span
              className={`relative z-10 w-5 h-5 rounded-full flex items-center justify-center ${
                done || current ? `${fill} text-white` : "bg-surface-white border-2 border-slate-200"
              } ${current ? "ring-4 ring-surface-lavender" : ""}`}
              aria-hidden="true"
            >
              {(done || (current && i === 2)) && (
                <span className="material-symbols-outlined text-[13px] font-bold">
                  {isEnd && status === "dismissed" ? "close" : "check"}
                </span>
              )}
              {current && i < 2 && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
            </span>
            <span
              className={`text-[11px] text-center leading-tight ${
                current ? `font-bold ${isEnd ? info.endText : "text-primary"}` : done ? "text-on-surface" : "text-text-muted"
              }`}
            >
              {label}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

function StatusPill({ status }) {
  const info = STATUS[status] || STATUS.open;
  return (
    <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold whitespace-nowrap ${info.pill}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${info.dot}`} />
      {REPORT_STATUS_LABELS[status] || status}
    </span>
  );
}

/** One report: a card tinted by its status, with a faint watermark and a glassy progress panel */
function ReportCard({ report }) {
  const info = STATUS[report.status] || STATUS.open;
  const isClub = report.target_type === "club";
  const name = (isClub ? report.club?.name : report.event?.title) || "No longer available";
  const path = isClub ? report.club?.slug && `/clubs/${report.club.slug}` : report.event?.id && `/events/${report.event.id}`;

  return (
    <li
      className={`relative isolate overflow-hidden rounded-3xl bg-gradient-to-br ${info.tint} border border-white shadow-[0_4px_24px_rgba(43,52,185,0.06)] hover:-translate-y-0.5 hover:shadow-[0_14px_36px_-6px_rgba(43,52,185,0.16)] transition-all duration-300 motion-reduce:transition-none motion-reduce:hover:translate-y-0`}
    >
      <span
        className={`material-symbols-outlined absolute top-10 -right-8 md:top-auto md:right-auto md:-bottom-14 md:left-[34%] -z-10 text-[150px] md:text-[190px] leading-none opacity-[0.07] select-none pointer-events-none ${info.markColor}`}
        aria-hidden="true"
      >
        {info.mark}
      </span>

      <div className="p-5 sm:p-6 grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_minmax(0,320px)] gap-5 md:gap-6">
        {/* Club or event, reason, the student's note */}
        <div className="flex flex-col gap-2 min-w-0">
          <div className="flex items-center justify-between gap-3">
            <span
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold ${
                isClub ? "bg-sky-100 text-primary-container" : "bg-purple-100 text-secondary"
              }`}
            >
              <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                {isClub ? "groups" : "event"}
              </span>
              {isClub ? "Club" : "Event"}
            </span>
            <span className="md:hidden">
              <StatusPill status={report.status} />
            </span>
          </div>
          {path ? (
            <Link
              to={path}
              className="block min-w-0 py-0.5 leading-7 text-[19px] font-bold tracking-tight text-on-surface hover:text-primary truncate"
            >
              {name}
            </Link>
          ) : (
            <span className="block py-0.5 leading-7 text-[19px] font-bold tracking-tight text-on-surface truncate">{name}</span>
          )}
          <span className="inline-flex items-center gap-1.5 text-[12px] font-bold text-text-muted">
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              flag
            </span>
            {REASON_LABELS[report.reason] || report.reason}
          </span>
          {report.details && (
            <p className="mt-1 text-[14px] leading-6 text-on-surface/80 border-l-2 border-secondary-container pl-3 italic">
              {report.details}
            </p>
          )}
        </div>

        {/* Progress panel */}
        <div className="rounded-2xl bg-white/75 backdrop-blur-sm border border-white shadow-[0_2px_12px_rgba(43,52,185,0.05)] p-4 flex flex-col gap-3">
          <div className="hidden md:flex justify-end">
            <StatusPill status={report.status} />
          </div>
          <ProgressSteps status={report.status} />
          <p className="text-[12px] leading-4 text-text-muted text-center">{info.meaning}</p>
          <div className="pt-3 border-t border-border-subtle flex flex-wrap justify-center gap-x-4 gap-y-1 text-[12px] text-text-muted whitespace-nowrap">
            <span className="inline-flex items-center gap-1">
              <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                send
              </span>
              Sent <span className="font-semibold text-on-surface">{formatDate(report.created_at)}</span>
            </span>
            {wasUpdated(report) && (
              <span className="inline-flex items-center gap-1">
                <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                  update
                </span>
                Updated <span className="font-semibold text-on-surface">{formatDate(report.updated_at)}</span>
              </span>
            )}
          </div>
        </div>
      </div>
    </li>
  );
}

/** Deep blue gradient card; each rule in a glassy tile */
function HowReportsWork() {
  const points = [
    { icon: "lock", text: "Only you can see your reports." },
    { icon: "visibility_off", text: "The club is not told and never sees who sent it." },
    { icon: "admin_panel_settings", text: "The JnUVerse team reviews every report." },
    { icon: "edit_off", text: "Reports can't be edited or withdrawn." },
    { icon: "looks_one", text: "You can report each club or event once. A report doesn't hide the club or event." },
  ];
  return (
    <section
      className="relative isolate overflow-hidden rounded-3xl bg-gradient-to-br from-primary via-primary-container to-secondary p-6 text-white shadow-[0_16px_40px_-12px_rgba(8,16,164,0.45)]"
      aria-labelledby="how-reports-heading"
    >
      <span className="absolute -top-16 -right-12 w-48 h-48 rounded-full bg-secondary-container/30 blur-2xl -z-10" aria-hidden="true" />
      <span className="absolute -bottom-20 -left-10 w-52 h-52 rounded-full bg-white/10 blur-2xl -z-10" aria-hidden="true" />
      <div className="flex items-center gap-2.5 mb-4">
        <span className="w-9 h-9 rounded-xl bg-white/15 border border-white/20 flex items-center justify-center">
          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
            verified_user
          </span>
        </span>
        <h2 id="how-reports-heading" className="text-[17px] font-bold">
          How reports work
        </h2>
      </div>
      <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2 gap-2.5">
        {points.map((p, i) => (
          <li
            key={p.icon}
            className={`flex flex-col gap-2 rounded-2xl bg-white/10 border border-white/15 backdrop-blur-sm p-3.5 hover:bg-white/15 transition-colors ${
              i === points.length - 1 ? "sm:col-span-2 lg:col-span-1 xl:col-span-2" : ""
            }`}
          >
            <span className="material-symbols-outlined text-[20px] text-secondary-container" aria-hidden="true">
              {p.icon}
            </span>
            <span className="text-[13px] leading-5 text-white/95">{p.text}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function StatusGuide() {
  return (
    <section className={`${CARD} p-6 flex flex-col gap-4`} aria-labelledby="status-guide-heading">
      <h2 id="status-guide-heading" className="text-[17px] font-bold text-on-surface">
        What the statuses mean
      </h2>
      <dl className="flex flex-col gap-1">
        {GUIDE.map((key) => (
          <div key={key} className="flex flex-col items-start gap-1.5 rounded-2xl px-3 py-2.5 hover:bg-surface-lavender/50 transition-colors">
            <dt>
              <StatusPill status={key} />
            </dt>
            <dd className="text-[13px] leading-5 text-text-muted pl-1">{STATUS[key].meaning}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

export default function MyReports() {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setReports(await fetchAllPages("/api/reports/"));
    } catch (err) {
      setError(extractErrorMessage(err, "Failed to load your reports."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="min-h-screen bg-canvas-base text-on-surface antialiased flex flex-col">
      <Navbar />

      <main className="w-full pt-20 flex-1">
        <div className="max-w-[1360px] w-full mx-auto px-5 md:px-10 lg:px-16 py-6 flex flex-col gap-10">
          {/* Section header (as the other student pages) */}
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="w-2.5 h-2.5 rounded-full bg-primary-container" />
              <span className="text-[11px] uppercase tracking-wider text-primary font-bold">Safety &amp; reports</span>
            </div>
            <h1 className="text-[32px] leading-10 sm:text-[44px] sm:leading-[52px] font-bold text-on-surface tracking-tight">
              My Reports.
            </h1>
            <p className="text-[15px] leading-6 text-text-muted mt-1">
              Clubs and events you reported, and where each report stands.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-8">
              {loading && (
                <div className={`${CARD} p-6 flex flex-col gap-4 animate-pulse`} aria-label="Loading your reports">
                  <div className="h-6 w-40 bg-surface-lavender rounded" />
                  <div className="h-20 bg-surface-lavender/50 rounded-2xl" />
                  <div className="h-20 bg-surface-lavender/50 rounded-2xl" />
                </div>
              )}

              {!loading && error && (
                <div className={`${CARD} p-10 sm:p-14 flex flex-col items-center text-center`}>
                  <div className="w-16 h-16 rounded-full text-error flex items-center justify-center mb-4 bg-surface-white border border-border-subtle shadow-[0_6px_16px_-8px_rgba(43,52,185,0.25)]">
                    <HandIcon name="warning" className="w-[42px] h-[42px] text-[32px]" />
                  </div>
                  <h2 className="text-2xl font-bold tracking-tight text-on-surface">Couldn&apos;t load your reports</h2>
                  <p className="text-[15px] leading-6 text-text-muted max-w-md mt-2">{error}</p>
                  <button
                    type="button"
                    onClick={load}
                    className="mt-6 px-6 py-2.5 rounded-full bg-primary-container text-on-primary text-sm font-medium shadow-sm hover:bg-primary-hover transition-all flex items-center gap-2"
                  >
                    <span className="material-symbols-outlined text-[18px]">refresh</span>
                    Try again
                  </button>
                </div>
              )}

              {!loading && !error && reports.length === 0 && (
                <div className={`${CARD} p-10 sm:p-14 flex flex-col items-center text-center`}>
                  <div className="w-20 h-20 rounded-full flex items-center justify-center text-primary mb-4 bg-surface-white border border-border-subtle shadow-[0_6px_16px_-8px_rgba(43,52,185,0.25)]">
                    <HandIcon name="shield" className="w-[47px] h-[47px] text-[36px]" />
                  </div>
                  <h2 className="text-2xl font-bold tracking-tight text-on-surface">You haven&apos;t reported anything</h2>
                  <p className="text-[15px] leading-6 text-text-muted max-w-md mt-2">
                    If a club or event breaks the rules, open its page and choose Report. Your reports will show here.
                  </p>
                  <div className="mt-6 flex flex-wrap justify-center gap-3">
                    <Link
                      to="/clubs"
                      className="px-5 py-2.5 rounded-full bg-primary-container text-on-primary text-sm font-medium shadow-sm hover:bg-primary-hover transition-all"
                    >
                      Explore clubs
                    </Link>
                    <Link
                      to="/events"
                      className="px-5 py-2.5 rounded-full bg-surface-lavender text-primary text-sm font-medium hover:bg-secondary-container/50 transition-all"
                    >
                      Browse events
                    </Link>
                  </div>
                </div>
              )}

              {!loading && !error && reports.length > 0 && (
                <section aria-labelledby="your-reports-heading" className="flex flex-col gap-4">
                  <h2 id="your-reports-heading" className="text-[20px] leading-7 font-bold text-on-surface">
                    Your reports
                  </h2>
                  <ul className="flex flex-col gap-5">
                    {reports.map((report) => (
                      <ReportCard key={report.id} report={report} />
                    ))}
                  </ul>
                </section>
              )}
            </div>

            <aside className="lg:col-span-4 flex flex-col gap-6">
              <HowReportsWork />
              <StatusGuide />
            </aside>
          </div>
        </div>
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
