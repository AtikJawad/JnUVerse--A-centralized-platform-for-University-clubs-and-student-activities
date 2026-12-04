import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { Link } from "react-router-dom";
import api, { extractErrorMessage, fetchAllPages } from "../services/api";
import Navbar from "../components/Navbar";
import ClubLogo from "../components/ClubLogo";
import LoadingState from "../components/LoadingState";
import ConfirmDialog from "../components/ConfirmDialog";
import Toast from "../components/Toast";
import { getClubTheme } from "../utils/clubCategory";

// Floating club-type icons behind the My Clubs hero (walkthrough screen 15): spread over the whole banner,
// fainter near the centred text; on a phone only the top corners stay, faded.
const HERO_ICONS = [
  { icon: "code", pos: "top-[10%] left-[4%]", color: "text-primary", anim: "anim-float-1", opacity: 0.9, delay: "0s" },
  { icon: "precision_manufacturing", pos: "top-[50%] left-[10%]", color: "text-indigo-600", anim: "anim-float-2", opacity: 0.85, delay: "-1.5s", hide: "hidden sm:flex" },
  { icon: "record_voice_over", pos: "top-[30%] left-[18%]", color: "text-violet-600", anim: "anim-float-3", opacity: 0.55, delay: "-3s", hide: "hidden md:flex" },
  { icon: "photo_camera", pos: "bottom-[8%] left-[24%]", color: "text-orange-600", anim: "anim-float-1", opacity: 0.6, delay: "-2s", hide: "hidden sm:flex" },
  { icon: "theater_comedy", pos: "top-[6%] left-[30%]", color: "text-pink-600", anim: "anim-float-2", opacity: 0.45, delay: "-0.8s", hide: "hidden lg:flex" },
  { icon: "music_note", pos: "top-[4%] right-[30%]", color: "text-fuchsia-600", anim: "anim-float-3", opacity: 0.45, delay: "-2.4s", hide: "hidden lg:flex" },
  { icon: "sports_soccer", pos: "top-[12%] right-[5%]", color: "text-amber-600", anim: "anim-float-2", opacity: 0.9, delay: "-1s" },
  { icon: "eco", pos: "top-[46%] right-[10%]", color: "text-emerald-600", anim: "anim-float-1", opacity: 0.85, delay: "-3.4s", hide: "hidden sm:flex" },
  { icon: "menu_book", pos: "top-[32%] right-[18%]", color: "text-sky-700", anim: "anim-float-3", opacity: 0.55, delay: "-0.4s", hide: "hidden md:flex" },
  { icon: "palette", pos: "bottom-[8%] right-[24%]", color: "text-rose-600", anim: "anim-float-2", opacity: 0.6, delay: "-2.8s", hide: "hidden sm:flex" },
  { icon: "volunteer_activism", pos: "bottom-[10%] left-[5%]", color: "text-lime-700", anim: "anim-float-3", opacity: 0.7, delay: "-4s", hide: "hidden sm:flex" },
  { icon: "public", pos: "bottom-[10%] right-[5%]", color: "text-blue-600", anim: "anim-float-1", opacity: 0.7, delay: "-2.2s", hide: "hidden sm:flex" },
  { icon: "mic", pos: "top-[4%] left-[48%]", color: "text-purple-600", anim: "anim-float-2", opacity: 0.3, delay: "-3.6s", hide: "hidden lg:flex" },
];

/**
 * Magnetic hero icons (walkthrough screen 15, Anik): icons near the mouse are pulled toward it and grow a little;
 * when the mouse leaves they glide back. Moves an outer wrapper, so the gentle float on the bubble keeps running.
 * Off on touch screens and for "reduce motion".
 */
