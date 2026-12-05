/**
 * White icon tiles (walkthrough screen 19, Anik): coloured hand-drawn icons on white tiles instead of tinted squares.
 * WHITE_TILE: the tile look; textOnly: keeps only the text colour from an older "bg-… text-…" class string.
 */
export const WHITE_TILE = "bg-surface-white border border-border-subtle shadow-[0_6px_16px_-8px_rgba(43,52,185,0.25)]";

export const textOnly = (classes = "") =>
  classes
    .split(/\s+/)
    .filter((c) => c && !c.startsWith("bg-"))
    .join(" ");
