import { useEffect, useState } from "react";
import PropTypes from "prop-types";
import { Link } from "react-router-dom";
import { ratingsAPI, extractErrorMessage } from "../services/api";
import HandIcon from "./HandIcon";
import { RatingDistribution } from "./charts";
import { WHITE_TILE } from "../utils/iconTile";

/**
 * EventRatingBreakdown — the ratings panel opened from Attendees and Manage events (walkthrough screen 28)
 *
 * Same look as the event report's Ratings: the donut ring Anik chose (average in the middle, a count and
 * share per star level beside it), one plain privacy line and a link to the full report. No jargon
 * ("Auditorium Consensus", "Rating Tier", "Audience Share", "Strict Privacy Safeguard") and no Refresh.
 * Data: GET /api/events/:id/ratings/summary/ (average, count, breakdown "1".."5"; operator of the club only,
 * never individual ratings).
 */
export default function EventRatingBreakdown({ eventId, eventTitle = "Event", onClose }) {
  const [summary, setSummary] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError("");
    ratingsAPI
      .getRatingSummary(eventId)
      .then((res) => alive && setSummary(res.data))
      .catch((err) => alive && setError(extractErrorMessage(err, "Please try again.")))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [eventId]);

  const count = summary?.count || 0;
  const distribution = [1, 2, 3, 4, 5].map((r) => ({ rating: r, count: Number(summary?.breakdown?.[String(r)] || 0) }));

  return (
    <section
      className="bg-surface-white rounded-3xl border border-border-subtle shadow-[0_4px_24px_rgba(43,52,185,0.06)] p-5 sm:p-6 flex flex-col gap-5"
      aria-label={`Ratings for ${eventTitle}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${WHITE_TILE} text-amber-500`}>
            <HandIcon name="star" className="w-8 h-8 text-[22px]" />
          </div>
          <div className="min-w-0">
            <h3 className="text-[17px] font-bold text-on-surface">Ratings</h3>
            <p className="text-[13px] text-text-muted truncate">
              {loading ? "Loading…" : count ? `${count} ${count === 1 ? "student" : "students"} rated ${eventTitle}` : eventTitle}
            </p>
          </div>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close ratings"
            className="w-10 h-10 shrink-0 rounded-full flex items-center justify-center text-text-muted hover:text-primary hover:bg-surface-lavender transition-colors"
          >
            <span className="material-symbols-outlined">close</span>
          </button>
        )}
      </div>

      {loading ? (
        <div className="h-40 rounded-2xl bg-surface-lavender/40 animate-pulse" />
      ) : error ? (
        <p className="text-[14px] text-rose-600">Couldn&apos;t load the ratings. {error}</p>
      ) : count === 0 ? (
        <p className="text-[14px] text-text-muted">
          No ratings yet. Students who registered can rate the event during the 7 days after it ends.
        </p>
      ) : (
        <RatingDistribution distribution={distribution} total={count} average={summary?.average ?? null} size={170} />
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-border-subtle">
        <p className="flex items-center gap-2 text-[13px] text-text-muted">
          <span className="material-symbols-outlined text-[18px] text-primary">lock</span>
          You only see totals, never who gave which rating.
        </p>
        <Link to={`/operator/events/${eventId}/analytics`} className="inline-flex items-center gap-1 min-h-6 text-[14px] font-semibold text-primary hover:text-primary-hover">
          Full report
          <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
        </Link>
      </div>
    </section>
  );
}

EventRatingBreakdown.propTypes = {
  eventId: PropTypes.string.isRequired,
  eventTitle: PropTypes.string,
  onClose: PropTypes.func,
};
