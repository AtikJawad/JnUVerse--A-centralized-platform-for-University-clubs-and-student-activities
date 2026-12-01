/**
 * Club themes (category label, icon and colours) — shared by Explore Clubs, the club page, the event
 * page and My Clubs, so a club shows the same category everywhere (showcase Phase 1 P13, Phase 6).
 *
 * A club's category comes from its interests (set by the operator); clubs without interests fall back
 * to whole words in the name and description (never parts of words, so "start" is not "art").
 */
export const CLUB_THEMES = [
  {
    filter: "technology", interests: ["technology", "programming", "robotics"],
    words: ["tech", "technology", "computer", "computing", "software", "programming", "coding", "code", "robotics", "robot", "cyber", "ai"],
    nameWords: ["it"],
    icon: "terminal", iconBg: "bg-tertiary-fixed text-primary", category: "Technology & Innovation", categoryColor: "text-primary",
  },
  {
    filter: "academic", interests: ["debate", "literature"],
    words: ["debate", "debating", "speech", "speaking", "literature", "literary", "book", "books", "writing"],
    icon: "forum", iconBg: "bg-secondary-fixed text-secondary", category: "Academic & Debate", categoryColor: "text-secondary",
  },
  {
    filter: "cultural", interests: ["photography"],
    words: ["photo", "photography", "photographic", "camera"],
    icon: "photo_camera", iconBg: "bg-orange-100 text-amber-800", category: "Cultural & Visual Arts", categoryColor: "text-amber-700",
  },
  {
    filter: "cultural", interests: ["cultural", "music"],
    words: ["drama", "culture", "cultural", "theater", "theatre", "music", "musical", "performing", "dance", "art", "arts"],
    icon: "theater_comedy", iconBg: "bg-pink-100 text-pink-700", category: "Cultural & Performing Arts", categoryColor: "text-pink-700",
  },
  {
    filter: "social", interests: ["social service", "environment"],
    words: ["social", "scout", "scouts", "rover", "volunteer", "volunteering", "welfare", "blood", "relief", "environment", "environmental", "green", "climate"],
    icon: "volunteer_activism", iconBg: "bg-emerald-100 text-emerald-800", category: "Social & Volunteering", categoryColor: "text-emerald-700",
  },
  {
    filter: "academic", interests: ["entrepreneurship"],
    words: ["career", "careers", "business", "entrepreneur", "entrepreneurship", "startup", "startups"],
    icon: "business_center", iconBg: "bg-secondary-fixed text-primary", category: "Career & Entrepreneurship", categoryColor: "text-primary",
  },
  {
    filter: "academic", interests: ["research"],
    words: ["science", "research", "biology", "chemistry", "physics", "mathematics", "olympiad", "academic"],
    icon: "biotech", iconBg: "bg-sky-100 text-sky-800", category: "Academic & Research", categoryColor: "text-sky-700",
  },
  {
    filter: "sports", interests: ["sports"],
    words: ["sport", "sports", "cricket", "football", "athletic", "athletics", "fitness", "chess", "badminton"],
    icon: "sports_cricket", iconBg: "bg-orange-100 text-orange-800", category: "Athletics & Fitness", categoryColor: "text-orange-700",
  },
  {
    filter: "cultural", interests: [],
    words: ["film", "films", "movie", "movies", "cinema", "screenwriting"],
    icon: "movie", iconBg: "bg-rose-100 text-rose-800", category: "Film & Media", categoryColor: "text-rose-700",
  },
];

export const DEFAULT_THEME = {
  filter: null,
  icon: "groups", iconBg: "bg-surface-lavender text-primary", category: "Campus Community", categoryColor: "text-primary",
};

const wordsOf = (text) => new Set((text || "").toLowerCase().match(/[a-z]+/g) || []);
export const interestNames = (club) => (club.interests || []).map((i) => String(i?.name ?? i));

export function getClubTheme(club) {
  const interests = interestNames(club).map((n) => n.toLowerCase());
  const byInterest = CLUB_THEMES.find((t) => t.interests.some((i) => interests.includes(i)));
  if (byInterest) return byInterest;
  const nameWords = wordsOf(club.name);
  const allWords = wordsOf(`${club.name || ""} ${club.description || ""}`);
  return (
    CLUB_THEMES.find((t) => t.words.some((w) => allWords.has(w)) || (t.nameWords || []).some((w) => nameWords.has(w))) ||
    DEFAULT_THEME
  );
}

