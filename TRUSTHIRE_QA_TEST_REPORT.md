# TrustHire — Manual QA Test Report & Test Case Document

| Field | Details |
| --- | --- |
| **Application Under Test** | TrustHire — *Check before you apply.* |
| **Local URL Tested** | `http://localhost:3000` |
| **Dev App URL** | `https://ais-dev-5iwb5f4374noxjethdfrtv-1051859912318.asia-southeast1.run.app` |
| **Shared App URL** | `https://ais-pre-5iwb5f4374noxjethdfrtv-1051859912318.asia-southeast1.run.app` |
| **Document Date** | 2026-12-29 |
| **Browser Clock (UTC)** | `2026-12-29T09:37:14.445Z` |
| **Browser & Tooling** | Headless Chromium (`playwright-cli 0.1.22`) on Linux |
| **Viewports Tested** | Mobile `375×812`, Tablet `768×1024`, Desktop `1366×900` |
| **Test Data Policy** | Synthetic/fake data only (no real PII, emails, phone numbers, documents, or API keys) |
| **Release Recommendation** | **NO-GO** (until Critical/High blockers BUG-01, BUG-02, BUG-03 are fixed and re-tested) |

---

## 1. Executive Summary

TrustHire was manually tested end-to-end in headless Chromium across all six navigation tabs (**Scam Checker**, **Ghost Detector**, **Docs**, **Tracker**, **Learn**, **History**) as well as cross-cutting concerns (data persistence, security, accessibility, responsiveness, dark mode, and performance).

- **Total Test Cases:** `64`
- **Passed:** `41` (`64.1%` overall · `68.3%` of `60` executed)
- **Failed:** `19` (`29.7%` overall)
- **Blocked:** `1` (`TC-63`)
- **Not Tested:** `3` (`TC-28`, `TC-33`, `TC-62`)
- **Unique Bugs Logged:** `14` (`1` Critical, `2` High, `4` Medium, `7` Low)

### Module-by-Module Results Matrix

| Module | Total | Pass | Fail | Blocked | Not Tested | Pass Rate (All) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Scam Checker (`TC-01`–`TC-19`) | 19 | 12 | 7 | 0 | 0 | 63.2% |
| Ghost Job Detector (`TC-20`–`TC-28`) | 9 | 6 | 2 | 0 | 1 | 66.7% |
| Docs Analyzer (`TC-29`–`TC-33`) | 5 | 3 | 1 | 0 | 1 | 60.0% |
| Application Tracker (`TC-34`–`TC-45`) | 12 | 7 | 5 | 0 | 0 | 58.3% |
| Learn & History (`TC-46`–`TC-50`) | 5 | 4 | 1 | 0 | 0 | 80.0% |
| Cross-Cutting (`TC-51`–`TC-64`) | 14 | 9 | 3 | 1 | 1 | 64.3% |
| **Total** | **64** | **41** | **19** | **1** | **3** | **64.1%** |

### Top 5 Risks

1. **Unhandled blank-screen crashes (Critical — BUG-01):** Any HTTP `200` non-JSON/HTML response, malformed JSON response, or unexpected `localStorage` scan shape crashes Scam Checker, Ghost Detector, Docs Analyzer, or History to an empty white page with no React Error Boundary.
2. **Unbounded live AI latency (High — BUG-03):** The live `POST /api/analyze-scam` call timed out after `35,004 ms` with no client timeout, cancel control, or rule-based findings displayed while waiting.
3. **Broken tablet layout at `768px` (High — BUG-02):** Every tab overflows horizontally by `57px` (`825px` vs `768px`), pushing the Dark Mode toggle off-screen and jamming `"History"` against the right edge.
4. **Detection blind spots (Medium — BUG-04, BUG-06):** The built-in Infosys impersonation sample (`careers@infosys-careers-portal-in.xyz`) did not trigger `email-domain-mismatch`, and Hindi-only scam text triggered `0` rule-based flags.
5. **Data-loss & recovery UX gaps (Medium — BUG-12, BUG-13):** Deleting a Tracker entry removes it immediately without confirmation or Undo, and the Follow-up modal error state has no Retry button.

---

## 2. Test Plan & Scope

