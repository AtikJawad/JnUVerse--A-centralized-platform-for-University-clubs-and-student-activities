/**
 * Student profile pictures (showcase Phase 6, walkthrough screen 12).
 * 12 drawn cartoon students in public/avatars/<key>.svg (made by scripts/make-avatars.py).
 * The backend stores only the key (StudentProfile.avatar).
 */
export const AVATARS = [
  { key: "m1", label: "Short hair" },
  { key: "m2", label: "Glasses" },
  { key: "m3", label: "Curly hair" },
  { key: "m4", label: "Beard" },
  { key: "m5", label: "Quiff" },
  { key: "m6", label: "Buzz cut, glasses" },
  { key: "f1", label: "Blue hijab" },
  { key: "f2", label: "Long hair" },
  { key: "f3", label: "Maroon hijab, glasses" },
  { key: "f4", label: "Hair bun" },
  { key: "f5", label: "Bob, glasses" },
  { key: "f6", label: "Ponytail" },
];

export const avatarUrl = (key) => (AVATARS.some((a) => a.key === key) ? `/avatars/${key}.svg` : null);

/** "Anik Khondokar" -> "AK" (shown when no picture is chosen). */
export const initials = (name = "") =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("") || "?";
