# JnUVerse — Manual Integration Test Script (Week 9, updated for the showcase data 2026-12-01)

**For:** Sheak Noor Muhammad Nabil (Tester), with Anik Khondokar (frontend) and Atik Jawad (backend)  
**Covers:** every flow that **changes data** (not covered by the automated read-only checks) — the Weeks 6–8 browser-QA backlog and the Week 9 journeys.  
**Automated checks already done** (read-only; re-run any time from `frontend/`): `npm run audit:api`, `npm run test:resilience`, `npm run test:journeys`, `npm run audit:responsive`.

---

## 0. Before you start

### Where to test (updated 2026-12-01, showcase data)
Test on the **live site, https://jnuverse.vercel.app**, which now holds the showcase demo data (6 clubs, 20 events, real activity). Everything below changes data, and that is expected: after your session Anik reloads the showcase data (`seed_showcase --fresh`). Tell Anik before you start and when you finish.

The first request after a quiet period can take up to a minute (free server waking up).

### Accounts
All showcase accounts use **one shared password; ask Anik** (it is not written in the repository). The rate limit is 10 logins per minute per account.

| Who | Login | Used in |
|---|---|---|
| Robotics & Automation Club operator | `robotics.club@student.jnu.ac.bd` | Sections 6–12 |
| Other club operators | `debate.club@…`, `photography.club@…`, `cultural.club@…`, `sports.club@…`, `greenearth.club@…` (all `@student.jnu.ac.bd`) | 10 |
| Anik Khondokar (student) | `anik.khondokar.b18@student.jnu.ac.bd` | 3, 5, 6, 12 |
| Sadia Islam (student) | `sadia.islam.b19@student.jnu.ac.bd` | 3, 4, 11 |
| Shakil Mahmud (student) | `shakil.mahmud.b19@student.jnu.ac.bd` | 3, 6 |
| Nafis Iqbal (student) | `nafis.iqbal.b19@student.jnu.ac.bd` | 2, 3 |
| New student (registration test) | Student ID `B220305050`, email `lutfun.nahar.b18@student.jnu.ac.bd` (Lutfun Nahar, not registered yet) | 2 |

Tahmida Aziza (`B220305044`) is kept unregistered for the live demo. Please do not register her.

### Data facts used below
- **Robotics & Automation Club:**
  - 6 members, including Anik.
  - **Pending requests** from Sumaiya Rahman and Nusrat Jahan.
  - Shakil Mahmud was rejected but still follows.
  - **Pending collaboration** from Green Earth Club; accepted partner Sports Club.
- **Anik:**
  - Member of Robotics and Photography, with a pending request at Debate Circle.
  - Follows 4 clubs, and the dashboard suggests Sports Club and Green Earth Club.
  - Has 1 report (Sports Club, under review).
  - **Arduino Basics Bootcamp** ended yesterday and he has **not** rated it yet.
  - Rated Line-Following Robot Workshop (ended 3 weeks ago, so its rating window is closed).
- **Sadia:** the dashboard suggests Photography Society.
- **Nafis:** has no interests (interests prompt), and was **removed** from Sports Club.
- **Event states:**
  - Mobile Photography Basics is **full**.
  - Robo Soccer Challenge has **1 seat left**.
  - Introduction to ROS Seminar is **happening now** (for about 3 hours after a reload).
  - Parliamentary Debate Practice is **cancelled**.
  - Drone Building Session is a **draft**.

### How to record results
Mark each step ✅ / ❌. For every ❌ write what you saw (and a screenshot) in Section 14.

---

