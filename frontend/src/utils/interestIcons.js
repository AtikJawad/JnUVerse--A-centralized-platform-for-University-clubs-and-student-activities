/** One icon per interest (Material Symbols), shared by the club page and the profile (walkthrough screens 7 and 12). */
export const INTEREST_ICONS = {
  Technology: "memory",
  Programming: "code",
  Robotics: "precision_manufacturing",
  Research: "biotech",
  Debate: "record_voice_over",
  Cultural: "theater_comedy",
  Music: "music_note",
  Photography: "photo_camera",
  Literature: "menu_book",
  Sports: "sports_soccer",
  "Social Service": "volunteer_activism",
  Entrepreneurship: "business_center",
  Environment: "eco",
};

export const interestIcon = (name) => INTEREST_ICONS[name] || "interests";
