import HandIcon from "./HandIcon";
import { WHITE_TILE, textOnly } from "../utils/iconTile";
/**
 * Floating category tiles around the campus hero (Stitch
 * `jnuverse_student_dashboard_living_campus_experience`, anim-float-1/2/3 in index.css).
 * Shared by the student dashboard and the public home page.
 */
// Decorative hero "constellation" tiles (Stitch layout and colors, anim-float-1/2/3 in index.css).
// Subtitles are short examples, not club counts (Anik, walkthrough screen 5).
export const HERO_TILES_LEFT = [
  { title: "Tech & Code", examples: "Robotics, programming", icon: "terminal", iconClass: "bg-sky-100 text-primary-container", anim: "anim-float-1" },
  { title: "Debate & Research", examples: "Debates, public speaking", icon: "record_voice_over", iconClass: "bg-purple-100 text-secondary", anim: "anim-float-2" },
  { title: "Sports & Athletics", examples: "Football, badminton", icon: "sports_cricket", iconClass: "bg-emerald-100 text-emerald-800", anim: "anim-float-3" },
];

export const HERO_TILES_RIGHT = [
  { title: "Photography", examples: "Photo walks, exhibitions", icon: "photo_camera", iconClass: "bg-orange-100 text-orange-800", anim: "anim-float-2" },
  { title: "Music & Culture", examples: "Music, drama, dance", icon: "theater_comedy", iconClass: "bg-pink-100 text-pink-800", anim: "anim-float-1" },
  { title: "Service & Environment", examples: "Volunteering, tree planting", icon: "volunteer_activism", iconClass: "bg-amber-100 text-amber-800", anim: "anim-float-3" },
];

export function HeroTile({ tile, className = "w-[232px]" }) {
  return (
    <div
      className={`pointer-events-auto ${tile.anim} ${className} flex items-center gap-3 bg-surface-white/95 backdrop-blur-md px-3.5 py-2.5 rounded-2xl shadow-[0_10px_25px_-5px_rgba(43,52,185,0.08)]`}
    >
      <div className={`w-10 h-10 rounded-xl ${WHITE_TILE} ${textOnly(tile.iconClass)} flex items-center justify-center hover:scale-105 transition-transform duration-300`}>
        <HandIcon name={tile.icon} className="w-[27px] h-[27px] text-[20px]" />
      </div>
      <div className="flex flex-col pr-2">
        <span className="text-xs text-on-surface font-bold">{tile.title}</span>
        <span className="text-[11px] font-semibold text-text-muted">{tile.examples}</span>
      </div>
    </div>
  );
}


/** One column of tiles beside the hero, shown on wide screens only. */
export function HeroTileFlank({ side }) {
  const tiles = side === "left" ? HERO_TILES_LEFT : HERO_TILES_RIGHT;
  return (
    <div
      className={`hidden xl:flex flex-col gap-5 absolute ${side === "left" ? "left-8" : "right-8"} top-1/2 -translate-y-1/2 z-10 pointer-events-none`}
      aria-hidden="true"
    >
      {tiles.map((tile) => (
        <HeroTile key={tile.title} tile={tile} />
      ))}
    </div>
  );
}