### What Was Tested
1. **Functional testing:** Every visible tab, button, dropdown, form input, modal, link, and localStorage action across Scam Checker, Ghost Detector, Docs, Tracker, Learn, and History.
2. **Positive scenarios:** All 5 `"Try an example"` posts in Scam Checker (3 scam, 2 genuine), Ghost Detector sample post, valid Tracker workflows, PDF upload preview, Learn guides, and History reopen/clear/reported flows.
3. **Negative scenarios:** Empty and whitespace-only inputs, `<15` char text, `11,520`-char paste, emojis, special characters, `<script>` / `<img onerror>` XSS payloads, Hindi-only scam text, invalid email (`not-an-email`), `javascript:alert(1)` links, future dates (`2030-05-01`, `2030-01-15`), negative/text values in numeric field (`-5`, `-3`, `"abc"`), unsupported `.txt`, empty `.pdf`, and `>10 MB` `.pdf`.
4. **Boundary value testing:** Risk score `0` and `100`, Tracker 14-day ghosted threshold (`2026-12-16` = day 13, `2026-12-15` = day 14, `2026-12-14` = day 15 relative to `2026-12-29`), and `8,000`-character input limit.
5. **AI response handling:** One live `/api/analyze-scam` call (timed out after 35s), plus deterministic `page.route` tests for delayed loading spinner, HTTP `500` error + Retry + rule fallback, HTTP `200` non-JSON HTML, and malformed JSON schema.
6. **Data & storage:** Page reload persistence, clear/cancel/confirm flows, corrupted JSON in `localStorage`, malformed scan object in `localStorage`, and HTML/storage scan for exposed API keys.
7. **Duplicate & edge actions:** Double-clicking `"Check this job"` during loading, duplicate Tracker entries, Edit then Cancel, immediate Delete check, and rapid cycling across all 6 tabs.
8. **UI/UX, visual & responsive:** Light and dark mode contrast/persistence, toast placement vs footer, empty states, copy/disclaimers, and layouts at `375×812`, `768×1024`, and `1366×900`.
9. **Accessibility:** `Tab` focus indicators, `Escape` dismissal on dropdown and modal, form labels, image `alt` checks, and touch target heights.
10. **Performance basics:** Initial Navigation Timing (`DOMContentLoaded: 147 ms`, `load: 148 ms`) and console/WebSocket error hygiene.

### Live API vs Mocked Interception Transparency
- One real live request was sent to `/api/analyze-scam` using fake Example 0 (`TCS Offer Asking for Laptop Fee`) and timed out after `35,004 ms` (`TC-06`).
- All other API-dependent tests (`HTTP 500`, `HTTP 200 HTML`, malformed JSON, boundary scores `0`/`100`, mocked `High` ghost result, follow-up modal success/error, and Docs `500`/HTML) used Playwright `page.route` interception inside the test script. No application code was altered and no mock code was added to the app.

### Not Tested / Out of Scope
- **Cross-browser testing (`TC-62`):** Firefox, Safari, and Edge are not installed in this Linux container.
- **Live Ghost Detector & Docs Analyzer AI calls (`TC-28`, `TC-33`):** Skipped after `/api/analyze-scam` timed out >35s to avoid slow redundant backend calls.
- **Custom live Scam Checker verdicts (`TC-63`):** Blocked by the >35s timeout observed in `TC-06`.
- **Paid Deep Research agent:** Intentionally not built after user declined the paid API key setup.

---

## 3. Complete Test Case Table (64 Test Cases)

