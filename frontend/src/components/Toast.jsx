import { useEffect } from "react";
import PropTypes from "prop-types";

const TONES = {
  success: { icon: "check_circle", badge: "bg-emerald-500", ring: "bg-emerald-50 text-emerald-600", bar: "bg-emerald-500" },
  info: { icon: "info", badge: "bg-primary", ring: "bg-surface-lavender text-primary", bar: "bg-primary" },
  error: { icon: "error", badge: "bg-rose-500", ring: "bg-rose-50 text-rose-600", bar: "bg-rose-500" },
};
const DEFAULT_TITLES = { success: "Done", info: "Updated", error: "Something went wrong" };

/**
 * A modern toast (walkthrough screen 13): slides in at the top right (full width on a phone), an optional
 * image (e.g. the club's logo) with a small status badge, a bold title and a short line, a close button and
 * a countdown bar. Closes itself after `duration` ms (errors stay a little longer).
 */
export default function Toast({ type = "success", title, message, image, onClose, duration = 4000 }) {
  const tone = TONES[type] || TONES.info;
  const ms = type === "error" ? duration + 2000 : duration;

  useEffect(() => {
    const timer = setTimeout(onClose, ms);
    return () => clearTimeout(timer);
  }, [onClose, ms, message, title]);

  return (
    <div className="fixed top-24 left-4 right-4 sm:left-auto sm:right-6 sm:w-[380px] z-[70] jv-toast-in" role={type === "error" ? "alert" : "status"}>
      <div className="relative overflow-hidden rounded-2xl bg-surface-white/95 backdrop-blur-xl border border-border-subtle shadow-[0_20px_45px_-12px_rgba(43,52,185,0.28)]">
        <div className="flex items-start gap-3.5 p-4 pr-3">
          <div className="relative shrink-0">
            {image ? (
              <img src={image} alt="" className="w-11 h-11 rounded-xl object-cover shadow-sm" />
            ) : (
              <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${tone.ring}`}>
                <span className="material-symbols-outlined text-[24px]">{tone.icon}</span>
              </div>
            )}
            {image && (
              <span className={`absolute -bottom-1 -right-1 w-5 h-5 rounded-full ${tone.badge} text-white flex items-center justify-center ring-2 ring-white`}>
                <span className="material-symbols-outlined text-[13px]">{type === "error" ? "priority_high" : type === "info" ? "remove" : "check"}</span>
              </span>
            )}
          </div>
          <div className="flex-1 min-w-0 pt-0.5">
            <p className="text-sm font-bold text-on-surface leading-snug">{title || DEFAULT_TITLES[type]}</p>
            {message && <p className="text-xs text-text-muted mt-0.5 leading-relaxed">{message}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close message"
            className="w-7 h-7 shrink-0 rounded-full flex items-center justify-center text-text-muted hover:text-on-surface hover:bg-surface-lavender transition-colors"
          >
            <span className="material-symbols-outlined text-[18px]">close</span>
          </button>
        </div>
        {/* countdown */}
        <div className="h-1 w-full bg-surface-lavender/60">
          <div className={`h-full ${tone.bar} jv-countdown`} style={{ animationDuration: `${ms}ms` }} />
        </div>
      </div>
    </div>
  );
}

Toast.propTypes = {
  type: PropTypes.oneOf(["success", "info", "error"]),
  title: PropTypes.string,
  message: PropTypes.string,
  image: PropTypes.string,
  onClose: PropTypes.func.isRequired,
  duration: PropTypes.number,
};