## 1. Visitor (logged out)
| # | Step | Expected | Result |
|:---:|---|---|:---:|
| 1.0 | Open https://jnuverse.vercel.app while logged out | Public home page: "Your campus life, all in one place." with Explore clubs / Join JnUVerse and three pills (Follow clubs, Register for events, Verified JnU students), popular clubs (one-sentence description), upcoming events, "How JnUVerse works." with a student card and a club operator card; no "Student Portal" pill in the navbar; "Overview" is highlighted | |
| 1.0b | On the login page, click "Just looking? Browse clubs and events" | Back on the public home page | |
| 1.1 | Open `/clubs`, search "Robotics"; then try each category chip (on a phone too) | Robotics card shown; navbar shows only Overview, Explore Clubs, Events, plus Sign In and Join. Cards show no "@handle" or "Verified" badge; on a phone all chips are visible (they wrap) | |
| 1.2 | Open a club, then an event | Club page: category at the top, no "Verified" or "@handle", an "Upcoming events" list (on a phone the Follow / Request Membership card comes first); event says log in to register; no Report button | |
| 1.3 | Open `/does-not-exist` | "We couldn't find that page." with the path, "Back to home", "Explore clubs" and "Events"; footer at the bottom | |
| 1.4 | Open `/operator/analytics` | Redirected to the **login page** (one login for students and operators); after signing in as the Robotics operator you return to Analytics | |
| 1.5 | Log in with a wrong password | "Sign-in failed — The student ID, email or password is not correct…" | |
| 1.6 | Log in with "Remember me" unticked, close the browser completely, reopen the site | Signed out. With the box ticked you stay signed in | |
| 1.7 | On a phone, open `/register/club` ("Register your club"), leave the confirmation box unticked and tap "Register club" (nothing is sent) | A red message appears right under the box. Ticking the box clears it. Same on `/register` | |

## 2. Student registration and onboarding
| # | Step | Expected | Result |
|:---:|---|---|:---:|
| 2.1 | `/register` with `B220305050` / `lutfun.nahar.b18@student.jnu.ac.bd`, choose the department, check batch (filled as 18), password ×2, tick the confirmation | Success; sent to login. Name comes from the record (Lutfun Nahar) | |
| 2.2 | Register again with the same ID | "An account already exists for this student." | |
| 2.3 | Register with a mismatched ID/email | "Student ID and email do not match a valid JnU student record." | |
| 2.4 | Log in as the new student | Dashboard with "Choose your interests" prompt | |
| 2.5 | Pick 3 interests → Save | Confirmation; suggestions appear under "Find your community." | |
| 2.6 | `/profile` → change interests → Discard, then Clear all → Save | "You have unsaved changes." while editing; Discard restores; Clear all saves empty; prompt returns on the dashboard | |
| 2.7 | `/profile` → **Change picture** → pick one → Save picture; then **Add a bio** → Save bio | The picture appears on the profile, in the navbar (picture only) and in the dashboard hero; the bio shows under the name | |
| 2.8 | `/profile` → Change password with a wrong current password, then with the right one (then change it back) | Wrong: "Your current password is not correct."; right: "Your password has been changed…"; signing in works with the new password | |
| 2.7 | Log in as Nafis → Skip for now → reload | Prompt stays hidden for Nafis in this browser | |

## 3. Club engagement (student)
| # | Step | Expected | Result |
|:---:|---|---|:---:|
| 3.1 | Sadia: Follow the suggested club (Photography Society) on the dashboard | Button becomes "Following"; after reloading, the club appears in "Your communities." as a card with a "Following" chip and its next event | |
| 3.2 | Sadia: **Join** Photography Society | "Request sent. Photography Society will review it."; the card shows "Request pending"; the operator of that club sees the request | |
| 3.3 | Sadia: club page → **Withdraw request** | A JnUVerse popup "Withdraw your request?" (Cancel closes it); after confirming: "Your request was withdrawn." and back to "Request Membership" | |
| 3.3b | Sadia: hover over **Following**, then click it | It turns red and reads "Unfollow"; a popup asks "Unfollow …? Are you sure you want to unfollow?"; Cancel keeps following, Unfollow stops it. Same on Explore Clubs | |
| 3.3c | Sadia → Explore Clubs | A banner hero; moving the mouse near the category tiles pulls them toward it (wide screen). "Picked for you" shows a club she doesn't follow or belong to, with "Shares your interests: …"; cards that share an interest say "Matches your interests"; no "Running a club at JnU?" strip; footer at the bottom | |
| 3.3d | Sadia → Explore Clubs: Show **Following**, then **My clubs**, then **All** | Only followed clubs, then only clubs she's a member of (or a friendly "You don't follow any clubs yet" / "You're not a member of any club yet"), then all again | |
| 3.3e | Sadia → the picked club's **Request to join** → Send request | Popup "Ask to join …?"; toast "Request sent"; the button becomes "Request pending" and My Clubs lists the request (withdraw it there) | |
| 3.4 | Shakil: Robotics & Automation Club page | Note "Your previous membership request was not approved…" + Request Membership | |
| 3.5 | Nafis: Sports Club page | Note "You were removed from this club…" | |
| 3.6b | Anik: **My Clubs** | A hero banner with the text centred and club-type icons floating behind it; cards without "Verified" or "@handle"; buttons View Club + Leave club / Withdraw request / Request to join; unfollow asks first; each action shows a toast | |
| 3.6 | Anik: Photography Society → **Leave Club** | Popup "Leave Photography Society?"; after confirming: "You left Photography Society."; My Clubs no longer lists it as joined | |