| TC ID | Module | Area | Scenario | Steps | Test Data | Expected Result | Actual Result | Status | Severity | Bug |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| TC-01 | Scam Checker | Functional | Home page initial load & layout | Open `http://localhost:3000` at `1366×900` | N/A | Header `"TrustHire"` / `"Check before you apply."`, 6 nav tabs, textarea, optional fields, `"Check this job"` | Loaded cleanly; 0 console errors, 0 WebSocket errors | Pass | Low | — |
| TC-02 | Scam Checker | Positive | Example 0 rule checks | Load `"TCS Offer Asking for Laptop Fee (Scam)"`, click `"Check this job"` | Built-in sample 0 | Flags fee, free email, WhatsApp, no interview, salary, urgency, docs, grammar, link | All 9 rules triggered: `asks-for-money`, `free-email-big-company`, `whatsapp-telegram-only`, `no-interview-offer`, `unrealistic-salary`, `urgency-pressure`, `sensitive-documents`, `grammar-issues`, `shortened-or-form-link` | Pass | High | — |
| TC-03 | Scam Checker | Positive | Example 1 rule checks | Load `"Data Entry & Review Telegram Task (Scam)"`, click `"Check this job"` | Built-in sample 1 | Flags scam patterns | 6 rules triggered: `asks-for-money`, `free-email-big-company`, `whatsapp-telegram-only`, `no-interview-offer`, `unrealistic-salary`, `urgency-pressure` | Pass | High | — |
| TC-04 | Scam Checker | Positive | Example 2 domain mismatch rule | Load `"Infosys Impersonation Domain (Scam)"`, click `"Check this job"` | `Infosys`, `careers@infosys-careers-portal-in.xyz` | Triggers `email-domain-mismatch` rule | 6 other rules fired (`asks-for-money`, `no-interview-offer`, `unrealistic-salary`, `urgency-pressure`, `sensitive-documents`, `shortened-or-form-link`), but **`email-domain-mismatch` did NOT fire** | Fail | Medium | BUG-04 |
| TC-05 | Scam Checker | Positive | Genuine examples 3 & 4 | Load Swiggy & Zoho samples, click `"Check this job"` | Built-in samples 3 & 4 | 0 false-positive rule flags | 0 rule flags triggered for both genuine samples | Pass | High | — |
| TC-06 | Scam Checker | AI Handling | Live Gemini AI analysis | Load sample 0, click `"Check this job"` without mocking | Built-in sample 0 | Valid JSON result within reasonable time or graceful client timeout | Request did not return within `35,004 ms`; no client timeout or cancel button shown | Fail | High | BUG-03 |
| TC-07 | Scam Checker | Negative | Empty & whitespace-only input | Submit empty textarea, then `"     "` | `""`, `"     "` | Clear validation error, no API call | Shown: `"Paste a job post, HR message, or offer email before checking."` | Pass | Medium | — |
| TC-08 | Scam Checker | Negative | Short text (<15 chars) | Enter `"Short msg"`, click Check | `"Short msg"` | Clear minimum-length error | Shown: `"Please paste a little more text (at least 15 characters) for an accurate check."` | Pass | Low | — |
| TC-09 | Scam Checker | Boundary | Very long input (11,520 chars) | Fill 11,520-char string | Repeated genuine text | Accepts or clearly warns that pasted text was truncated | Silently truncated to `8,000` chars via `maxLength`; counter showed `8,000 / 8,000` with no truncation warning | Fail | Low | BUG-07 |
| TC-10 | Scam Checker | Security | XSS, emojis & mixed Hindi | Paste script/img tags + emojis + Hindi; render mocked `<script>` flag | `<script>window.__xss=1</script> <img src=x onerror=...> 🚀💰` | No script execution; literal text rendered safely | `window.__xss === false`; `<script>window.__xss=4</script>` rendered escaped as plain text | Pass | Critical | — |
| TC-11 | Scam Checker | Negative | Hindi-only scam message rules | Submit Hindi-only scam asking fee, instant offer, Aadhaar, OTP, WhatsApp | Hindi text (₹2500 fee, Aadhaar, OTP, WhatsApp) | Rule layer catches fee/document/WhatsApp signals | **0 rule flags triggered (`[]`)** because rules match English keywords only | Fail | Medium | BUG-06 |
| TC-12 | Scam Checker | Negative | Invalid email & `javascript:` link | Enter `not-an-email` & `javascript:alert(1)`, submit | Invalid email & URL | Inline validation warning on invalid format | Both inputs are `type="text"`; accepted without error and sent to `/api/analyze-scam` | Fail | Low | BUG-08 |
| TC-13 | Scam Checker | Edge Action | Double-click protection while loading | Delay API 650 ms; click `"Check this job"` twice | Mixed scam text | Button disabled with spinner; only 1 request fired | Button disabled (`"Analyzing job…"`) with spinner; `calls === 1` | Pass | Medium | — |
| TC-14 | Scam Checker | AI Handling | AI HTTP 500 error & fallback | Return 500 JSON `{ error: "Simulated 500" }` | Scam text | Shows error, Retry button, and instant rule signals | Error shown with Retry button and matched rule-based signals | Pass | High | — |
| TC-15 | Scam Checker | AI Handling | HTTP 200 HTML / malformed JSON | Return 200 `<html>bad</html>` and `{ riskScore: "bad", verdict: "UNKNOWN" }` | Scam text | Friendly parse/schema error; app stays usable | **Blank white screen crash**: `TypeError: Cannot read properties of undefined (reading 'filter')` at `ScamResultCard.tsx:37:25` | Fail | Critical | BUG-01 |
| TC-16 | Scam Checker | Boundary | Risk score boundary `100` | Mock score `100`, verdict `High Risk` | Fake scam post | Renders 100 meter, badge, disclaimer, auto-saves to History | Rendered `100` red arc, `High Risk`, full disclaimer, `"Saved to history"`, header badge `History 1` | Pass | High | — |
| TC-17 | Scam Checker | Boundary | Risk score boundary `0` | Mock score `0`, verdict `Likely Safe` | Fake genuine post | Renders 0 meter, badge, disclaimer, auto-saves | Rendered `0` grey arc, `Likely Safe`, full disclaimer, header badge `History 2` | Pass | High | — |
| TC-18 | Scam Checker | Functional | Copy report & Report this job | Click both buttons after score 100 result | Score 100 result | Copies report; saves job to Reported list | Saved to `trusthire_reported_jobs_v1`; button switched to `"Saved to Reported"` (toast overlap logged in BUG-09) | Pass | Medium | — |
| TC-19 | Scam Checker | Accessibility | Escape key on `"Try an example"` menu | Open dropdown, press `Escape` | N/A | Menu closes | Menu stayed open (`closed: false`) | Fail | Low | BUG-05 |
| TC-20 | Ghost Detector | Positive | Example post & rule signs | Click `"Load a likely ghost job example"`, submit (mocked API) | Built-in ghost sample | Fires ghost rule checks | All 6 rules fired: `posted-long-ago`, `reposted-often`, `pipeline-wording`, `wide-salary-range`, `vague-responsibilities`, `generic-requirements` | Pass | High | — |
| TC-21 | Ghost Detector | Content Safety | High likelihood wording & caveat | Inspect result card text after mocked `High` response | Mocked High result | Never claims a job is definitely fake; shows suggestion & caveat | Badge `"Ghost likelihood: High"`, suggestion shown, caveat `"cannot prove a role is closed or fake"`. Subtitle states `"rather than claiming a listing is definitely fake."` | Pass | High | — |
| TC-22 | Ghost Detector | Negative | Empty & whitespace validation | Submit empty and `"     "` | `""`, `"     "` | Validation alert | Shown: `"Paste a job description to check for ghost job signals."` | Pass | Medium | — |
| TC-23 | Ghost Detector | Negative | Future `Date posted` | Enter `2030-05-01` and submit | `2030-05-01` | Rejected or warned as future date | No `max` attribute; `2030-05-01` accepted and sent to `/api/analyze-ghost` | Fail | Low | BUG-10 |
| TC-24 | Ghost Detector | Negative | Negative & text in `Times seen posted` | Type `"abc"`, then `"-5"` / `"-3"` | `"abc"`, `"-5"` | Blocks invalid values | `"abc"` blocked; `-5` allowed while typing but blocked on submit via HTML5 `min="1"` (`"Value must be greater than or equal to 1."`) | Pass | Low | — |
| TC-25 | Ghost Detector | Negative / Security | Long input (10k+ chars) & XSS | Fill 10,000+ chars with `<script>` | XSS + 10k chars | No XSS; length warning shown | Capped at `8,000`, long-input warning displayed, `window.__gxss === false` | Pass | Medium | — |
| TC-26 | Ghost Detector | AI Handling | API HTTP 500 error & Retry | Return 500 JSON | Valid text | Clear error alert + Retry button | Shows `"Ghost API failure"` + Retry button | Pass | High | — |
| TC-27 | Ghost Detector | AI Handling | HTTP 200 HTML response | Return 200 `<html>bad</html>` | Valid text | Friendly error; no crash | **Blank white screen crash**: `TypeError: Cannot read properties of undefined (reading 'length')` at `GhostDetector.tsx` | Fail | Critical | BUG-01 |
| TC-28 | Ghost Detector | AI Handling | Live Gemini AI check | Submit without mocking | Built-in ghost sample | Valid AI likelihood response | Skipped live call after `TC-06` timed out >35s | Not Tested | Medium | — |
| TC-29 | Docs Analyzer | Negative | Unsupported `.txt` & empty `.pdf` | Upload `notes.txt`, then 0-byte `empty.pdf` | Synthetic buffers | Clear format/empty errors | Shown: `"Unsupported format. Upload a PDF (.pdf), Word (.docx), Excel (.xlsx), or PowerPoint (.pptx) file."` and `"This file appears to be empty..."` | Pass | Medium | — |
| TC-30 | Docs Analyzer | Boundary | File `>10 MB` limit | Upload `10 MB + 100 B` `.pdf` | Synthetic buffer | Rejects oversized file | Shown: `"File exceeds the 10 MB limit. Please upload a smaller document."` | Pass | Medium | — |
| TC-31 | Docs Analyzer | Positive / Error | Valid `.pdf` + API 500 error | Upload small `.pdf`, submit mocked 500 | `sample-offer.pdf` | Preview card shown; error + Retry on 500 | Preview card rendered; `"Docs error"` + Retry button shown | Pass | Medium | — |
| TC-32 | Docs Analyzer | AI Handling | HTTP 200 HTML response | Return 200 `<html>bad</html>` on analyze | `ok.pdf` | Friendly error; no crash | **Blank white screen crash**: `Cannot read properties of undefined (reading 'length')` | Fail | Critical | BUG-01 |
| TC-33 | Docs Analyzer | AI Handling | Live Gemini document analysis | Submit real PDF without mocking | N/A | Grounded summary & extracted terms | Skipped live call due to slow upstream Gemini latency in `TC-06` | Not Tested | Medium | — |
| TC-34 | Tracker | Functional | Empty state & required validation | Clear storage, open Tracker, submit empty form | Empty form | Clean empty state; required field error | Both displayed properly | Pass | Medium | — |
| TC-35 | Tracker | Boundary | 14-day threshold: Day 13 | Seed `dateApplied: 2026-12-16` (today `2026-12-29`) | `AlphaDay13` | NOT marked `Probably ghosted` | `a13Ghosted: false` (`13d since update`) | Pass | High | — |
| TC-36 | Tracker | Boundary | 14-day threshold: Day 14 | Seed `dateApplied: 2026-12-15` | `BetaDay14` | Marked `Probably ghosted` | `b14Ghosted: true` (`14d since update`) | Pass | High | — |
| TC-37 | Tracker | Boundary | 14-day threshold: Day 15 | Seed `dateApplied: 2026-12-14` | `GammaDay15` | Marked `Probably ghosted` + banner | `g15Ghosted: true`; `"Follow up now"` banner shows count `2` | Pass | High | — |
| TC-38 | Tracker | Negative | Future `Date applied` | Add app dated `2030-01-15` | `FutureCorp`, `2030-01-15` | Blocked or flagged as future date | Accepted with no `max` attribute and **mislabeled `"Applied 15 Jan 2030 · Today"`** | Fail | Low | BUG-10 |
| TC-39 | Tracker | Security | `javascript:` job link sanitization | Seed `jobLink: "javascript:alert(1)"` | `BetaDay14` | Unsafe URI not rendered as anchor href | `a[href^="javascript:"]` not present in DOM | Pass | Critical | — |
| TC-40 | Tracker | Edge Action | Duplicate application entry | Add identical `AlphaDay13 / QA Engineer / 2026-12-16` twice | Duplicate entry | Warn user or prevent accidental duplicate | Saved twice side-by-side with no warning | Fail | Low | BUG-11 |
| TC-41 | Tracker | Edge Action | Edit then Cancel | Click Edit, change notes, click Cancel | `UNSAVED_CANCELLED_NOTE` | Original record preserved | Unsaved text discarded cleanly | Pass | Medium | — |
| TC-42 | Tracker | Edge Action | Delete application safety | Click Delete icon button | `FutureCorp` | Confirmation or Undo option | Deleted immediately (`6 -> 5`) with **no confirm dialog and no Undo button** | Fail | Medium | BUG-12 |
| TC-43 | Tracker | Functional | Search & status filter | Search `"DeltaInterview"`, `"ZZZ_NO_MATCH"`, filter `"Interview"` | Seeded tracker entries | Accurate filtering + no-match message | All 3 filter checks passed | Pass | Medium | — |
| TC-44 | Tracker | Accessibility | Follow-up modal Escape key | Open modal (mocked success), press `Escape` | `BetaDay14` | Modal closes on `Escape` | Modal opened and showed subject/body, but **`Escape` did NOT close it** | Fail | Low | BUG-05 |
| TC-45 | Tracker | AI Handling | Follow-up modal API 500 error | Open modal with mocked 500 | `BetaDay14` | Shows error and Retry button | Shows `"Follow-up failed"`, **no Retry button** | Fail | Medium | BUG-13 |
| TC-46 | Learn | Functional | All 4 guides, `cybercrime.gov.in`, `1930` | Switch through all 4 guides | N/A | All guides readable; link & helpline visible | 4 guides present & clickable; `cybercrime.gov.in` link and `1930` present | Pass | High | — |
| TC-47 | History | Persistence | Auto-save, reload & reopen | Scan fake scam job → reload → History → click item | `ScamCo QA` (score 95) | Item persisted; full report reopens with `"Back to history"` | Passed (`showsScan: true`, `reopened: true`) | Pass | High | — |
| TC-48 | History | Functional | Clear history Cancel & Confirm | Click Clear history → Cancel, then Confirm | 1 saved scan | Cancel keeps data; Confirm wipes & shows empty state | Cancel kept item; Confirm cleared storage and showed empty message | Pass | Medium | — |
| TC-49 | History | Functional | Reported jobs list & remove | Report job → History → Reported → Remove | `ScamCo QA` | Listed & removed cleanly | Listed and deleted from `trusthire_reported_jobs_v1` | Pass | Medium | — |
| TC-50 | History | Negative / Storage | Malformed saved scan record | Store scan missing expected field in `localStorage`, open History | Corrupted scan object | Graceful fallback / skip malformed item | **Crash**: `TypeError: Cannot read properties of undefined (reading 'slice')` at `History.tsx:221:36` | Fail | Medium | BUG-01 |
| TC-51 | Cross-Cutting | Data & Storage | Corrupted JSON in `localStorage` | Write `{bad json`, `[not valid`, `12345`, `invalid`, reload | Corrupted strings | Recovers gracefully without crash | Recovered cleanly (`rootLen: 1038`, no error banner) | Pass | High | — |
| TC-52 | Cross-Cutting | Security | API key exposure scan | Regex scan HTML & `localStorage` | N/A | No `AIza...` or `GEMINI_API_KEY` | `html: false`, `storage: false` | Pass | Critical | — |
| TC-53 | Cross-Cutting | Content Safety | Footer privacy note | Inspect footer on home & Docs | N/A | Clear privacy statement visible | `"Your text is sent only for analysis. Nothing is stored on a server."` | Pass | Medium | — |
| TC-54 | Cross-Cutting | UI & Theme | Light/dark toggle & persistence | Toggle dark, screenshot, reload | N/A | Crisp contrast in both themes; preference persists | Dark mode visually clean & persisted across reload | Pass | Medium | — |
| TC-55 | Cross-Cutting | Edge Action | Rapid tab switching | Rapidly cycle all 6 tabs forward & reverse | N/A | No errors or stuck state | Smoothly returned to Scam Checker with 0 page errors | Pass | Low | — |
| TC-56 | Cross-Cutting | Responsive | Mobile `375×812` across all 6 tabs | Resize to `375×812`, click all 6 tabs | All tabs | No horizontal overflow or clipped labels | `scrollWidth: 375 === innerWidth: 375` on all 6 tabs; 0 clipped nav labels | Pass | High | — |
| TC-57 | Cross-Cutting | Responsive | Tablet `768×1024` across all 6 tabs | Resize to `768×1024`, click all 6 tabs | All tabs | No horizontal overflow; dark mode button visible | **`scrollWidth: 825 > innerWidth: 768` (57px overflow) on ALL 6 tabs**; dark mode toggle pushed off-screen and `"History"` jammed to edge | Fail | High | BUG-02 |
| TC-58 | Cross-Cutting | Responsive | Desktop `1366×900` across all 6 tabs | Resize to `1366×900`, click all 6 tabs | All tabs | No horizontal overflow | `scrollWidth: 1366 === innerWidth: 1366` on all 6 tabs | Pass | Medium | — |
| TC-59 | Cross-Cutting | Accessibility | Keyboard Tab focus, labels & `alt` | Press `Tab` across header; audit inputs & images | N/A | Visible focus rings; all inputs labeled; no missing `alt` | Visible `2px solid` focus rings; 0 unlabeled inputs; 0 images without `alt` | Pass | Medium | — |
| TC-60 | Cross-Cutting | Accessibility | Touch target heights (`>= 40px`) | Measure button heights in header & mobile nav | `375px` & `1366px` | Interactive controls `>= 40px` (ideally `44px` on touch) | Desktop nav `36px`, mobile nav `38px`, brand btn `38px`, Tracker row btns `38px` | Fail | Low | BUG-14 |
| TC-61 | Cross-Cutting | Performance | Initial load & console hygiene | Measure Navigation Timing on `/` | Cold localhost load | Fast load, 0 runtime/WS errors | `DOMContentLoaded: 147 ms`, `load: 148 ms`, 0 console errors, 0 WS errors | Pass | Low | — |
| TC-62 | Cross-Cutting | Cross-Browser | Firefox / Edge / Safari | N/A | N/A | Parity across browsers | Only headless Chromium installed in container | Not Tested | Medium | — |
| TC-63 | Cross-Cutting | Positive (Live) | Custom genuine & scam posts via live AI | Submit custom posts to live Gemini | Fake scam/genuine text | Sensible live verdicts & scores | Blocked by `>35s` timeout observed on live `/api/analyze-scam` (`TC-06`) | Blocked | High | BUG-03 |
| TC-64 | Cross-Cutting | UI/UX | Toast overlap over footer | Click `"Report this job"`, inspect full-page capture | Score 100 result | Toast does not obscure footer links | Bottom-right toast `"Added to your local Reported list."` overlapped `"Helpline 1930 · Safety guides"` | Fail | Low | BUG-09 |

