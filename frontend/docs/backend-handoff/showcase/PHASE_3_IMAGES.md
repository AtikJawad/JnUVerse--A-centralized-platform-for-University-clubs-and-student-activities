# Showcase Phase 3 — Club Logos and Event Banners (Backend Handoff)

**Author:** Anik Khondokar · **Date:** 2026-11-29; final version (photos) 2026-12-01  
**Status:** Images added. Nothing has been uploaded to storage or loaded into any database yet; the seed command does that (Phase 4 on a local database, Phase 5 on the shared one).

---

## 1. What changed

| Path | Type | Purpose |
|---|---|---|
| `backend/data/showcase/images/banners/<event>.jpg` | New (20) | Event banners: free Unsplash photos, 1600×900 JPEG (16:9), about 120–465 KB each |
| `backend/data/showcase/images/logos/<club>.png` | New (6) | Club logos, 512×512 PNG, about 20–30 KB each: one white icon and the short name on the club colour |
| `backend/data/showcase/images/CREDITS.md` | New | Photographer and Unsplash link for every banner; licences for the logo fonts |
| `backend/data/showcase/clubs.json` | Changed | Banner paths changed from `banners/<key>.png` to `banners/<key>.jpg` |
| `frontend/scripts/showcase-images.mjs` | New | Downloads the banners (photo list `BANNER_PHOTOS`) and draws the logos |

No model, migration, endpoint or existing backend code changed. The folder is 4.5 MB in total.

## 2. How the seed will use them (Phase 4)

- `club.logo` (`logos/<key>.png`) is saved into `Club.logo_image`, and `event.banner` (`banners/<key>.jpg`) into `Event.banner`. Both are saved through Django storage, so on the shared database they land in the Supabase bucket like a normal upload.
- Both are within the API limits: logos under 30 KB (2 MB allowed) and banners under 470 KB (5 MB allowed). Types are PNG and JPEG. The largest side is 1600 px.

## 3. Licences

- **Banners:** free photos from Unsplash under the [Unsplash License](https://unsplash.com/license). It allows free use, including commercial use, without permission or attribution; the photographers are credited anyway in `CREDITS.md`. Only free photos (`images.unsplash.com`) are used, never paid Unsplash+. The people shown are not JnU students, and the photos do not show real JnUVerse events.
- **Logos:** original simple designs using Material Symbols (Apache 2.0) and Plus Jakarta Sans (SIL OFL 1.1), the fonts the frontend already uses. No real club logos and no university crest.

## 4. Making them again

From `frontend/`, run `node scripts/showcase-images.mjs`, optionally with keys such as `r1 robotics` to redo only those. It needs internet access, and Google Chrome for the logos. To change a banner, replace its entry in `BANNER_PHOTOS` with another free Unsplash photo and add its credit to `CREDITS.md`.

## 5. Verification

- 26 files exist, and their names match `clubs.json`. All banners are exactly 1600×900.
- Sizes and types are within the limits.
- Every photo was checked by eye. Three were replaced: a close-up portrait (Cultural Night) with warm fairy lights at night, a photo of two people (ROS Seminar) with a robot arm alone, and a professional national-team cricket match with a neutral cricket pitch.
- Viewed the way the app shows them: logos at 32–160 px, cropped round and as a rounded square; banners as the event page header (dark tint and text) and as the Explore Events card (white tint).