## 4. Events (student)
| # | Step | Expected | Result |
|:---:|---|---|:---:|
| 4.1 | Sadia: open an upcoming open event (e.g. Badminton Singles) → Register → confirm | "Registered"; seats left decrease; event in Events → My Registrations | |
| 4.2 | Press Escape in the confirm dialog (before confirming) | Dialog closes; focus back on the Register button | |
| 4.3 | Cancel the registration | Seat freed; event leaves My Registrations | |
| 4.4 | Try Mobile Photography Basics (full) | "Event full" / server message, no registration | |
| 4.5 | Open an event page directly by URL while logged in (paste the link) | Page loads (no endless "Loading event details…") | |

## 5. Ratings (student)
| # | Step | Expected | Result |
|:---:|---|---|:---:|
| 5.1 | Anik dashboard → "Rate your recent events." → rate Arduino Basics Bootcamp 4★ → Submit | Card disappears; "to rate" badge drops by 1; thank-you message | |
| 5.2 | Open Arduino Basics Bootcamp → change rating to 5★ | Saved; average updates | |
| 5.3 | Anik: open Line-Following Robot Workshop | Read-only "Your rating", no widget (7-day window over) | |

## 6. Notices and notifications
| # | Step | Expected | Result |
|:---:|---|---|:---:|
| 6.1 | Robotics operator: Notices → **New notice**; pick **Members only** (then try **One department**) | Each audience card says who can see it; the line under them says who is notified ("Notifies your 6 members." / "every student in that department, even if they don't follow your club"); the preview shows the club-page card as you type; Post notice → toast "Notice posted"; listed first | |
| 6.2 | Anik (member) bell | New notification; clicking opens the Robotics club page | |
| 6.3 | Shakil (follower, not a member) | Does **not** see the members-only notice | |
| 6.4 | Robotics operator: edit the notice text; then delete it | Edit shows who it's for as locked and says students won't be notified again; Save changes is greyed out until you change something; toast "Notice updated"; after a minute the card says "Edited …"; Delete asks "Delete this notice?" (Keep it / Delete notice); toast "Notice deleted" | |
| 6.4b | New notice: type a title, then press Escape (or Cancel) | "Discard this notice?" (Keep writing / Discard); Keep writing keeps the text; an empty form closes straight away | |
| 6.4c | Notices on a phone; chips All / Everyone / Followers / Members / Department; **Sort** Newest first / Oldest first; **View on club page** | Cards stack with the date tile, chips wrap; the order flips with Sort; one hand-drawn audience chip per notice ("CSE students", not the full department name); times like "Dec 1, 2026 · 7:07 PM" (no BST); View on club page opens the club page at that notice | |
| 6.5 | Anik: Notifications → Mark all read | Bell badge clears | |