function useMagneticIcons(count) {
  const heroRef = useRef(null);
  const iconRefs = useRef([]);
  const frame = useRef(0);

  const reset = useCallback(() => {
    cancelAnimationFrame(frame.current);
    iconRefs.current.forEach((el) => {
      if (el) el.style.transform = "translate3d(0, 0, 0) scale(1)";
    });
  }, []);

  const onMouseMove = useCallback((e) => {
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const { clientX, clientY } = e;
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      const RADIUS = 320; // px: how far the pull reaches
      const MAX = 56; // px: the most an icon moves
      iconRefs.current.slice(0, count).forEach((el) => {
        if (!el || el.offsetParent === null) return; // hidden on this screen size
        const r = el.getBoundingClientRect();
        // measure from the icon's resting place (undo the current pull)
        const m = /translate3d\(([-\d.]+)px, ([-\d.]+)px/.exec(el.style.transform || "");
        const cx = r.left + r.width / 2 - (m ? parseFloat(m[1]) : 0);
        const cy = r.top + r.height / 2 - (m ? parseFloat(m[2]) : 0);
        const dx = clientX - cx;
        const dy = clientY - cy;
        const pull = Math.max(0, 1 - Math.hypot(dx, dy) / RADIUS);
        const tx = Math.max(-MAX, Math.min(MAX, dx * pull * 0.45));
        const ty = Math.max(-MAX, Math.min(MAX, dy * pull * 0.45));
        el.style.transform = `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0) scale(${(1 + pull * 0.25).toFixed(3)})`;
      });
    });
  }, [count]);

  useEffect(() => () => cancelAnimationFrame(frame.current), []);
  return { heroRef, iconRefs, onMouseMove, onMouseLeave: reset };
}

/** Icon for a club, from its category (same as Explore Clubs). */
const getClubIcon = (club) => (club ? getClubTheme(club).icon : "groups");

