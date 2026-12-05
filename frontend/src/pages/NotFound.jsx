import { Link, useLocation } from "react-router-dom";
import Navbar from "../components/Navbar";
import HandIcon from "../components/HandIcon";

/**
 * NotFound — Week 9 Stage 2
 * Unknown URLs show this page (Stitch empty-state style) instead of silently redirecting.
 * Walkthrough screen 10: friendlier words, "Back to home" + Explore clubs + Events, footer.
 */
const secondary =
  "inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-surface-lavender text-primary text-xs font-bold hover:bg-surface-variant hover:shadow-md hover:-translate-y-0.5 transition-all";

export default function NotFound() {
  const location = useLocation();

  return (
    <div className="min-h-screen bg-canvas-base text-on-surface antialiased flex flex-col">
      <Navbar />
      <main className="w-full pt-20 flex-1 flex items-center justify-center px-5">
        <div className="max-w-md w-full flex flex-col items-center text-center p-10 sm:p-12 bg-surface-white rounded-3xl shadow-[0_4px_24px_rgba(43,52,185,0.04)] my-12">
          <div className="w-20 h-20 rounded-full flex items-center justify-center text-primary-container mb-4 bg-surface-white border border-border-subtle shadow-[0_6px_16px_-8px_rgba(43,52,185,0.25)]">
            <HandIcon name="travel_explore" className="w-[52px] h-[52px] text-[40px]" />
          </div>
          <span className="text-[11px] uppercase tracking-wider font-bold text-primary mb-1">Error 404</span>
          <h1 className="text-xl font-bold text-on-surface mb-2">We couldn&apos;t find that page.</h1>
          <p className="text-[15px] leading-6 text-text-muted mb-1">
            <code className="px-1.5 py-0.5 rounded bg-canvas-base text-[13px] break-all">{location.pathname}</code>
          </p>
          <p className="text-[15px] leading-6 text-text-muted mb-6">
            The link may be old or mistyped. Here&apos;s where you can go instead:
          </p>
          {/* "/" is the public home page for visitors and the dashboard for signed-in users */}
          <Link
            to="/"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-primary-container text-on-primary text-sm font-bold shadow-sm hover:bg-primary-hover hover:shadow-md hover:-translate-y-0.5 transition-all"
          >
            <span className="material-symbols-outlined text-[18px]">home</span>
            Back to home
          </Link>
          <div className="flex flex-wrap items-center justify-center gap-2 mt-3">
            <Link to="/clubs" className={secondary}>
              <span className="material-symbols-outlined text-[16px]">groups</span>
              Explore clubs
            </Link>
            <Link to="/events" className={secondary}>
              <span className="material-symbols-outlined text-[16px]">event</span>
              Events
            </Link>
          </div>
        </div>
      </main>

      <footer className="w-full bg-surface-container-low border-t border-border-subtle">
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