## 7. Membership review (operator)
| # | Step | Expected | Result |
|:---:|---|---|:---:|
| 7.0 | Robotics operator: sign in → dashboard | Hero banner with the cover photo, a gently floating logo and "Welcome back, Robotics & Automation Club."; a "Club life" lane at the bottom where events, notices and ratings drift sideways and stop while the mouse is on them (a card opens its page); to-do pills (requests to review, collaboration to answer, next event, draft); four cards Members / Followers / Upcoming events / Club rating; no "Verified" badge or "@handle"; footer | |
| 7.0b | Register a **new** club at `/register/club` (any test name and email), then sign in with it | "Your club is registered!" → Sign in → "Welcome to JnUVerse, <club>." and **Get your club ready** with a ring "0/6": Add a logo, Add a cover photo, Write a description, Pick interests, Create your first event, Post your first notice (each opens the right place) | |
| 7.0c | New club: write a description on the club page, back to the dashboard; open Analytics | The heading says "Welcome back", the ring "1/6" and the description step is ticked; Analytics shows one card "Your analytics start after your first event" with New event (no dashes or empty boxes); the checklist disappears once all six are done (Robotics shows none) | |
| 7.0a | Robotics operator, wide screen: the top bar shows only Overview, Explore Clubs, Events; the left side navbar has Members, Manage events, Notices, Collaborations, Analytics. Click **Collapse**, hover an icon, open another page, then expand | Icons only with the name on hover; stays collapsed on the next page; expands again. On a phone, ☰ opens the same links as a drawer from the left | |
| 7.0b | Dashboard: click **Edit profile** (hero or the green tile) | The club page opens with the edit form already open | |
| 7.1 | Robotics operator dashboard → Membership requests → **Approve** Sumaiya Rahman | Toast "Request approved"; Members card +1, "to review" −1 | |
| 7.1b | Dashboard → **Reject** on a request → Cancel | Popup "Reject …'s request?"; Cancel keeps the request (rejecting is tested in 7.2) | |
| 7.2 | **Reject** a request on the Members page (Requests tab) | A popup "Reject …'s request?" with the student; after confirming, a toast; the request leaves the list and the student sees the rejected note | |
| 7.3 | Members → **Remove** on a member (popup; try Escape first) | Popup "Remove …?" with the student; after confirming, a toast; the student sees the "removed" note | |
| 7.4 | Members page search "Rahman" | List filters; student emails never shown | |
| 7.4b | Members page: Sort (Name, Newest first, Batch), department chips, **Download CSV** | The list reorders; chips filter (they wrap on a phone); the CSV has name, student ID, department, batch and date, no emails | |

## 8. Events, banners and attendance (operator)
| # | Step | Expected | Result |
|:---:|---|---|:---:|
| 8.1 | Robotics operator: New event with a valid photo (PNG/JPG/WebP ≤ 5 MB); pick a start, then **2 hours** | The end is filled in; the preview looks like a students' event card; Save draft → back on Manage events with a "Draft saved" toast; photo on the event page and list | |
| 8.1b | New event: type a title, then Cancel; try closing the tab | "Unsaved changes" note; "Discard your changes?" (Keep editing / Discard changes); the browser warns | |
| 8.1c | Edit a draft → **Save and publish** | Popup with date and place; after confirming, Manage events shows "Event published" (not offered on a published event) | |
| 8.2 | Upload a 6 MB image / a renamed text file as banner | Size message / server error message; nothing saved | |
| 8.3 | Publish the draft; edit venue; then cancel it (More → Cancel event; Escape closes popups first) | Publish and Cancel ask in the modern popup with the event photo; toasts after each; Published → editable → Cancelled (final); registered students notified | |
| 8.3b | Manage events: each event shows one main button (Publish for a draft, Edit for an upcoming event, Attendees after it ends), View and More | More lists the rest (Edit, Attendees, Report, Ratings, Cancel event); times like "Mon, Dec 7, 2026 · 4:00 – 7:00 PM" with no BST; no "Locked" pill or Refresh button; tabs wrap on a phone | |
| 8.4 | Ended event (Arduino Basics Bootcamp) → Attendees | Cards Registered 6 / Attended "5 of 6 · 83% came" / Seats left; each student with their picture; ticks enabled; times like "2:00 – 5:00 PM" with no BST or RSVP | |
| 8.5 | Untick one student → the "Unsaved changes" bar at the bottom → **Save attendance** → reload | A toast "Attendance saved: N of 6 …"; the Attended card changes; ticks persist | |
| 8.5b | Untick one student, then click the sidebar or the back link; try closing the tab | "Leave without saving?" (Stay and save / Leave); the browser warns; **Undo** in the bar puts the ticks back | |
| 8.5e | As the Robotics operator open the event page of a Robotics draft, an upcoming and an ended event, then another club's event | "Your club's event" with Edit event (draft, upcoming) and Attendees / Report (published); ended says it can't be changed; another club's event only says you can't register as a club; no Add to calendar on the draft | |
| 8.5d | Sign in **without** "Remember me"; Attendees → **View event**; then the browser Back button | The event page opens in the same tab, still signed in; Back returns to Attendees | |
| 8.5c | Search "Nusrat"; chips All / Attended / Absent; **Download CSV** | The list filters; the CSV has name, student ID, department, batch, registered date and attended, no emails | |
| 8.6 | Mark all / Clear all / Discard | Affect every registration (all pages) | |
| 8.7 | Attendees of an upcoming or cancelled event | No Attended column or chips; one line "You can mark attendance from Mon, Dec 7, 2026 · 4:00 PM." (or the cancelled reason); the Attended card shows "–" | |

