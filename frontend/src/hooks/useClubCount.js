import { useEffect, useState } from "react";
import { clubsAPI } from "../services/api";

/**
 * Live club figures for the sign-in, registration and dashboard pages (showcase Phase 1).
 *
 * Replaces the invented "40+ clubs" figures and hero-tile labels from the Stitch design.
 * One request per page load (`GET /api/clubs/?page_size=50`), shared by every component that asks.
 * Hooks return null while loading or if the request fails, so callers hide the figure instead of guessing.
 */
let pending = null;

function fetchClubSnapshot() {
  if (!pending) {
    pending = clubsAPI
      .getAll({ page_size: 50 })
      .then((res) => ({
        count: typeof res.data?.count === "number" ? res.data.count : null,
        clubs: Array.isArray(res.data?.results) ? res.data.results : [],
      }))
      .catch(() => {
        pending = null; // allow a retry on the next page that asks
        return null;
      });
  }
  return pending;
}

function useClubSnapshot() {
  const [snapshot, setSnapshot] = useState(null);
  useEffect(() => {
    let active = true;
    fetchClubSnapshot().then((s) => {
      if (active) setSnapshot(s);
    });
    return () => {
      active = false;
    };
  }, []);
  return snapshot;
}

/** Total number of clubs on JnUVerse, or null. */
export default function useClubCount() {
  return useClubSnapshot()?.count ?? null;
}

/**
 * Number of clubs that list at least one of the given interests, keyed by group name.
 * `groups` = { "Tech & Code": ["Technology", "Programming"], … }. Returns null until loaded.
 */
export function useClubInterestCounts(groups) {
  const snapshot = useClubSnapshot();
  if (!snapshot) return null;
  const counts = {};
  for (const [key, names] of Object.entries(groups)) {
    const wanted = names.map((n) => n.toLowerCase());
    counts[key] = snapshot.clubs.filter((club) =>
      (club.interests || []).some((i) => wanted.includes(String(i?.name ?? i).toLowerCase()))
    ).length;
  }
  return counts;
}