---

## 4. Detailed Bug Reports (14 Bugs)

### BUG-01 — Non-JSON HTTP 200 or malformed API/storage payloads crash the app to a blank white screen
- **Module:** Shared API client (`src/utils/api.ts`), Scam Checker, Ghost Detector, Docs Analyzer, History
- **Severity:** Critical | **Priority:** P0 | **Linked TCs:** `TC-15`, `TC-27`, `TC-32`, `TC-50`
- **Steps to Reproduce:**
  1. Intercept `/api/analyze-scam`, `/api/analyze-ghost`, or `/api/analyze-document` to return HTTP `200` with `Content-Type: text/html` and body `<html>bad</html>` (or JSON missing required arrays such as `{ "riskScore": "bad", "verdict": "UNKNOWN" }`).
  2. Click the analyze button.
  3. Separately, store a malformed scan entry missing `jobText` in `localStorage.trusthire_scan_history_v1` and open History.
- **Expected:** Friendly error message with Retry option; app remains responsive.
- **Actual:** Entire React app unmounts to a blank white screen (`#root` empty) with no Error Boundary fallback.
- **Environment:** Headless Chromium, `1366×900`, `2026-12-29`
- **Evidence:**
  - `TypeError: Cannot read properties of undefined (reading 'filter') at ScamResultCard.tsx:37:25`
  - `TypeError: Cannot read properties of undefined (reading 'length') at GhostDetector.tsx`
  - `TypeError: Cannot read properties of undefined (reading 'length')` on Docs Analyzer
  - `TypeError: Cannot read properties of undefined (reading 'slice') at History.tsx:221:36`
  - Root cause verified in `src/utils/api.ts:26-33`: `catch` ignores JSON parse failure whenever `response.ok` is `true` and returns `{}`.