## 9. Club profile (operator)
| # | Step | Expected | Result |
|:---:|---|---|:---:|
| 9.1 | Navbar club logo → club page → Edit Profile | No "Club Status" card; the form starts with one line on saving ("Photos save as soon as you pick them…"), then Logo and Cover photo (no Editable / Public pills); the Student View preview shows Follow / Request Membership greyed with "Preview: … work for students only" and they cannot be clicked; on a phone the About card and form come before the preview | |
| 9.2 | Upload logo (drag & drop and click), replace, remove | Preview updates; logo on cards, profile, navbar avatar | |
| 9.3 | Logo > 2 MB / not an image | Error message; nothing saved | |
| 9.3b | Edit Profile → Cover Photo: upload, replace, remove (and a file > 5 MB) | Cover shows on the club card, Explore Clubs featured panel and home page; error for the large file | |
| 9.4 | Change interests and contact email → Save; Cancel discards edits | Tags update on profile and Explore Clubs | |
| 9.4b | Type in "About the club", then Cancel; then try closing the tab | "Unsaved changes" by the Save button; Cancel asks "Discard your changes?" (Keep editing keeps the text, Discard changes closes the form); the browser warns before leaving | |

## 10. Collaborations (operator)
| # | Step | Expected | Result |
|:---:|---|---|:---:|
| 10.1 | Robotics operator → Collaborations → **Propose a collaboration**: pick Debate Circle from the logo cards, a title, optional details and event → Send request | Toast "Request sent"; the Sent tab opens with it first ("Waiting for their answer"); Debate operator notified | |
| 10.1b | Propose form: Green Earth Club card; type something then press Escape | Green Earth is greyed out with "A request is already waiting"; Escape asks "Discard this request?" (Keep writing / Discard) | |
| 10.2 | Propose again to the same club | The club card is greyed out ("A request is already waiting"); if it slips through, the form says a request with that club is already waiting | |
| 10.3 | Robotics operator: **Accept** the Green Earth request (popup with its logo: told, partners on both club pages, can't be undone); Debate operator declines step 10.1 (or Robotics → **Cancel request**) | Toasts; the status chip changes; after Accept, Green Earth appears in "Your partner clubs" and on both club pages | |
| 10.3b | Collaborations: **Details** on a request; chips All / Waiting / Accepted / Declined / Cancelled; Sort; phone width | Popup with both logos, text, linked event, sent and answered times (no BST, no raw ID); chips wrap on a phone | |
| 10.4 | Notification click (collaboration_update) | Opens `/operator/collaborations` | |

## 11. Content reports
| # | Step | Expected | Result |
|:---:|---|---|:---:|
| 11.1 | Sadia: report a club, reason "Spam" | "Report received"; listed in My Reports as "Received" | |
| 11.2 | Report the same club again | "You have already reported this" | |
| 11.3 | Reason "Other" with empty details | Field error | |
| 11.4 | Robotics operator on Robotics club/event pages | No Report button | |
| 11.5 | Anik → flag icon (My Reports) | Sports Club report with steps Received ✔ → **Under review** → Decision, "Sent … / Updated …" dates; "How reports work" and "What the statuses mean" cards; no count tiles or REP codes | |
| 11.6 | Rakib → My Reports; Sadia → My Reports | Rakib: last step green **Resolved**; Sadia: last step grey **Dismissed** (her new report from 11.1 is listed as Received) | |
| 11.7 | My Reports at phone width (375 px) | One card per report, nothing cut off, no sideways scrolling | |
| 11.8 | Platform team: `/admin/` on the backend (local admin account) → Content reports | "JnUVerse admin"; each report reads like "Spam report on Cultural Forum" with Reported, Reported by, Sent, Updated; search works; no "Add content report" | |
| 11.9 | Open Sadia's report, change Status to **Under review**, Save; then select two reports → Action "Mark selected reports as resolved" → Go | Only Status is editable; the list shows the new status and an Updated date; Sadia's My Reports shows the new step and "Updated …" | |
| 11.10 | Admin → Events / Collaboration requests / Event ratings; Users → a student | The three sections open read-only (no Add, no Save); ratings show no student; the user page shows the password hashed with **Reset password** | |

## 12. Analytics and activity
| # | Step | Expected | Result |
|:---:|---|---|:---:|
| 12.1 | Robotics operator → Analytics → presets and a custom range; From later than To | Both sections update; the line under the filter says which events are counted; error for reversed dates; page dims while loading | |
| 12.1b | Analytics: the four cards (Events, Registrations, Attendance, Rating); **Registered and attended by month** (Chart / Table); hover a month | Plain words (no "Report 5/3", "Fill rate", "Upcoming / ongoing"); grouped columns with a tooltip per month and the note that attendance only counts ended events | |
| 12.1c | Analytics: **Download CSV**; at phone width the events list | CSV: event, date, status, registered, seats, seats filled %, attended, attendance %, rating, ratings; on a phone each event is a small card, nothing cut off | |
| 12.1d | How your club compares: switch Registrations / Attendance / Rating | Each club with its hand-drawn logo, yours marked "(you)"; the line "You're 1st of 6 clubs for registrations." changes with the switch | |
| 12.2 | After step 8.5, check My Club attendance and the Arduino Basics Bootcamp event report | Attendance figures and response rate changed accordingly | |
| 12.2b | Event report of Line-Following Robot Workshop (Analytics → its name) | Sections "Who came" and "Ratings" (no "Report 1/2", no "÷"); cards Registered 10, Attended 8, Attendance 80.0%; an amber box "Most came from Computer Science and Engineering (CSE): 4 of the 8 who came" beside Download CSV; rounded bars on a light track with "4 of 4 · 100%", Mathematics half full "1 of 2 · 50%"; Download CSV (department, registered, attended, attendance %); "Rating closed on Nov 17, 2026, 7 days after the event."; the donut ring with 4.6 in the middle and 5★ 4 · 4★ 3 | |
| 12.2c | Event report of Robo Soccer Challenge (upcoming) | One card "The report opens after the event ends" with the end time and "So far 18 students have registered" (no empty boxes or zeros) | |
| 12.2d | Ratings button on Attendees, and Manage events → More → Ratings | The same donut panel (no "Auditorium Consensus", "Rating Tier", "Audience Share" or Refresh), the privacy line and **Full report**; on an ended event Attendees says "Seats left … Registration closed" | |
| 12.3 | Chart / Table switch, hover and Tab through bars | Same numbers in both views; tooltips on hover and focus | |
| 12.4 | Anik → Activity | Score in the middle of the ring = clubs joined + events attended + ratings given; attendance rate ≤ 100 % | |
| 12.4b | Anik → Activity: hover each part of the ring and each legend row | The part lifts, the others fade, its number, name and share show in the middle; the level card shows the level and "N more points to …" | |
| 12.4c | Anik → Activity → "Rate now" (or "Rate recent events") | Opens the dashboard scrolled to "Rate your recent events" (hidden when nothing is waiting for a rating) | |

## 13. Cross-cutting
| # | Step | Expected | Result |
|:---:|---|---|:---:|
| 13.1 | Phone width (375 px, browser dev tools) on dashboard, events, analytics | No sideways scrolling; menu button opens mobile menu | |
| 13.2 | Laptop width 1024 px as operator | Navbar fits; Logout visible | |
| 13.3 | Keyboard only: Tab through a page, open and close a dialog | Visible focus; Escape closes; focus returns | |
| 13.4 | Delete `access_token` and `refresh_token` in dev tools → reload a protected page | "Your session has expired" on the right login page; returns after login | |

---

## 14. Defects found

| # | Step | What happened | Screenshot | Severity | Owner |
|:---:|---|---|---|---|---|
| | | | | | |
