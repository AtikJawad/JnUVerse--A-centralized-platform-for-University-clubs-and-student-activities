import { useState, useEffect, useCallback, useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import api, { extractErrorMessage, interestsAPI } from "../services/api";
import Navbar from "../components/Navbar";
import ClubLogo from "../components/ClubLogo";
import ConfirmDialog from "../components/ConfirmDialog";
import Toast from "../components/Toast";
import InterestTags from "../components/InterestTags";
import { HERO_TILES_LEFT, HERO_TILES_RIGHT, HeroTile } from "../components/HeroTiles";
import { getClubTheme, interestNames } from "../utils/clubCategory";
import useMagnetic from "../hooks/useMagnetic";
import HandIcon from "../components/HandIcon";

// Stitch Explore Clubs Filter Categories (Exact order from Reference Image)
const CATEGORIES = [
  { id: "all", label: "All Clubs" },
  { id: "academic", label: "Academic" },
  { id: "cultural", label: "Cultural" },
  { id: "sports", label: "Sports" },
  { id: "social", label: "Social & Volunteering" },
  { id: "technology", label: "Technology" },
];

// Student "Show" switch above the grid (walkthrough 6b)
const SHOW_OPTIONS = [
  { id: "all", label: "All" },
  { id: "following", label: "Following" },
  { id: "member", label: "My clubs" },
];

const HERO_TILES = [...HERO_TILES_LEFT, ...HERO_TILES_RIGHT];

/** Up to two of the club's interests for the small tag on a card, e.g. "Robotics · Technology". */
const clubTagLabel = (club) => interestNames(club).slice(0, 2).join(" · ");

export default function ExploreClubs() {
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [clubs, setClubs] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(12);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [activeCategory, setActiveCategory] = useState("all");
  const [sortBy, setSortBy] = useState("popularity");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [followLoading, setFollowLoading] = useState({});
  const [feedbackMessage, setFeedbackMessage] = useState(null);
  const [showFilter, setShowFilter] = useState("all"); // students: "all" | "following" | "member"
  const [myInterests, setMyInterests] = useState([]); // the student's interest names, lower case
  const [joinTarget, setJoinTarget] = useState(null); // club for the "Request to join" popup
  const isStudent = isAuthenticated && user?.role === "student";
  const magnet = useMagnetic(HERO_TILES.length, { radius: 260, max: 22, strength: 0.3, grow: 0.06 });

  // The student's interests, for "Picked for you" and the "Matches your interests" tag
  useEffect(() => {
    if (!isStudent) {
      setMyInterests([]);
      return;
    }
    interestsAPI
      .getMine()
      .then((res) => setMyInterests((res.data?.interests || []).map((i) => String(i.name).toLowerCase())))
      .catch(() => setMyInterests([]));
  }, [isStudent]);

  /** Names of the club's interests the student shares, e.g. ["Debate", "Literature"]. */
  const sharedInterests = useCallback(
    (club) => interestNames(club).filter((n) => myInterests.includes(n.toLowerCase())),
    [myInterests]
  );

  // Fetch clubs from DRF backend
  const fetchClubs = useCallback(
    async (currentPage = 1, search = "") => {
      setLoading(true);
      setError("");

      try {
        const params = {
          page: currentPage,
          page_size: pageSize,
        };
        if (search.trim()) {
          params.search = search.trim();
        }

        const response = await api.get("/api/clubs/", { params });
        const data = response.data;

        if (Array.isArray(data)) {
          setClubs(data);
          setTotalCount(data.length);
        } else if (data?.results) {
          setClubs(data.results);
          setTotalCount(data.count || data.results.length);
        } else {
          setClubs([]);
          setTotalCount(0);
        }
      } catch (err) {
        setError(extractErrorMessage(err, "Failed to load club directory."));
      } finally {
        setLoading(false);
      }
    },
    [pageSize]
  );

  useEffect(() => {
    fetchClubs(page, searchQuery);
  }, [fetchClubs, page, searchQuery]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    setSearchQuery(searchInput);
  };

  const handleResetFilters = () => {
    setSearchInput("");
    setSearchQuery("");
    setActiveCategory("all");
    setPage(1);
  };

  // Follow / Unfollow Toggle
  // Unfollow asks first (walkthrough screen 13); following stays one click
  const [unfollowTarget, setUnfollowTarget] = useState(null);
  const handleFollowToggle = (club) => {
    if (isAuthenticated && user?.role === "student" && club.is_following) {
      setUnfollowTarget(club);
      return;
    }
    runFollowToggle(club);
  };

  const runFollowToggle = async (club) => {
    if (!isAuthenticated) {
      navigate("/login", { state: { from: { pathname: "/clubs" } } });
      return;
    }

    if (user?.role === "club_operator") {
      setFeedbackMessage({
        type: "info",
        text: "Club operators cannot follow societies. Please log in with a Student account.",
      });
      return;
    }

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
        setFeedbackMessage({ type: "info", title: `Unfollowed ${club.name}`, text: "You won't get its updates any more.", image: club.logo });
      } else {
        const res = await api.post(`/api/clubs/${slug}/follow/`);
        const updatedCount = res.data?.follower_count ?? (club.follower_count || 0) + 1;
        setClubs((prev) =>
          prev.map((c) =>
            c.slug === slug
              ? {
                  ...c,
                  is_following: true,
                  follower_count: updatedCount,
                }
              : c
          )
        );
        setFeedbackMessage({ type: "success", title: `You're following ${club.name}`, text: "You'll get its updates and follower notices.", image: club.logo });
      }
    } catch (err) {
      setFeedbackMessage({
        type: "error",
        text: extractErrorMessage(err, "Failed to update follow status."),
      });
    } finally {
      setFollowLoading((prev) => ({ ...prev, [slug]: false }));
    }
  };

  // "Request to join" on the featured club: asks first, then sends the request (walkthrough 6b)
  const requestToJoin = async (club) => {
    setFollowLoading((prev) => ({ ...prev, [club.slug]: true }));
    try {
      const res = await api.post(`/api/clubs/${club.slug}/membership/`);
      setClubs((prev) => prev.map((c) => (c.slug === club.slug ? { ...c, my_membership: res.data?.status || "pending" } : c)));
      setFeedbackMessage({ type: "success", title: "Request sent", text: `${club.name} will review it.`, image: club.logo });
    } catch (err) {
      setFeedbackMessage({ type: "error", title: "Couldn't send the request", text: extractErrorMessage(err, "Failed to submit membership request.") });
    } finally {
      setFollowLoading((prev) => ({ ...prev, [club.slug]: false }));
    }
  };

  const askToJoin = (club) => {
    if (!isAuthenticated) {
      navigate("/login", { state: { from: { pathname: "/clubs" } } });
      return;
    }
    setJoinTarget(club);
  };

  // Client-side category filtering and sorting against verified API attributes
  const filteredClubs = useMemo(() => {
    let result = [...clubs];

    // Real-time client search filter if user types in search box
    const query = (searchQuery || searchInput).toLowerCase().trim();
    if (query) {
      result = result.filter((c) => {
        const text = `${c.name || ""} ${c.description || ""} ${c.slug || ""} ${interestNames(c).join(" ")}`.toLowerCase();
        return text.includes(query);
      });
    }

    // Category filter: the same theme as the card label (interests first, then whole words)
    if (activeCategory !== "all") {
      result = result.filter((c) => getClubTheme(c).filter === activeCategory);
    }

    // Student "Show" switch: clubs they follow, or clubs they are a member of
    if (showFilter === "following") result = result.filter((c) => c.is_following);
    if (showFilter === "member") result = result.filter((c) => c.my_membership === "approved");

    // Sorting according to Stitch sort options
    if (sortBy === "popularity") {
      result.sort((a, b) => (b.follower_count || 0) - (a.follower_count || 0));
    } else if (sortBy === "name") {
      result.sort((a, b) => a.name.localeCompare(b.name));
    } else if (sortBy === "recent") {
      result.sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0));
    }

    return result;
  }, [clubs, searchQuery, searchInput, activeCategory, sortBy, showFilter]);

  // Featured club. Visitors: the most-followed club. Students (walkthrough 6b): "Picked for you", a club
  // they don't follow or belong to that shares the most of their interests; else the most-followed one
  // they're not in; if they're in every club, the most-followed club as for visitors.
  const { featuredClub, pickedForYou } = useMemo(() => {
    if (!clubs || clubs.length === 0) return { featuredClub: null, pickedForYou: false };
    const byFollowers = (a, b) => (b.follower_count || 0) - (a.follower_count || 0);
    if (isStudent) {
      const notMine = clubs.filter((c) => !c.is_following && !c.my_membership);
      const ranked = [...notMine].sort((a, b) => sharedInterests(b).length - sharedInterests(a).length || byFollowers(a, b));
      if (ranked.length > 0) return { featuredClub: ranked[0], pickedForYou: true };
    }
    return { featuredClub: [...clubs].sort(byFollowers)[0], pickedForYou: false };
  }, [clubs, isStudent, sharedInterests]);
  const featuredShared = featuredClub && pickedForYou ? sharedInterests(featuredClub) : [];

  const featuredTheme = useMemo(() => {
    return featuredClub ? getClubTheme(featuredClub) : null;
  }, [featuredClub]);

  const totalPages = Math.ceil(totalCount / pageSize);

  return (
    <div className="min-h-screen bg-canvas-base text-on-surface antialiased flex flex-col justify-between selection:bg-surface-variant selection:text-primary">
      <Navbar />
      {unfollowTarget && (
        <ConfirmDialog
          icon="notifications_off"
          image={unfollowTarget.logo}
          title={`Unfollow ${unfollowTarget.name}?`}
          body="Are you sure you want to unfollow? You will stop getting this club's updates and follower notices. You can follow again at any time."
          confirmLabel="Unfollow"
          busy={Boolean(followLoading[unfollowTarget.slug])}
          onConfirm={async () => {
            await runFollowToggle(unfollowTarget);
            setUnfollowTarget(null);
          }}
          onCancel={() => setUnfollowTarget(null)}
        />
      )}

      {joinTarget && (
        <ConfirmDialog
          icon="group_add"
          image={joinTarget.logo}
          title={`Ask to join ${joinTarget.name}?`}
          body="The club's operator will review your request. You'll get a notification when they decide, and you can withdraw it from My Clubs."
          confirmLabel="Send request"
          busy={Boolean(followLoading[joinTarget.slug])}
          danger={false}
          onConfirm={async () => {
            await requestToJoin(joinTarget);
            setJoinTarget(null);
          }}
          onCancel={() => setJoinTarget(null)}
        />
      )}

      <main className="w-full pt-20 bg-canvas-base flex-1">
        {/* Floating Feedback Notification */}
        {feedbackMessage && (
          <Toast
            key={feedbackMessage.text}
            type={feedbackMessage.type === "error" ? "error" : feedbackMessage.type === "success" ? "success" : "info"}
            title={feedbackMessage.title}
            message={feedbackMessage.text}
            image={feedbackMessage.image}
            onClose={() => setFeedbackMessage(null)}
          />
        )}

        {/* Top Atmospheric Gradient Canvas with Ambient Blobs */}
        <div className="w-full relative overflow-hidden pb-16">
          <div className="absolute -top-32 right-10 w-96 h-96 rounded-full bg-secondary-container/20 blur-3xl pointer-events-none -z-10" />
          <div className="absolute top-20 -left-20 w-80 h-80 rounded-full bg-tertiary-fixed-dim/25 blur-3xl pointer-events-none -z-10" />

          <div className="max-w-[1360px] 2xl:max-w-[1840px] mx-auto px-5 md:px-10 lg:px-16 2xl:px-[100px] pt-8 lg:pt-10 2xl:pt-[65px] flex flex-col gap-10 2xl:gap-14">
            {/* Hero banner (walkthrough 6b, Anik): a soft lavender banner like My Clubs, about the same height;
                the six category tiles on the right are drawn toward the mouse */}
            <section
              onMouseMove={magnet.onMouseMove}
              onMouseLeave={magnet.onMouseLeave}
              className="relative isolate overflow-hidden rounded-3xl lg:rounded-[2.5rem] bg-gradient-to-br from-[#e8ecff] via-[#f0f3ff] to-[#e4e9fc] border border-white/80 shadow-elevated px-6 py-10 sm:px-10 sm:py-14 lg:px-14 lg:py-20 xl:px-12 xl:py-24"
            >
              <div className="absolute -top-24 -right-24 w-80 h-80 rounded-full bg-primary/10 blur-3xl pointer-events-none -z-10" />
              <div className="absolute -bottom-24 -left-24 w-80 h-80 rounded-full bg-secondary/15 blur-3xl pointer-events-none -z-10" />

              <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_480px] gap-10 2xl:gap-14 items-center w-full">
                <div className="flex flex-col gap-3.5 2xl:gap-5 w-full min-w-0">
                  <div className="inline-flex items-center gap-2 self-start px-3.5 py-1.5 2xl:px-4 2xl:py-2 rounded-full bg-surface-white/85 shadow-xs text-primary font-bold text-[11px] 2xl:text-xs tracking-widest uppercase">
                    <span className="w-1.5 h-1.5 2xl:w-2 2xl:h-2 rounded-full bg-primary animate-pulse" />
                    Find your community
                  </div>
                  <h1 className="text-3xl sm:text-5xl lg:text-[46px] xl:text-[50px] 2xl:text-[64px] text-on-surface tracking-tight 2xl:tracking-[-0.03em] font-extrabold leading-tight lg:leading-[1.18] 2xl:leading-[1.2] w-full">
                    Find your people.{" "}
                    <span className="bg-gradient-to-r from-[#2028C8] via-[#424BD6] to-[#6668E8] bg-clip-text text-transparent">
                      Follow
                    </span>
                    <span className="lg:hidden"> </span>
                    <br className="hidden lg:block" />
                    <span className="inline lg:inline-block lg:mt-1 2xl:mt-2 bg-gradient-to-r from-[#2028C8] via-[#424BD6] to-[#6668E8] bg-clip-text text-transparent">
                      your passion.
                    </span>
                  </h1>
                  <p className="text-base sm:text-lg lg:text-xl 2xl:text-[24px] text-text-muted 2xl:leading-[38px] max-w-xl 2xl:max-w-2xl font-normal">
                    Discover the clubs, communities, and opportunities that make campus life more meaningful at Jagannath University.
                  </p>
                </div>

                {/* the same 6 category tiles as the home page, in two columns (wide screens only), magnetic */}
                <div className="hidden xl:grid grid-cols-2 gap-5 relative" aria-hidden="true">
                  <div className="absolute inset-0 m-auto w-80 h-48 rounded-full bg-gradient-to-tr from-[#3B45D6]/20 via-[#5E67EE]/25 to-[#8A90F5]/15 blur-3xl -z-10 pointer-events-none" />
                  {[HERO_TILES_LEFT, HERO_TILES_RIGHT].map((column, col) => (
                    <div key={col} className="flex flex-col gap-5">
                      {column.map((tile, i) => (
                        <span
                          key={tile.title}
                          ref={(el) => (magnet.itemRefs.current[col * HERO_TILES_LEFT.length + i] = el)}
                          className="block transition-transform duration-500 ease-out will-change-transform"
                        >
                          <HeroTile tile={tile} className="w-full" />
                        </span>
                      ))}
                    </div>
                  ))}
                </div>
              </div>
            </section>

            {/* Integrated Search & Category Filters (Scaled to 102px Target Height on 2K Desktop) */}
            <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4 2xl:gap-6 p-2.5 sm:p-3 2xl:p-[14px] 2xl:min-h-[102px] rounded-2xl 2xl:rounded-[26px] bg-surface-white shadow-[0_4px_24px_-4px_rgba(43,52,185,0.06)]">
              {/* Search Input with Dedicated Search Button */}
              <form onSubmit={handleSearchSubmit} className="relative flex-1 min-w-[280px] 2xl:min-w-[440px] flex items-center">
                <span className="material-symbols-outlined absolute left-4 2xl:left-6 top-1/2 -translate-y-1/2 text-text-muted text-[22px] 2xl:text-[28px] pointer-events-none select-none">
                  search
                </span>
                <input
                  type="text"
                  id="club-search-input"
                  value={searchInput}
                  onChange={(e) => {
                    setSearchInput(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Search clubs by name..."
                  aria-label="Search clubs"
                  className="w-full h-12 sm:h-14 2xl:h-[74px] pl-12 2xl:pl-16 pr-28 sm:pr-32 2xl:pr-40 rounded-xl 2xl:rounded-2xl bg-canvas-base text-on-surface placeholder:text-text-muted text-sm 2xl:text-lg focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all font-medium"
                />
                <button
                  type="submit"
                  id="club-search-submit-btn"
                  aria-label="Search Clubs"
                  className="absolute right-2 sm:right-2.5 2xl:right-3.5 top-1/2 -translate-y-1/2 h-8 sm:h-10 2xl:h-[50px] px-3.5 sm:px-5 2xl:px-7 rounded-lg sm:rounded-xl 2xl:rounded-2xl bg-primary hover:bg-primary-hover active:scale-95 text-white font-bold text-xs sm:text-sm 2xl:text-base flex items-center gap-1.5 transition-all shadow-sm"
                >
                  <span className="material-symbols-outlined text-[16px] sm:text-[18px] 2xl:text-[22px]">search</span>
                  <span>Search</span>
                </button>
              </form>

              {/* Category Filter Chips Carousel (Approx 52px Tall on 2K Desktop) */}
              <div className="flex flex-wrap lg:flex-nowrap items-center gap-1.5 2xl:gap-3 lg:overflow-x-auto pb-1 lg:pb-0 px-1 scrollbar-none shrink-0" id="category-pills">
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      setActiveCategory(cat.id);
                      setPage(1);
                    }}
                    className={`category-chip h-9 sm:h-10 2xl:h-[52px] px-4 sm:px-5 2xl:px-7 rounded-full text-xs 2xl:text-base whitespace-nowrap transition-all flex items-center justify-center shrink-0 ${
                      activeCategory === cat.id
                        ? "bg-primary text-white font-bold shadow-sm hover:bg-primary-hover hover:shadow-md"
                        : "bg-surface-lavender text-on-surface-variant hover:text-primary font-medium"
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Asymmetrical Featured Club Showcase Banner (Exact Reference Match) */}
            {featuredClub && !searchQuery && activeCategory === "all" && showFilter === "all" && !loading && (
              <section className="relative w-full rounded-[28px] sm:rounded-[36px] 2xl:rounded-[40px] bg-gradient-to-br from-[#FAFAFE] via-[#F3F4FD] to-[#ECEEFC] p-6 sm:p-10 lg:p-12 2xl:p-14 shadow-[0_4px_32px_-8px_rgba(43,52,185,0.05)] border border-[#E8EAFF]/60 overflow-hidden">
                {/* Club cover photo behind the panel, faded so the text stays readable (showcase Phase 6) */}
                {featuredClub.cover && (
                  <>
                    <img src={featuredClub.cover} alt="" className="absolute inset-0 w-full h-full object-cover pointer-events-none select-none" aria-hidden="true" />
                    <div className="absolute inset-0 bg-[#FAFAFE]/90 lg:bg-transparent lg:bg-gradient-to-r lg:from-[#FAFAFE] lg:from-45% lg:via-[#FAFAFE]/90 lg:to-[#FAFAFE]/30 pointer-events-none" aria-hidden="true" />
                  </>
                )}

                {/* Soft Translucent Lavender Circular Decorative Shape behind Right Panel */}
                <div
                  className="absolute -right-12 -bottom-20 sm:-right-16 sm:-bottom-28 2xl:-right-20 2xl:-bottom-32 w-[340px] h-[340px] sm:w-[420px] sm:h-[420px] 2xl:w-[500px] 2xl:h-[500px] rounded-full bg-[#E2E5FD]/75 pointer-events-none select-none -z-0"
                  aria-hidden="true"
                />

                <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 2xl:gap-12 items-center">
                  {/* Left Spotlight Context (Col 1-8) */}
                  <div className="lg:col-span-12 flex flex-col gap-4 2xl:gap-5">
                    {/* Featured Labels */}
                    <div className="flex flex-wrap items-center gap-2.5">
                      {pickedForYou ? (
                        <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 2xl:px-4 2xl:py-2 rounded-full bg-gradient-to-r from-primary-container to-secondary text-white font-bold text-[11px] 2xl:text-xs tracking-wider uppercase shadow-sm">
                          <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                            auto_awesome
                          </span>
                          Picked for you
                        </span>
                      ) : (
                        <span className="px-3.5 py-1.5 2xl:px-4 2xl:py-2 rounded-full bg-surface-lavender text-primary font-bold text-[11px] 2xl:text-xs tracking-wider uppercase">
                          Featured community
                        </span>
                      )}
                      {featuredShared.length > 0 && (
                        <span className="text-[12px] font-semibold text-text-muted">
                          Shares your interests: {featuredShared.slice(0, 3).join(", ")}
                        </span>
                      )}
                    </div>

                    {/* Club Identity & Metadata Row */}
                    <div className="flex items-center gap-4 2xl:gap-5">
                      <ClubLogo
                        src={featuredClub.logo}
                        name={featuredClub.name}
                        className="w-14 h-14 2xl:w-16 2xl:h-16 rounded-2xl bg-primary text-white flex items-center justify-center shrink-0 shadow-sm"
                      >
                        <span className="material-symbols-outlined text-[28px] 2xl:text-[34px]">
                          {featuredTheme?.icon || "terminal"}
                        </span>
                      </ClubLogo>
                      <div className="flex flex-col gap-1">
                        <div className="flex items-baseline gap-2.5 flex-wrap">
                          <h2 className="text-2xl sm:text-[28px] 2xl:text-3xl font-extrabold text-on-surface tracking-tight">
                            {featuredClub.name}
                          </h2>
                        </div>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs 2xl:text-sm text-text-muted">
                          <span className="flex items-center gap-1.5 font-semibold text-on-surface">
                            <span className="material-symbols-outlined text-[16px] 2xl:text-[18px] text-primary">groups</span>
                            {featuredClub.follower_count ? featuredClub.follower_count.toLocaleString() : 0} Followers
                          </span>
                          {clubTagLabel(featuredClub) && (
                            <>
                              <span className="hidden sm:inline text-text-muted/40">•</span>
                              <span className="px-2.5 py-0.5 rounded-full bg-surface-lavender text-primary font-bold text-[11px] 2xl:text-xs">
                                {clubTagLabel(featuredClub)}
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Description */}
                    <p className="text-sm 2xl:text-base text-text-muted leading-relaxed max-w-2xl 2xl:max-w-3xl font-normal">
                      {featuredClub.description || "No description yet."}
                    </p>

                    {/* Spotlight CTAs */}
                    <div className="flex flex-wrap items-center gap-3 pt-2">
                      <Link
                        to={`/clubs/${featuredClub.slug}`}
                        className="px-6 py-2.5 2xl:px-7 2xl:py-3 rounded-full bg-primary hover:bg-primary-hover text-white text-xs 2xl:text-sm font-bold shadow-sm hover:shadow-md transition-all flex items-center gap-2"
                      >
                        <span>View club</span>
                        <span className="material-symbols-outlined text-[18px] 2xl:text-[20px]">arrow_forward</span>
                      </Link>

                      <button
                        type="button"
                        onClick={() => handleFollowToggle(featuredClub)}
                        disabled={followLoading[featuredClub.slug]}
                        className="px-5 py-2.5 2xl:px-6 2xl:py-3 rounded-full bg-white hover:bg-surface-lavender text-primary text-xs 2xl:text-sm font-semibold shadow-xs transition-all flex items-center gap-1.5 border border-border-subtle/20"
                      >
                        <span
                          className="material-symbols-outlined text-[18px] 2xl:text-[20px] text-primary"
                          style={featuredClub.is_following ? { fontVariationSettings: "'FILL' 1" } : undefined}
                        >
                          {featuredClub.is_following ? "check_circle" : "add"}
                        </span>
                        <span>{featuredClub.is_following ? "Following" : "Follow"}</span>
                      </button>

                      {/* Membership: a status chip, or a real "Request to join" (walkthrough 6b) */}
                      {featuredClub.my_membership === "approved" ? (
                        <span className="px-5 py-2.5 2xl:px-6 2xl:py-3 rounded-full bg-secondary-fixed/50 text-on-secondary-fixed text-xs 2xl:text-sm font-semibold flex items-center gap-1.5">
                          <span className="material-symbols-outlined text-[18px]" style={{ fontVariationSettings: "'FILL' 1" }}>
                            check_circle
                          </span>
                          Member
                        </span>
                      ) : featuredClub.my_membership === "pending" ? (
                        <span className="px-5 py-2.5 2xl:px-6 2xl:py-3 rounded-full bg-amber-100 text-amber-800 text-xs 2xl:text-sm font-semibold flex items-center gap-1.5">
                          <span className="material-symbols-outlined text-[18px]">hourglass_top</span>
                          Request pending
                        </span>
                      ) : user?.role !== "club_operator" ? (
                        <button
                          type="button"
                          onClick={() => askToJoin(featuredClub)}
                          disabled={followLoading[featuredClub.slug]}
                          className="px-5 py-2.5 2xl:px-6 2xl:py-3 rounded-full bg-surface-lavender hover:bg-secondary-container/40 text-on-surface hover:text-primary text-xs 2xl:text-sm font-semibold transition-all flex items-center gap-1.5 disabled:opacity-60"
                        >
                          <span className="material-symbols-outlined text-[18px] 2xl:text-[20px]">group_add</span>
                          <span>Request to join</span>
                        </button>
                      ) : null}
                    </div>
                  </div>

                </div>
              </section>
            )}

            {/* Main Directory Section */}
            <section className="flex flex-col gap-6 w-full">
              {/* Section Header Bar */}
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-1">
                <div className="flex flex-col gap-0.5">
                  <div className="flex items-center gap-2.5">
                    <h2 className="text-2xl font-bold text-on-surface tracking-tight">Explore all clubs</h2>
                  </div>
                  <p className="text-xs text-text-muted">
                    Find a community that matches your academic, leadership, and creative interests.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3 self-start sm:self-auto">
                {/* Students: show all clubs, the ones they follow, or their clubs (walkthrough 6b) */}
                {isStudent && (
                  <div role="group" aria-label="Show clubs" className="flex items-center p-1 rounded-full bg-surface-white shadow-sm">
                    {SHOW_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        aria-pressed={showFilter === opt.id}
                        onClick={() => setShowFilter(opt.id)}
                        className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all ${
                          showFilter === opt.id
                            ? "bg-primary text-white shadow-sm hover:bg-primary-hover"
                            : "text-text-muted hover:text-primary hover:bg-surface-lavender"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                )}

                {/* Sort dropdown */}
                <div className="flex items-center gap-2">
                  <span className="text-xs text-text-muted font-medium">Sort by:</span>
                  <select
                    aria-label="Sort clubs"
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    className="px-3 py-1.5 rounded-full bg-surface-white text-on-surface text-xs font-semibold shadow-sm focus:outline-none cursor-pointer border-0"
                  >
                    <option value="popularity">Most Popular</option>
                    <option value="name">Alphabetical (A-Z)</option>
                    <option value="recent">Newest</option>
                  </select>
                </div>
                </div>
              </div>

              {/* SKELETON LOADING STATE */}
              {loading && (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 w-full animate-pulse">
                  {[...Array(6)].map((_, i) => (
                    <div key={i} className="rounded-2xl bg-surface-white p-6 shadow-sm flex flex-col justify-between h-64">
                      <div className="flex items-start justify-between">
                        <div className="w-12 h-12 rounded-xl bg-surface-lavender" />
                        <div className="w-20 h-5 rounded-full bg-surface-lavender" />
                      </div>
                      <div className="space-y-2">
                        <div className="w-3/4 h-5 rounded bg-surface-lavender" />
                        <div className="w-1/2 h-4 rounded bg-surface-lavender/60" />
                        <div className="w-full h-10 rounded bg-surface-lavender/40" />
                      </div>
                      <div className="flex gap-2 pt-2">
                        <div className="flex-1 h-8 rounded-full bg-surface-lavender" />
                        <div className="w-24 h-8 rounded-full bg-surface-lavender" />
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* ERROR STATE */}
              {!loading && error && (
                <div className="flex flex-col items-center justify-center p-12 bg-error-container/20 rounded-3xl text-center max-w-xl mx-auto my-6 w-full border border-error-container">
                  <div className="w-16 h-16 rounded-full text-error flex items-center justify-center mb-4 bg-surface-white border border-border-subtle shadow-[0_6px_16px_-8px_rgba(43,52,185,0.25)]">
                    <HandIcon name="cloud_off" className="w-[42px] h-[42px] text-[32px]" />
                  </div>
                  <h3 className="text-xl font-bold text-on-surface">Unable to fetch club directory</h3>
                  <p className="text-xs text-text-muted mt-2 max-w-sm">
                    {error}
                  </p>
                  <button
                    type="button"
                    onClick={() => fetchClubs(page, searchQuery)}
                    className="mt-6 px-6 py-2.5 rounded-full bg-primary hover:bg-primary-hover text-white text-xs font-bold shadow-sm transition-all flex items-center gap-2"
                  >
                    <span className="material-symbols-outlined text-[18px]">refresh</span>
                    Retry Request
                  </button>
                </div>
              )}

              {/* EMPTY STATE */}
              {!loading && !error && filteredClubs.length === 0 && (
                <div className="flex flex-col items-center justify-center p-12 bg-surface-white rounded-3xl text-center shadow-xs border border-border-subtle max-w-xl mx-auto my-6 w-full">
                  <div className="w-16 h-16 rounded-full text-primary flex items-center justify-center mb-4 bg-surface-white border border-border-subtle shadow-[0_6px_16px_-8px_rgba(43,52,185,0.25)]">
                    <HandIcon name="manage_search" className="w-[42px] h-[42px] text-[32px]" />
                  </div>
                  <h3 className="text-xl font-bold text-on-surface">
                    {showFilter === "following" && !searchQuery && activeCategory === "all"
                      ? "You don't follow any clubs yet"
                      : showFilter === "member" && !searchQuery && activeCategory === "all"
                      ? "You're not a member of any club yet"
                      : "No clubs found"}
                  </h3>
                  <p className="text-xs text-text-muted mt-2 max-w-sm leading-relaxed">
                    {showFilter !== "all" && !searchQuery && activeCategory === "all"
                      ? "Browse all clubs to follow one or ask to join."
                      : "No club matches your search or filters. Try other words or clear the filters."}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      handleResetFilters();
                      setShowFilter("all");
                    }}
                    className="mt-6 px-6 py-2.5 rounded-full bg-primary hover:bg-primary-hover text-white text-xs font-bold shadow-sm transition-all flex items-center gap-2"
                  >
                    <span className="material-symbols-outlined text-[18px]">restart_alt</span>
                    Show all clubs
                  </button>
                </div>
              )}

              {/* LIVE DATA GRID (Exact 3-Column Match to Stitch Reference Image) */}
              {!loading && !error && filteredClubs.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 w-full">
                  {filteredClubs.map((club) => {
                    const theme = getClubTheme(club);
                                        const followerCount = club.follower_count ? club.follower_count.toLocaleString() : 0;

                    return (
                      <article
                        key={club.slug}
                        className="club-card group flex flex-col justify-between rounded-2xl bg-surface-white p-6 shadow-[0_4px_20px_-2px_rgba(43,52,185,0.04)] hover:shadow-[0_16px_36px_-4px_rgba(43,52,185,0.08)] hover:-translate-y-1 transition-all"
                      >
                        <div className="flex flex-col gap-4">
                          {/* Top Row: Icon & Status Badges */}
                          <div className="flex items-start justify-between gap-3">
                            <ClubLogo
                              src={club.logo}
                              name={club.name}
                              className={`w-12 h-12 rounded-xl ${theme.iconBg} flex items-center justify-center shrink-0`}
                            >
                              <span className="material-symbols-outlined text-[26px]">
                                {theme.icon}
                              </span>
                            </ClubLogo>

                            <div className="flex flex-col items-end gap-1">
                              {/* Membership Status Badge (Member or Pending Request) */}
                              {club.my_membership === "approved" && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-secondary-fixed/50 text-on-secondary-fixed text-[11px] font-bold">
                                  <span
                                    className="material-symbols-outlined text-[12px]"
                                    style={{ fontVariationSettings: "'FILL' 1" }}
                                  >
                                    check_circle
                                  </span>
                                  Member
                                </span>
                              )}
                              {club.my_membership === "pending" && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[11px] font-bold">
                                  <span className="material-symbols-outlined text-[12px]">
                                    hourglass_top
                                  </span>
                                  Request pending
                                </span>
                              )}
                              {/* Shares one of the student's interests (walkthrough 6b) */}
                              {isStudent && sharedInterests(club).length > 0 && (
                                <span
                                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-gradient-to-r from-[#E4E7FF] to-[#F1E8FF] text-primary text-[11px] font-bold"
                                  title={`Shares your interests: ${sharedInterests(club).join(", ")}`}
                                >
                                  <span className="material-symbols-outlined text-[12px]" aria-hidden="true">
                                    auto_awesome
                                  </span>
                                  Matches your interests
                                </span>
                              )}
                            </div>
                          </div>

                          {/* Club Information */}
                          <div className="flex flex-col">
                            <div className="flex items-baseline justify-between gap-2">
                              <Link to={`/clubs/${club.slug}`}>
                                <h3 className="text-base font-bold text-on-surface group-hover:text-primary transition-colors truncate">
                                  {club.name}
                                </h3>
                              </Link>
                            </div>
                            <span className={`text-xs ${theme.categoryColor} font-semibold mt-0.5`}>
                              {theme.category}
                            </span>
                            <p className="text-xs text-text-muted mt-2 line-clamp-2 leading-relaxed">
                              {club.description || "No description yet."}
                            </p>
                            <InterestTags interests={club.interests} max={3} className="mt-3" />
                          </div>
                        </div>

                        {/* Card Bottom Meta & Actions */}
                        <div className="mt-6 pt-2 flex flex-col gap-3">
                          <div className="flex items-center justify-between text-xs text-text-muted">
                            <span className="flex items-center gap-1 font-medium">
                              <span className="material-symbols-outlined text-[16px] text-text-muted">
                                group
                              </span>
                              {followerCount} {club.follower_count === 1 ? "follower" : "followers"}
                            </span>
                          </div>

                          <div className="flex items-center justify-between gap-2 pt-2">
                            {club.is_following ? (
                              <button
                                type="button"
                                onClick={() => handleFollowToggle(club)}
                                disabled={followLoading[club.slug]}
                                className="card-follow-toggle flex-1 py-1.5 px-3 rounded-full bg-surface-lavender hover:bg-secondary-container/40 text-primary text-xs font-semibold transition-all flex items-center justify-center gap-1"
                              >
                                <span
                                  className="material-symbols-outlined text-[16px]"
                                  style={{ fontVariationSettings: "'FILL' 1" }}
                                >
                                  check
                                </span>
                                <span>Following</span>
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => handleFollowToggle(club)}
                                disabled={followLoading[club.slug]}
                                className="card-follow-toggle flex-1 py-1.5 px-3 rounded-full bg-primary hover:bg-primary-hover text-on-primary text-xs font-semibold transition-all flex items-center justify-center gap-1 shadow-sm"
                              >
                                <span className="material-symbols-outlined text-[16px]">
                                  add
                                </span>
                                <span>Follow</span>
                              </button>
                            )}

                            <Link
                              to={`/clubs/${club.slug}`}
                              className="py-1.5 px-4 rounded-full bg-surface-white hover:bg-surface-lavender text-on-surface hover:text-primary text-xs font-medium transition-colors shadow-sm"
                            >
                              View club
                            </Link>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}

              {/* Accessible Pagination */}
              {totalPages > 1 && !loading && (
                <div className="flex items-center justify-center gap-2 mt-8">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="px-4 py-2 rounded-full border border-border-subtle bg-surface-white text-xs font-semibold disabled:opacity-40 disabled:cursor-not-allowed hover:bg-surface-lavender transition-colors"
                  >
                    Previous
                  </button>
                  <span className="text-xs text-text-muted px-2 font-medium">
                    Page {page} of {totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={page >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="px-4 py-2 rounded-full border border-border-subtle bg-surface-white text-xs font-semibold disabled:opacity-40 disabled:cursor-not-allowed hover:bg-surface-lavender transition-colors"
                  >
                    Next
                  </button>
                </div>
              )}
            </section>

            {/* Club operator call-to-action strip (Stitch layout); visitors only (walkthrough 6b) */}
            {!isAuthenticated && (
            <section className="mt-8 p-6 md:p-8 rounded-3xl bg-surface-lavender/50 flex flex-col md:flex-row items-center justify-between gap-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-full text-primary-container flex items-center justify-center shrink-0 bg-surface-white border border-border-subtle shadow-[0_6px_16px_-8px_rgba(43,52,185,0.25)]">
                  <HandIcon name="school" className="w-[31px] h-[31px] text-[24px]" />
                </div>
                <div className="flex flex-col">
                  <h4 className="text-base font-bold text-on-surface">Running a club at JnU?</h4>
                  <p className="text-xs text-text-muted mt-0.5">
                    Register your club to publish events and notices and manage members on JnUVerse.
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <Link
                  to="/login"
                  className="px-5 py-2 rounded-full bg-surface-white text-on-surface text-xs font-semibold shadow-sm hover:text-primary hover:shadow-md hover:-translate-y-0.5 transition-all"
                >
                  Sign In
                </Link>
                <Link
                  to="/register/club"
                  className="px-5 py-2 rounded-full bg-primary hover:bg-primary-hover text-white text-xs font-semibold shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all"
                >
                  Register Your Club
                </Link>
              </div>
            </section>
            )}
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