- **Suggested Fix:** Throw on JSON parse failure regardless of HTTP status, validate/normalize every API payload before saving to state, guard `localStorage` entry shapes in `storage.ts`, and wrap `<App>` in a React Error Boundary.

### BUG-02 — Tablet viewport (`768px`) overflows horizontally by 57px and hides the Dark Mode toggle
- **Module:** Header / Responsive Navigation
- **Severity:** High | **Priority:** P1 | **Linked TC:** `TC-57`
- **Steps to Reproduce:**
  1. Open TrustHire and resize to `768×1024`.
  2. Inspect the header bar across all 6 tabs.
- **Expected:** No horizontal overflow; all nav tabs and Dark Mode button fit comfortably.
- **Actual:** `scrollWidth: 825 > innerWidth: 768` (`57px` overflow) on all 6 tabs; `"History"` is pressed against the right edge and the Dark Mode toggle is completely off-screen.
- **Evidence:** `.playwright-cli/qa-09-tablet-768.png`.
- **Suggested Fix:** Switch the desktop/mobile nav breakpoint in `Header.tsx` from `md:` (`768px`) to `lg:` (`1024px`) or tighten padding between `768px` and `1024px`.

### BUG-03 — Live `/api/analyze-scam` call hangs >35s with no client timeout or cancel control
- **Module:** Scam Checker / API Layer
- **Severity:** High | **Priority:** P1 | **Linked TCs:** `TC-06`, `TC-63`
- **Steps to Reproduce:**
  1. Load `"Try an example"` → Sample 0 (`TCS Offer Asking for Laptop Fee`).
  2. Click `"Check this job"` against the live backend.