export default function MyClubs() {
  const [clubs, setClubs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeFilter, setActiveFilter] = useState("all"); // "all" | "memberships" | "pending" | "following"
  const [searchQuery, setSearchQuery] = useState("");
  const [followLoading, setFollowLoading] = useState({});
  const [toast, setToast] = useState(null); // {type, title, text, image}
  const [confirm, setConfirm] = useState(null); // {kind: "unfollow" | "leave" | "withdraw", club}
  const [busy, setBusy] = useState(false);
  const magnet = useMagneticIcons(HERO_ICONS.length);

  const fetchMyClubs = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      // Load every page: pending requests have no server-side filter, so the
      // full list (annotated with my_membership / is_following) is needed.
      const results = await fetchAllPages("/api/clubs/");
      setClubs(results);
    } catch (err) {
      setError(extractErrorMessage(err, "Failed to load your club memberships."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMyClubs();
  }, [fetchMyClubs]);

  // Subsets based on personal relationship annotations
  const joinedClubs = useMemo(
    () => clubs.filter((c) => c.my_membership === "approved"),
    [clubs]
  );

  const pendingClubs = useMemo(
    () => clubs.filter((c) => c.my_membership === "pending"),
    [clubs]
  );

  const followingClubs = useMemo(
    () => clubs.filter((c) => c.is_following === true),
    [clubs]
  );

  // Union of clubs with any relationship
  const allMyClubs = useMemo(() => {
    const clubMap = new Map();
    [...joinedClubs, ...pendingClubs, ...followingClubs].forEach((c) => {
      clubMap.set(c.slug, c);
    });
    return Array.from(clubMap.values());
  }, [joinedClubs, pendingClubs, followingClubs]);

  const updateClub = (slug, changes) => setClubs((prev) => prev.map((c) => (c.slug === slug ? { ...c, ...changes } : c)));

  // Unfollow asks first (walkthrough screens 13 and 15); following stays one click
  const handleFollowToggle = (club) => {
    if (club.is_following) {
      setConfirm({ kind: "unfollow", club });
      return;
    }
    runFollowToggle(club);
  };

  const runFollowToggle = async (club) => {
    const slug = club.slug;
    setFollowLoading((prev) => ({ ...prev, [slug]: true }));

    try {
      if (club.is_following) {
        await api.delete(`/api/clubs/${slug}/follow/`);
        setClubs((prev) =>
          prev.map((c) =>
            c.slug === slug
              ? {
                  ...c,
                  is_following: false,
                  follower_count: Math.max(0, (c.follower_count || 1) - 1),
                }
              : c
          )
        );
        setToast({ type: "info", title: `Unfollowed ${club.name}`, text: "You won't get its updates any more.", image: club.logo });
      } else {
        const res = await api.post(`/api/clubs/${slug}/follow/`);
        const count = res.data?.follower_count ?? (club.follower_count || 0) + 1;
        setClubs((prev) =>
          prev.map((c) =>
            c.slug === slug
              ? {
                  ...c,
                  is_following: true,
                  follower_count: count,
                }
              : c
          )
        );
        setToast({ type: "success", title: `You're following ${club.name}`, text: "You'll get its updates and follower notices.", image: club.logo });
      }
    } catch (err) {
      setToast({ type: "error", title: "Couldn't update follow", text: extractErrorMessage(err, "Failed to update follow status.") });
    } finally {
      setFollowLoading((prev) => ({ ...prev, [slug]: false }));
    }
  };

  // Membership action on each card (replaces the old "Details" button, walkthrough screen 15)
  const requestToJoin = async (club) => {
    setFollowLoading((prev) => ({ ...prev, [club.slug]: true }));
    try {
      const res = await api.post(`/api/clubs/${club.slug}/membership/`);
      updateClub(club.slug, { my_membership: res.data?.status || "pending" });
      setToast({ type: "success", title: "Request sent", text: `${club.name} will review it.`, image: club.logo });
    } catch (err) {
      setToast({ type: "error", title: "Couldn't send the request", text: extractErrorMessage(err, "Failed to submit membership request.") });
    } finally {
      setFollowLoading((prev) => ({ ...prev, [club.slug]: false }));
    }
  };

  const runConfirm = async () => {
    const { kind, club } = confirm;
    setBusy(true);
    try {
      if (kind === "unfollow") {
        await runFollowToggle(club);
      } else {
        await api.delete(`/api/clubs/${club.slug}/membership/`);
        updateClub(club.slug, { my_membership: null });
        setToast(
          kind === "leave"
            ? { type: "info", title: `You left ${club.name}`, text: "You can ask to join again at any time.", image: club.logo }
            : { type: "info", title: "Request withdrawn", text: `Your request to join ${club.name} was cancelled.`, image: club.logo }
        );
      }
    } catch (err) {
      setToast({ type: "error", title: "Something went wrong", text: extractErrorMessage(err, "Please try again.") });
    } finally {
      setBusy(false);
      setConfirm(null);
    }
  };

  const filteredClubs = useMemo(() => {
    let list = [];
    if (activeFilter === "all") list = allMyClubs;
    else if (activeFilter === "memberships") list = joinedClubs;
    else if (activeFilter === "pending") list = pendingClubs;
    else if (activeFilter === "following") list = followingClubs;

    if (!searchQuery.trim()) return list;
    const q = searchQuery.toLowerCase();
    return list.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        (c.description && c.description.toLowerCase().includes(q))
    );
  }, [activeFilter, allMyClubs, joinedClubs, pendingClubs, followingClubs, searchQuery]);

  return (
    <div className="min-h-screen bg-canvas-base text-on-surface antialiased flex flex-col justify-between selection:bg-surface-variant selection:text-primary">
      <Navbar />

      <main className="w-full pt-20 bg-canvas-base flex-1">
        <div className="w-full max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-12 py-8 flex flex-col gap-8">
          {/* HERO BANNER: centred text, club-type icons floating behind it (walkthrough screen 15, Anik) */}
          <section
            ref={magnet.heroRef}
            onMouseMove={magnet.onMouseMove}
            onMouseLeave={magnet.onMouseLeave}
            className="relative isolate overflow-hidden rounded-3xl lg:rounded-[2.5rem] bg-gradient-to-br from-[#e8ecff] via-[#f0f3ff] to-[#e4e9fc] border border-white/80 shadow-elevated px-6 py-14 sm:px-10 lg:py-20"
          >
            <div className="absolute -top-24 -right-24 w-80 h-80 rounded-full bg-primary/10 blur-3xl pointer-events-none -z-20" />
            <div className="absolute -bottom-24 -left-24 w-80 h-80 rounded-full bg-secondary/15 blur-3xl pointer-events-none -z-20" />
            <div className="absolute inset-0 -z-10 pointer-events-none opacity-50 sm:opacity-100" aria-hidden="true">
              {HERO_ICONS.map((it, i) => (
                // outer: position + the mouse pull; inner: the gentle float
                <span
                  key={it.icon}
                  ref={(el) => (magnet.iconRefs.current[i] = el)}
                  className={`absolute ${it.pos} ${it.hide || "flex"} transition-transform duration-500 ease-out will-change-transform`}
                >
                  <span
                    className={`${it.anim} w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-white/80 backdrop-blur-sm shadow-[0_10px_25px_-8px_rgba(43,52,185,0.25)] flex items-center justify-center ${it.color}`}
                    style={{ opacity: it.opacity, animationDelay: it.delay }}
                  >
                    <span className="material-symbols-outlined text-[26px] sm:text-[28px]">{it.icon}</span>
                  </span>
                </span>
              ))}
            </div>

            <div className="relative z-10 max-w-2xl mx-auto flex flex-col items-center text-center">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-surface-white/85 w-fit mb-4 shadow-xs">
                <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
                <span className="text-xs text-primary font-bold tracking-wider uppercase">Your Campus Community</span>
              </div>
              <h1 className="text-3xl sm:text-4xl lg:text-[52px] lg:leading-[60px] text-on-surface tracking-tight font-extrabold leading-tight">
                Your clubs,{" "}
                <span className="bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">your community.</span>
              </h1>
              <p className="text-base sm:text-lg text-text-muted mt-4 leading-relaxed max-w-xl">
                Keep track of your memberships, discover your communities, and stay connected with the clubs you care about at Jagannath University.
              </p>
              <Link
                to="/clubs"
                className="mt-7 inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-primary text-white text-sm font-bold shadow-md hover:bg-primary-hover hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200"
              >
                <span>Explore Clubs</span>
                <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
              </Link>
            </div>
          </section>

          {/* MEMBERSHIP OVERVIEW METRICS ROW (3 Cards - Direct from Stitch) */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Metric 1: Approved Memberships */}
            <div className="p-6 rounded-2xl bg-surface-white shadow-[0_4px_20px_-2px_rgba(43,52,185,0.04)] border border-border-subtle hover:-translate-y-1 transition-all duration-200 flex flex-col justify-between">
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-xs uppercase tracking-wider text-text-muted font-bold block mb-1">
                    Memberships
                  </span>
                  <span className="text-[40px] leading-tight text-on-surface font-extrabold tracking-tight">
                    {joinedClubs.length}
                  </span>
                </div>
                <div className="w-12 h-12 rounded-xl bg-surface-lavender text-primary flex items-center justify-center">
                  <span className="material-symbols-outlined text-[24px]">verified_user</span>
                </div>
              </div>
              <div className="flex items-center gap-2 mt-4 pt-2 border-t border-border-subtle/60">
                <span className="w-1.5 h-1.5 rounded-full bg-primary" />
                <span className="text-xs text-text-muted">Member-only notices &amp; club activity</span>
              </div>
            </div>

            {/* Metric 2: Pending Requests */}
            <div className="p-6 rounded-2xl bg-surface-white shadow-[0_4px_20px_-2px_rgba(43,52,185,0.04)] border border-border-subtle hover:-translate-y-1 transition-all duration-200 flex flex-col justify-between">
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-xs uppercase tracking-wider text-text-muted font-bold block mb-1">
                    Pending Requests
                  </span>
                  <span className="text-[40px] leading-tight text-on-surface font-extrabold tracking-tight">
                    {pendingClubs.length}
                  </span>
                </div>
                <div className="w-12 h-12 rounded-xl bg-surface-container text-on-secondary-container flex items-center justify-center">
                  <span className="material-symbols-outlined text-[24px]">hourglass_top</span>
                </div>
              </div>
              <div className="flex items-center gap-2 mt-4 pt-2 border-t border-border-subtle/60">
                <span className="w-1.5 h-1.5 rounded-full bg-secondary" />
                <span className="text-xs text-text-muted">Awaiting operator review</span>
              </div>
            </div>

            {/* Metric 3: Following */}
            <div className="p-6 rounded-2xl bg-surface-white shadow-[0_4px_20px_-2px_rgba(43,52,185,0.04)] border border-border-subtle hover:-translate-y-1 transition-all duration-200 flex flex-col justify-between">
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-xs uppercase tracking-wider text-text-muted font-bold block mb-1">
                    Following
                  </span>
                  <span className="text-[40px] leading-tight text-on-surface font-extrabold tracking-tight">
                    {followingClubs.length}
                  </span>
                </div>
                <div className="w-12 h-12 rounded-xl bg-surface-container-low text-primary flex items-center justify-center">
                  <span className="material-symbols-outlined text-[24px]">star</span>
                </div>
              </div>
              <div className="flex items-center gap-2 mt-4 pt-2 border-t border-border-subtle/60">
                <span className="w-1.5 h-1.5 rounded-full bg-primary" />
                <span className="text-xs text-text-muted">Clubs in your campus feed</span>
              </div>
            </div>
          </div>

          {/* FILTER BAR & VIEW CONTROLS (Direct from Stitch) */}
          <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 bg-surface-white p-4 rounded-2xl border border-border-subtle shadow-xs">
            {/* Primary Filter Tabs */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1 xl:pb-0" id="filter-tabs">
              <button
                type="button"
                onClick={() => setActiveFilter("all")}
                className={`px-4 py-2 rounded-full text-xs font-bold transition-all whitespace-nowrap ${
                  activeFilter === "all"
                    ? "bg-surface-lavender text-primary shadow-xs hover:bg-surface-variant hover:shadow-sm"
                    : "text-text-muted hover:text-on-surface hover:bg-surface-container-low"
                }`}
              >
                All My Clubs <span className="ml-1 opacity-75">({allMyClubs.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveFilter("memberships")}
                className={`px-4 py-2 rounded-full text-xs font-bold transition-all whitespace-nowrap ${
                  activeFilter === "memberships"
                    ? "bg-surface-lavender text-primary shadow-xs hover:bg-surface-variant hover:shadow-sm"
                    : "text-text-muted hover:text-on-surface hover:bg-surface-container-low"
                }`}
              >
                Memberships <span className="ml-1 opacity-75">({joinedClubs.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveFilter("pending")}
                className={`px-4 py-2 rounded-full text-xs font-bold transition-all whitespace-nowrap ${
                  activeFilter === "pending"
                    ? "bg-surface-lavender text-primary shadow-xs hover:bg-surface-variant hover:shadow-sm"
                    : "text-text-muted hover:text-on-surface hover:bg-surface-container-low"
                }`}
              >
                Pending Requests <span className="ml-1 opacity-75">({pendingClubs.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveFilter("following")}
                className={`px-4 py-2 rounded-full text-xs font-bold transition-all whitespace-nowrap ${
                  activeFilter === "following"
                    ? "bg-surface-lavender text-primary shadow-xs hover:bg-surface-variant hover:shadow-sm"
                    : "text-text-muted hover:text-on-surface hover:bg-surface-container-low"
                }`}
              >
                Following <span className="ml-1 opacity-75">({followingClubs.length})</span>
              </button>
            </div>

            {/* Filter Search Input */}
            <div className="relative min-w-[240px]">
              <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted text-[18px]">
                search
              </span>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter your clubs..."
                aria-label="Filter your clubs"
                className="w-full h-10 pl-10 pr-4 rounded-xl bg-canvas-base text-on-surface text-xs focus:outline-none focus:bg-surface-white focus:ring-2 focus:ring-primary/20 transition-all border border-border-subtle/80 placeholder:text-text-muted"
              />
            </div>
          </div>

          {/* Loading State */}
          {loading && <LoadingState message="Loading your club relationships..." />}

          {/* Error Alert */}
          {!loading && error && (
            <div className="p-8 bg-error-container/20 rounded-2xl border border-error-container text-center">
              <span className="material-symbols-outlined text-error text-[32px] mb-2">cloud_off</span>
              <h3 className="text-base font-bold text-on-surface">Unable to load memberships</h3>
              <p className="text-xs text-text-muted mt-1">{error}</p>
              <button
                type="button"
                onClick={fetchMyClubs}
                className="mt-4 px-5 py-2 rounded-full bg-primary text-white text-xs font-bold shadow-xs"
              >
                Retry
              </button>
            </div>
          )}

          {/* EMPTY STATE (Direct from Stitch) */}
          {!loading && !error && filteredClubs.length === 0 && (
            <div className="flex flex-col items-center justify-center p-14 bg-surface-white border border-border-subtle rounded-3xl text-center shadow-xs">
              <div className="w-16 h-16 rounded-2xl bg-surface-lavender text-primary flex items-center justify-center mb-4">
                <span className="material-symbols-outlined text-[32px]">groups</span>
              </div>
              <h3 className="text-lg font-bold text-on-surface mb-1">
                {activeFilter === "memberships"
                  ? "No approved memberships yet"
                  : activeFilter === "pending"
                  ? "No pending membership applications"
                  : activeFilter === "following"
                  ? "You are not following any clubs yet"
                  : "No clubs in this view"}
              </h3>
              <p className="text-xs text-text-muted max-w-sm mb-6 leading-relaxed">
                Explore the campus club registry to discover research societies, debating circles, cultural groups, and athletic teams.
              </p>
              <Link
                to="/clubs"
                className="px-6 py-2.5 rounded-full bg-primary hover:bg-primary-hover text-white text-xs font-bold shadow-sm transition-all flex items-center gap-2"
              >
                <span>Browse Club Directory</span>
                <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
              </Link>
            </div>
          )}

          {/* MAIN CLUBS GRID (LIVE DATA - Direct from Stitch) */}
          {!loading && !error && filteredClubs.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredClubs.map((club) => {
                const icon = getClubIcon(club);

                return (
                  <div
                    key={club.slug}
                    className="p-6 rounded-2xl bg-surface-white shadow-[0_4px_20px_-2px_rgba(43,52,185,0.04)] border border-border-subtle hover:-translate-y-1 transition-all duration-200 flex flex-col justify-between"
                  >
                    <div>
                      {/* Header: Logo, Chartered, Member status */}
                      <div className="flex items-start justify-between gap-3 mb-4">
                        <ClubLogo
                          src={club.logo}
                          name={club.name}
                          className="w-14 h-14 rounded-2xl bg-surface-lavender text-primary flex items-center justify-center shrink-0 shadow-xs"
                        >
                          <span className="material-symbols-outlined text-[28px]">{icon}</span>
                        </ClubLogo>
                        <div className="flex flex-col items-end gap-1.5">
                          {club.my_membership === "approved" && (
                            <span className="px-2.5 py-0.5 rounded-full bg-surface-lavender text-primary text-[11px] font-bold flex items-center gap-1">
                              <span className="material-symbols-outlined text-[14px]">check_circle</span>
                              Member
                            </span>
                          )}
                          {club.my_membership === "pending" && (
                            <span className="px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 text-[11px] font-bold flex items-center gap-1">
                              <span className="material-symbols-outlined text-[14px]">hourglass_empty</span>
                              Request pending
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Titles & Meta */}
                      <div className="mb-2">
                        <h3 className="text-lg font-bold text-on-surface tracking-tight truncate">
                          {club.name}
                        </h3>
                      </div>

                      {/* Description */}
                      <p className="text-xs text-text-muted line-clamp-2 mb-4 leading-relaxed">
                        {club.description || "No description yet."}
                      </p>

                      {/* Metrics line */}
                      <div className="flex items-center gap-2 text-xs text-on-surface-variant py-2 px-3 rounded-xl bg-surface-container-low mb-4">
                        <span className="material-symbols-outlined text-[16px] text-primary">groups</span>
                        <span>{club.follower_count || 0} Followers</span>
                        <span className="text-outline-variant">•</span>
                        <span>{club.member_count || 0} Members</span>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex flex-col gap-2 pt-2 border-t border-border-subtle/60">
                      <div className="grid grid-cols-2 gap-2">
                        <Link
                          to={`/clubs/${club.slug}`}
                          className="px-4 py-2 rounded-full bg-surface-container-low hover:bg-surface-lavender hover:text-primary text-on-surface text-xs font-semibold text-center transition-colors"
                        >
                          View Club
                        </Link>
                        {club.my_membership === "approved" ? (
                          <button
                            type="button"
                            onClick={() => setConfirm({ kind: "leave", club })}
                            className="px-4 py-2 rounded-full bg-rose-50 hover:bg-rose-100 text-rose-600 text-xs font-semibold text-center transition-colors"
                          >
                            Leave club
                          </button>
                        ) : club.my_membership === "pending" ? (
                          <button
                            type="button"
                            onClick={() => setConfirm({ kind: "withdraw", club })}
                            className="px-4 py-2 rounded-full bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-semibold text-center transition-colors"
                          >
                            Withdraw request
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => requestToJoin(club)}
                            disabled={followLoading[club.slug]}
                            className="px-4 py-2 rounded-full bg-primary hover:bg-primary-hover text-white text-xs font-bold text-center shadow-xs hover:shadow-md transition-all disabled:opacity-60"
                          >
                            Request to join
                          </button>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => handleFollowToggle(club)}
                        disabled={followLoading[club.slug]}
                        className={`w-full py-2 rounded-full text-xs font-bold flex items-center justify-center gap-1.5 transition-colors ${
                          club.is_following
                            ? "bg-surface-lavender text-primary hover:bg-surface-variant"
                            : "bg-surface-white border border-border-subtle text-on-surface hover:bg-surface-lavender"
                        }`}
                      >
                        <span className="material-symbols-outlined text-[16px]">
                          {club.is_following ? "check" : "add"}
                        </span>
                        <span>{club.is_following ? "Following" : "Follow"}</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </main>

      {confirm && (
        <ConfirmDialog
          icon={confirm.kind === "unfollow" ? "notifications_off" : confirm.kind === "leave" ? "logout" : "undo"}
          image={confirm.club.logo}
          title={
            confirm.kind === "unfollow"
              ? `Unfollow ${confirm.club.name}?`
              : confirm.kind === "leave"
                ? `Leave ${confirm.club.name}?`
                : "Withdraw your request?"
          }
          body={
            confirm.kind === "unfollow"
              ? "Are you sure you want to unfollow? You will stop getting this club's updates and follower notices. You can follow again at any time."
              : confirm.kind === "leave"
                ? "You will stop getting member-only notices, and you will need to ask again if you want to rejoin."
                : `Your request to join ${confirm.club.name} will be cancelled. You can ask again later.`
          }
          confirmLabel={confirm.kind === "unfollow" ? "Unfollow" : confirm.kind === "leave" ? "Leave club" : "Withdraw request"}
          busy={busy}
          onConfirm={runConfirm}
          onCancel={() => setConfirm(null)}
        />
      )}

      {toast && (
        <Toast
          key={`${toast.title}${toast.text}`}
          type={toast.type}
          title={toast.title}
          message={toast.text}
          image={toast.image}
          onClose={() => setToast(null)}
        />
      )}

      <footer className="w-full bg-surface-container-low border-t border-border-subtle mt-16">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-text-muted">
            <p>© 2026 JnUVerse · A student project for Jagannath University</p>
            <p>Centralized Student &amp; Club Portal</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
