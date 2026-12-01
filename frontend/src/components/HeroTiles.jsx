/**
 * Floating category tiles around the campus hero (Stitch
 * `jnuverse_student_dashboard_living_campus_experience`, anim-float-1/2/3 in index.css).
 * Shared by the student dashboard and the public home page.
 */
// Decorative hero "constellation" tiles (Stitch layout and colors, anim-float-1/2/3 in index.css).
// Subtitles are live: the number of clubs that list one of the tile's interests (showcase Phase 1).
export const HERO_TILES_LEFT = [
  { title: "Tech & Code", interests: ["Technology", "Programming", "Robotics"], icon: "terminal", iconClass: "bg-sky-100 text-primary-container", anim: "anim-float-1" },
  { title: "Debate & Research", interests: ["Debate", "Research", "Literature"], icon: "record_voice_over", iconClass: "bg-purple-100 text-secondary", anim: "anim-float-2 ml-6" },
  { title: "Sports & Athletics", interests: ["Sports"], icon: "sports_cricket", iconClass: "bg-emerald-100 text-emerald-800", anim: "anim-float-3" },
];

export const HERO_TILES_RIGHT = [
  { title: "Photography", interests: ["Photography"], icon: "photo_camera", iconClass: "bg-orange-100 text-orange-800", anim: "anim-float-2 mr-6" },
  { title: "Music & Culture", interests: ["Cultural", "Music"], icon: "theater_comedy", iconClass: "bg-pink-100 text-pink-800", anim: "anim-float-1" },
  { title: "Service & Environment", interests: ["Social Service", "Environment"], icon: "volunteer_activism", iconClass: "bg-amber-100 text-amber-800", anim: "anim-float-3 mr-4" },
];

export const HERO_TILE_GROUPS = Object.fromEntries(
  [...HERO_TILES_LEFT, ...HERO_TILES_RIGHT].map((tile) => [tile.title, tile.interests])
);

const heroTileSubtitle = (n) => (!n ? "Explore clubs" : `${n} ${n === 1 ? "club" : "clubs"}`);

export function HeroTile({ tile, count }) {
  return (
    <div
      className={`pointer-events-auto ${tile.anim} flex items-center gap-3 bg-surface-white/95 backdrop-blur-md px-3.5 py-2.5 rounded-2xl shadow-[0_10px_25px_-5px_rgba(43,52,185,0.08)]`}
    >
      <div className={`w-9 h-9 rounded-xl ${tile.iconClass} flex items-center justify-center hover:scale-105 transition-transform duration-300`}>
        <span className="material-symbols-outlined text-[20px]">{tile.icon}</span>
      </div>
      <div className="flex flex-col pr-2">
        <span className="text-xs text-on-surface font-bold">{tile.title}</span>
        <span className="text-[11px] font-bold tracking-wide text-text-muted">{heroTileSubtitle(count)}</span>
      </div>
    </div>
  );
}


/** One column of tiles beside the hero, shown on wide screens only. `counts` from useClubInterestCounts. */
export function HeroTileFlank({ side, counts }) {
  const tiles = side === "left" ? HERO_TILES_LEFT : HERO_TILES_RIGHT;
  return (
    <div
      className={`hidden xl:flex flex-col gap-5 absolute ${side === "left" ? "left-8" : "right-8"} top-1/2 -translate-y-1/2 z-10 pointer-events-none`}
      aria-hidden="true"
    >
      {tiles.map((tile) => (
        <HeroTile key={tile.title} tile={tile} count={counts?.[tile.title]} />
      ))}
    </div>
  );
}