- **Expected:** Timely response or clear client timeout with Retry and instant rule signals.
- **Actual:** Pending beyond `35,004 ms` with no timeout, elapsed indicator, cancel control, or rule preview shown while waiting.
- **Evidence:** `liveScamCheck: { timedOutAfterMs: 35004 }`.
- **Suggested Fix:** Add an `AbortController` timeout (15–20s), render rule-based findings immediately while AI runs, and expose Cancel + Retry on timeout.

### BUG-04 — Email domain mismatch rule misses lookalike impersonation domain
- **Module:** Scam Checker (Rule Engine)
- **Severity:** Medium | **Priority:** P2 | **Linked TC:** `TC-04`
- **Steps to Reproduce:** Load Example 2 (`Infosys`, `careers@infosys-careers-portal-in.xyz`) and submit.
- **Expected:** `email-domain-mismatch` triggers.
- **Actual:** 6 other rules fired, but `email-domain-mismatch` did not.
- **Suggested Fix:** Match official domains against normalized exact root domains rather than substring checks; flag hyphenated lookalike domains and high-risk TLDs (`.xyz`, `.top`, `.click`).

### BUG-05 — Pressing `Escape` does not close `"Try an example"` dropdown or Follow-up modal
- **Module:** Scam Checker & Application Tracker
- **Severity:** Low | **Priority:** P2 | **Linked TCs:** `TC-19`, `TC-44`
- **Steps to Reproduce:** Open `"Try an example"` menu (or Tracker Follow-up modal) and press `Escape`.
- **Expected:** Both overlays dismiss and return focus to trigger.
- **Actual:** Both stayed open (`closed: false`, `closedOnEsc: false`).
- **Suggested Fix:** Attach `keydown` listeners for `Escape` on both overlays and restore focus.

