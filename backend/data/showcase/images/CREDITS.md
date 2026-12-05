# Showcase Images — Credits

## Event banners (photos)

The 20 event banners are free photos from [Unsplash](https://unsplash.com), used under the [Unsplash License](https://unsplash.com/license). The licence allows free use, including commercial use, without permission or attribution; we credit the photographers anyway. Only free photos are used (served from `images.unsplash.com`); no paid "Unsplash+" photos.

Each photo was downloaded through Unsplash's image service, already cropped to 1600×900 (16:9). The people in the photos are not JnU students, and the photos do not show real JnUVerse events. They only illustrate the demo events.

| File | Event | Photographer | Photo on Unsplash |
|---|---|---|---|
| `banners/r1.jpg` | Line-Following Robot Workshop | RUT MIIT | https://unsplash.com/photos/QsdV1KhCqys |
| `banners/r2.jpg` | Arduino Basics Bootcamp | Harrison Broadbent | https://unsplash.com/photos/fZB51omnY_Y |
| `banners/r3.jpg` | Introduction to ROS Seminar | ZHENYU LUO | https://unsplash.com/photos/kE0JmtbvXxM |
| `banners/r4.jpg` | Robo Soccer Challenge | Hung Nguyen Phi | https://unsplash.com/photos/5Bo6OfopSi0 |
| `banners/r5.jpg` | Drone Building Session | Quilia | https://unsplash.com/photos/LrL45dXXvJ8 |
| `banners/d1.jpg` | Inter-Department Debate: Round One | Antenna | https://unsplash.com/photos/cw-cj_nFa14 |
| `banners/d2.jpg` | Public Speaking Workshop | Miguel Henriques | https://unsplash.com/photos/RfiBK6Y_upQ |
| `banners/d3.jpg` | Parliamentary Debate Practice | Zac Bowling | https://unsplash.com/photos/Gi-HOiLMx7o |
| `banners/p1.jpg` | Campus Photo Walk | Allef Vinicius | https://unsplash.com/photos/Gkd1vH2EEIU |
| `banners/p2.jpg` | Mobile Photography Basics | Josh Power | https://unsplash.com/photos/FWoH2qhLb5I |
| `banners/p3.jpg` | Night Photography Session | Albert Stoynov | https://unsplash.com/photos/PGZwY8mi6Iw |
| `banners/c1.jpg` | Spring Music Evening | Gio Bartlett | https://unsplash.com/photos/OPQ_0C_JHxM |
| `banners/c2.jpg` | Drama Open Rehearsal | Kyle Head | https://unsplash.com/photos/p6rNTdAPbuk |
| `banners/c3.jpg` | Annual Cultural Night | Jim Luo | https://unsplash.com/photos/WCJ3IzfU3w0 |
| `banners/s1.jpg` | Inter-Batch Cricket Tournament | Matthew McLennan | https://unsplash.com/photos/p8BO9zThWV8 |
| `banners/s2.jpg` | Badminton Singles | Muktasim Azlan | https://unsplash.com/photos/rjWfNR_AC5g |
| `banners/s3.jpg` | Friendly Football Match | Emilio Garcia | https://unsplash.com/photos/AWdCgDDedH0 |
| `banners/g1.jpg` | Tree Plantation Drive | Elly M | https://unsplash.com/photos/hlaBPOa-pJQ |
| `banners/g2.jpg` | Campus Clean-Up Day | Vitaly Gariev | https://unsplash.com/photos/NGdaKKVt4w0 |
| `banners/g3.jpg` | Climate Awareness Talk | Markus Spiske | https://unsplash.com/photos/RN14PbITnnM |

## Club cover photos

The 6 club covers (`covers/*.jpg`, 1600×600, added 2026-12-01) are also free Unsplash photos under the Unsplash License, with no people in close-up.

| File | Club | Photographer | Photo on Unsplash |
|---|---|---|---|
| `covers/robotics.jpg` | Robotics & Automation Club | Jelleke Vanooteghem | https://unsplash.com/photos/6NUlOHM40w8 |
| `covers/debate.jpg` | Debate Circle | Kane Reinholdtsen | https://unsplash.com/photos/LETdkk7wHQk |
| `covers/photography.jpg` | Photography Society | Michael Myers | https://unsplash.com/photos/Aae6qrBzcLk |
| `covers/cultural.jpg` | Cultural Forum | stefano stacchini | https://unsplash.com/photos/jhPSJDhiRyQ |
| `covers/sports.jpg` | Sports Club | Vienna Reyes | https://unsplash.com/photos/qCrKTET_09o |
| `covers/greenearth.jpg` | Green Earth Club | Arnaud Mesureur | https://unsplash.com/photos/7EqQ1s3wIAI |

## Club logos

The 6 club logos (`logos/*.png`, 512×512 PNG) are hand-drawn style designs made for JnUVerse (walkthrough screen 20): a white background, a hand-drawn ring and a picture in the club colour. They use:

| Material | Licence | Source |
|---|---|---|
| "Freehand free icons" by Streamline: conversation-chat (Debate), vintage-camera-polaroid (Photography), show-theater-drama (Cultural), business-coaching-whistle (Sports) | Creative Commons Attribution 4.0 (CC BY 4.0), credit "Icons by Streamline" | https://www.streamlinehq.com, via the npm package `@iconify-json/streamline-freehand` |
| Robot head (Robotics) and sprout (Green Earth) | Original drawings made for JnUVerse | `frontend/scripts/showcase-images.mjs` |

The ring is drawn by the same script. The JnUVerse site credits Streamline in its footers.

## Making them again

Run `node scripts/showcase-images.mjs` from `frontend/` (`--logos-only` for just the logos). Photos need an internet connection; the logos need Google Chrome. The lists of photos are `BANNER_PHOTOS` and `COVER_PHOTOS` in that script.