### BUG-06 — Rule-based scam detector triggers 0 flags on Hindi-only scam messages
- **Module:** Scam Checker (Rule Engine)
- **Severity:** Medium | **Priority:** P2 | **Linked TC:** `TC-11`
- **Steps to Reproduce:** Submit `"बधाई हो! आपका चयन तुरंत बिना इंटरव्यू के हुआ है। कृपया ₹2500 रजिस्ट्रेशन फीस आज ही जमा करें और अपना आधार कार्ड और ओटीपी व्हाट्सएप पर भेजें।"`.
- **Expected:** Flags upfront fee, instant selection, Aadhaar/OTP ask, and WhatsApp.
- **Actual:** `ruleFindings: []` (0 flags).
- **Suggested Fix:** Add Devanagari and Hinglish keyword patterns to `scamRules.ts`.

### BUG-07 — Pasting >8,000 characters silently truncates without explicit warning
- **Module:** Scam Checker (& Ghost Detector)
- **Severity:** Low | **Priority:** P3 | **Linked TC:** `TC-09`
- **Steps to Reproduce:** Paste an `11,520`-character job post into Scam Checker.
- **Expected:** Explicit notice that excess text was trimmed.
- **Actual:** Silently cut to `8,000` chars; only the counter showed `8,000 / 8,000`.
- **Suggested Fix:** Show an inline warning banner when pasted text exceeds `8,000` characters.

### BUG-08 — Optional email and job link fields lack format validation
- **Module:** Scam Checker
- **Severity:** Low | **Priority:** P3 | **Linked TC:** `TC-12`
- **Steps to Reproduce:** Enter `not-an-email` and `javascript:alert(1)` and submit.
- **Expected:** Gentle inline warning for invalid email/URL format.
- **Actual:** Both inputs use `type="text"` and pass invalid values directly to the API.
- **Suggested Fix:** Validate optional email format and require `http://` or `https://` URL scheme.

### BUG-09 — Toast notification overlaps footer helpline text
- **Module:** Global UI / Footer
- **Severity:** Low | **Priority:** P3 | **Linked TC:** `TC-64`
- **Steps to Reproduce:** Click `"Report this job"` on a result card and inspect bottom-right corner.
- **Expected:** Toast floats cleanly above footer.
- **Actual:** `"Added to your local Reported list."` overlaps `"Helpline 1930 · Safety guides"`.
- **Evidence:** `.playwright-cli/qa-02-scam-result-100.png`.
- **Suggested Fix:** Raise toast bottom offset (`bottom-16` / `bottom-20`) or move toast to top-right.

### BUG-10 — Future dates accepted in Ghost Detector & Tracker (mislabeled `"Today"` in Tracker)
- **Module:** Ghost Job Detector & Application Tracker
- **Severity:** Low | **Priority:** P3 | **Linked TCs:** `TC-23`, `TC-38`
- **Steps to Reproduce:** Enter `2030-05-01` in Ghost Detector or `2030-01-15` in Tracker.
- **Expected:** Date capped at today or flagged as invalid.
- **Actual:** Accepted without warning; Tracker displays `"Applied 15 Jan 2030 · Today"`.
- **Suggested Fix:** Set `max={today}` on both date inputs and validate on submit.

### BUG-11 — Tracker allows identical duplicate applications without warning
- **Module:** Application Tracker
- **Severity:** Low | **Priority:** P3 | **Linked TC:** `TC-40`
- **Steps to Reproduce:** Add `AlphaDay13 / QA Engineer / 2026-12-16` twice.
- **Expected:** Soft duplicate warning.
- **Actual:** Saved twice identically with no prompt.
- **Evidence:** `.playwright-cli/qa-05-tracker.png`.
- **Suggested Fix:** Warn on case-insensitive `(company, role, dateApplied)` matches.

### BUG-12 — Tracker Delete removes entries immediately with no confirmation or Undo
- **Module:** Application Tracker
- **Severity:** Medium | **Priority:** P2 | **Linked TC:** `TC-42`
- **Steps to Reproduce:** Click the trash icon on any application row.
- **Expected:** Confirmation dialog or Undo button inside toast.
- **Actual:** Record deleted immediately (`6 -> 5`) with no Undo option.
- **Suggested Fix:** Add an `"Undo"` button inside the removal toast (5–8s restore window).

### BUG-13 — Follow-up modal error state has no Retry button
- **Module:** Application Tracker
- **Severity:** Medium | **Priority:** P2 | **Linked TC:** `TC-45`
- **Steps to Reproduce:** Trigger `"Generate follow-up message"` while `/api/generate-followup` returns HTTP `500`.
- **Expected:** Error message with Retry button.
- **Actual:** Shows `"Follow-up failed"` with no Retry button.
- **Suggested Fix:** Add a Retry button calling `generateFollowUpEmail`.

### BUG-14 — Navigation and row action buttons slightly under 40–44px touch target guideline
- **Module:** Header & Application Tracker (Accessibility)
- **Severity:** Low | **Priority:** P3 | **Linked TC:** `TC-60`
- **Steps to Reproduce:** Inspect computed heights of header nav and Tracker row buttons.
- **Expected:** `>= 40px` (`44px` ideal on touch devices).
- **Actual:** Desktop nav `36px`, mobile nav `38px`, brand button `38px`, Tracker row buttons `38px`.
- **Suggested Fix:** Raise `min-h` to `40px–44px` on mobile nav and Tracker icon buttons.

---

## 5. Improvement Suggestions (Ranked by Impact)

1. **Harden API & storage parsing + add Error Boundary (High):** Eliminates all blank-screen crashes (`BUG-01`).
2. **Show instant rule findings while AI runs + add 15–20s timeout (High):** Protects users immediately even during slow or unavailable AI responses (`BUG-03`).
3. **Fix `768px` tablet header breakpoint (`md:` → `lg:`) (High):** Restores full tablet layout and Dark Mode visibility (`BUG-02`).
4. **Expand scam rule engine for impersonation domains & Hindi/Hinglish (Medium):** Improves real-world detection accuracy for Indian job seekers (`BUG-04`, `BUG-06`).
5. **Add Undo toast on Tracker delete & Retry in Follow-up modal (Medium):** Prevents accidental data loss and unifies error recovery (`BUG-12`, `BUG-13`).
6. **Add `Escape` key handling & focus return on dropdown/modal (Medium):** Completes keyboard accessibility (`BUG-05`).
7. **Prevent future dates, warn on duplicates, validate email/URL inputs (Low):** Eliminates minor data-entry defects (`BUG-08`, `BUG-10`, `BUG-11`).
8. **Show paste-truncation warning, raise touch targets to `44px`, and lift toast above footer (Low):** Visual and usability polish (`BUG-07`, `BUG-09`, `BUG-14`).
9. **Add JSON/CSV export & import for Tracker/History (Low):** Protects `localStorage`-only user records when clearing browser data.

---

## 6. Evidence & Screenshot Index

Screenshots captured during manual testing (saved under `.playwright-cli/`):

| File | Description | Size |
| --- | --- | ---: |
| `.playwright-cli/qa-01-home-desktop.png` | Scam Checker home page (`1366×900`, light mode) | 70 KB |
| `.playwright-cli/qa-02-scam-result-100.png` | Risk score `100` result, escaped XSS text, disclaimer, and footer toast overlap (`BUG-09`) | 141 KB |
| `.playwright-cli/qa-03-scam-result-0.png` | Risk score `0` (`Likely Safe`) boundary result | 76 KB |
| `.playwright-cli/qa-04-ghost-result.png` | Ghost Detector `High` likelihood result with 6 rule signs | 90 KB |
| `.playwright-cli/qa-05-tracker.png` | Tracker showing summary cards, `"Follow up now"` banner, duplicates (`BUG-11`), and deletion toast | 95 KB |
| `.playwright-cli/qa-06-docs.png` | Docs Analyzer with uploaded `sample-offer.pdf` preview card | 66 KB |
| `.playwright-cli/qa-07-dark-home.png` | Scam Checker home page in dark mode (`1366×900`) | 69 KB |
| `.playwright-cli/qa-08-mobile-375.png` | Mobile layout (`375×812`) with all 6 unclipped nav tabs | 38 KB |
| `.playwright-cli/qa-09-tablet-768.png` | Tablet layout (`768×1024`) showing horizontal overflow and hidden Dark Mode button (`BUG-02`) | 70 KB |

---

## 7. Sign-Off Summary

- **Recommendation:** **NO-GO** for public release until `BUG-01`, `BUG-02`, and `BUG-03` are fixed and re-verified.
- **Conditional Go Criteria:** Once the three blockers pass regression testing, TrustHire is ready for a controlled beta release while medium/low defects (`BUG-04` through `BUG-14`) are addressed in a follow-up patch.
