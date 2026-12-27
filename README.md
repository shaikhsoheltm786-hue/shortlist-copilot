# Shortlist Copilot - working demo

A small, browser-based working demo made for **Talent Corner's Tech/AI Idea Challenge** (one idea, max 3 slides, reply by 28 Dec 2026).

**Live demo:** https://shaikhsoheltm786-hue.github.io/shortlist-copilot/

It tries to show one thing: how a recruiter's **first pass from a requirement to a first shortlist** could take up to **50% less manual time**, with the recruiter still making every decision.

> **Working demo today: rule-based plain JavaScript, works offline, sample data only** - no Saarthi 360 login or API. **Pilot: an approved LLM environment.** The 50% is a pilot target to measure, not a measured result or a promise.

---

## How to run it

No install, no server and no build step needed.

1. Open this folder: `Shortlist_Copilot_Prototype`
2. Double-click **`index.html`** (it opens in your normal browser - Chrome or Edge recommended).
3. That's it. Everything runs from `index.html`, `styles.css`, `data.js`, `logic.js`, `app.js` and `favicon.svg`. It also works when the folder is hosted as a static site (for example on GitHub Pages).

To see the sample data behind it: open **`tests.html`** in the same folder - it runs 203 automatic checks on the logic and shows `TOTAL 203 | PASS 203 | FAIL 0` at the top when all is well.

---

## How the JD parser works (rule-based demo today)

Everything below is plain string/regex logic in `logic.js` (`buildScorecard`). No LLM, no network call and no synonyms are invented.

- **Title:** read from lines like `Role:`, `Position:`, `Job Title:`, `Designation:` or from a sentence such as "We are hiring an HR Recruiter for our Mumbai office". Falls back to the first line if none is found.
- **Location:** first from an explicit `Location:` / `City:` line, otherwise from a built-in dictionary of Indian cities and their common spellings (for example Mumbai, Navi Mumbai, Pune, Nashik, Nagpur, Bengaluru/Bangalore, Gurugram/Gurgaon, Delhi/NCR, Hyderabad, Chennai, Kolkata, Ahmedabad, Indore, Jaipur, Kochi/Cochin). If no known city is mentioned, the field stays blank for the recruiter to fill in step 2.
- **Experience:** ranges (`1-4 years`, `0 to 2 years`, `1 and 3 years`), minimums (`minimum 2 years`, `2+ years`, `2 years of experience`) and `fresher` (`0-1`). If nothing is stated, it defaults to `0-5`, which the recruiter edits before approving.
- **Budget:** `Budget:`, `Salary:`, `CTC:`, `up to Rs 5 LPA`, `₹5 LPA`, `5 lakhs`, and similar. Read as LPA.
- **Notice period:** `notice period 30 days`, `30 days or less`, `notice: immediate`, `immediate joiner` (0 days), or months (`two months` -> 60 days).
- **Skills, explicit lists first:** `Must-have:` and `Good-to-have:` accept a single line or a block of bulleted / numbered / plain lines until the next heading. Known skills are mapped to clean names (for example `excel` -> `MS Excel`, `CRM tools like Zoho` -> `CRM` + `Zoho`); unknown items are kept as written, title-cased.
- **Skills, when no `Must-have:` list is present:** only skills actually mentioned in the JD are added to must-have. The title is ignored (so the words "Sales Executive" do not become a skill), "reporting to ..." is ignored (it is a reporting line, not a reporting skill), and no synonym is added unless that word appears in the JD. Good-to-have stays empty.
- **Nothing is final in step 1.** The scorecard is a draft: the recruiter edits it and must click **Approve scorecard & screen resumes** before any resume is screened.

**Use example format:** the button on step 1 inserts a known-good JD in the explicit format and switches the role to "Paste my own JD...", so the format hint always has a working example.

---

## What to try (5 minutes)

The demo is a 5-step flow. Each step is one tab at the top. Your work is saved in this browser as you go, so a refresh keeps your place.

| Step | What happens | What you can try |
|---|---|---|
| 1. Requirement | Pick a sample role or paste a JD. It reads simple lines like `Must-have:`, `Good-to-have:`, `Experience: 0-3 years`, `Budget: up to Rs 4.2 LPA`, `Notice period: 30 days` **and natural-language JDs** written as sentences or bullets (see "How the JD parser works" below). | Click **Build my scorecard**. Or choose **Paste my own JD...** and try your own, or click **Use example format** to load a known-good JD. Everything is only a draft until you approve it in step 2. |
| 2. Scorecard | Shows the draft scorecard. | Edit any field (e.g. move a skill between must-have and good-to-have), then click **Approve scorecard & screen resumes**. The screen only runs after you approve. |
| 3. Resume screen | 6 sample resumes are checked against the approved scorecard. For every must-have skill it shows the **exact resume line** as proof, marks missing skills clearly, and lists things **to confirm** (notice period, location, experience, budget). The draft fit labels are `Strong fit - call`, `Worth a call` and `Gap - probe on call` - a gap is a prompt to probe on the call, never an auto-reject. | Mark candidates **Shortlist / Hold / Reject** (click again to unmark). Change the **Sample resume set** to see another 6 sample resumes. Click **+ Add a resume** to paste a short sample/anonymised resume of your own (plain paragraph, bulleted or messy text) and screen it the same way (saved only in this browser; use **Remove** to delete it). Open **Open call sheet**. A custom JD reuses whichever sample resume set is selected. **Demo has 6 sample resumes per role; calculator default 30 is editable.** |
| 4. Call sheet | A draft **Quality Call Pitch** sheet: proof to check, gaps to probe, 5 editable screening questions (including salary and joining), and call notes. | Edit the questions, type call notes, switch candidates in the dropdown, click **Copy call sheet** or **Download .txt**. **Reset draft questions** brings back the auto-generated questions. |
| 5. Decisions & 50% | Pilot decision log, a 10-stage hiring map showing where the helper touches and what it does not touch, the first-pass effort calculator, and the 4-week pilot plan. | Change any number in the calculator - total time, % saved and the "meets / below the 50% target" verdict update live. The calculator starts at 30 resumes per role as an editable default, even though the demo has 6 sample resumes per role. Click **Download full report (.md)** or **Download decisions (.csv)** for the current role. **Reset example numbers** restores the calculator defaults; **Reset whole demo** clears saved decisions, added resumes, notes and calculator changes too. |

The 3 sample roles are:
- **HR Recruiter (franchise team) - Mumbai**
- **Campus Trainee - Operations (SME client) - Nashik**
- **Back Office Executive - Pune**

Each role comes with its own set of 6 made-up sample resumes (names "Sample Candidate A-F"). None of the people or roles are real. Resumes you add are stored only in your own browser.

**Demo has 6 sample resumes per role; calculator default 30 is editable.**

---

## Where the ~50% comes from

The target covers **only the manual first pass** - from requirement to first shortlist:

- reading the JD and making a scorecard
- reading every resume and deciding who is worth a call
- thinking of the right screening questions for the call

It does **not** claim any saving on sourcing, interview panels, BGV, offer, onboarding, analytics or the final shortlist call. Those stay with people, and the official decision stays in Saarthi 360.

### The maths in the demo (example numbers only)

Defaults in step 5 are **guesses to show the calculation**, not measured timings:

| First-pass work (one role, 30 sample resumes) | Now: manual | With helper (goal) |
|---|---|---|
| Read JD + make scorecard | 25 min | 12 min |
| Screen each resume | 4 min x 30 = 120 min | 2 min x 30 = 60 min |
| Draft Quality Call Pitch questions | 20 min | 8 min |
| **Total** | **165 min (2 h 45 min)** | **80 min (1 h 20 min)** |

Time saved = 165 - 80 = **85 min**, which is **51.5% less manual time** with those example numbers.

Change the numbers to whatever you think is realistic. If the saving falls below 50%, the demo says so ("below the 50% target") instead of hiding it. That is the point: the 50% is a **target to test**, and the calculator lets the team test that target in front of you.

### How the pilot would measure it (step 5)

- **Week 1 - Map + measure:** shadow the current first pass on 5 real requirements. Record where time actually goes (read JD, screen resumes, prep questions). Agree the scorecard format.
- **Week 2 - Build:** No Saarthi 360 API needed in Week 2 - pasted JD or approved export; LLM runs in an approved environment.
- **Week 3 - Test side by side:** run one role family with one recruiter team and 2-3 franchise partners. Compare the fit table with the recruiter's calls.
- **Week 4 - Decide:** check first-pass time, agreement with recruiter decisions, and recruiter feedback. Integrate or stop.

Before the pilot, the team would also need to agree: what counts as "first pass time", how many resumes per role, who records the timings, and that no decision is auto-rejected or auto-messaged.

---

## What is real and what is demo

### Real, working code
- Reading a JD (simple labelled format or natural-language sentences/bullets) and turning it into a scorecard draft (title, location, experience range, budget, notice period, must-have and good-to-have skills). **Use example format** inserts a known-good JD.
- Matching each resume against the scorecard and returning the **exact sentence** from the resume that supports each matched skill.
- Flagging gaps: missing must-have skills, notice period over the limit, expected pay over budget, experience outside range, location different from the role. Draft fit labels are `Strong fit - call`, `Worth a call` and `Gap - probe on call`; the last one means probe the gap on the call, not reject.
- Generating 5 draft screening questions (proof question, gap questions, flag questions, salary, joining/location).
- Recruiter decisions with counts and a pilot log, call-sheet copy text, live effort calculator, reset controls.
- Adding your own resume sample (name/code, experience, location, notice period, expected pay, resume text) with validation, then screening it through the same evidence flow. Plain-paragraph, bulleted and messy one-line resumes all work: proof quotes stay exact resume lines, missing skills are shown as "not found in resume - confirm in the call", and resume text (including HTML-like text) is escaped when displayed. Added resumes are labelled "added by you" and can be removed.
- Autosaving the session in this browser's local storage and restoring it on refresh.
- Downloading the current call sheet as `.txt`, a full screening report as `.md`, and the decisions log as `.csv` (Excel-safe: quotes escaped and formula-leading cells neutralised). All downloads are generated in the browser from the current state.

### Demo only (not production)
- **Working demo today: rule-based plain JavaScript** (`logic.js`) - keyword/phrase matching and regex parsing, **not an LLM**. It is intentionally simple and fully inspectable so the flow can be tried offline. **Pilot: an approved LLM environment** would replace this layer with an approved LLM (same flow, same approval gate and evidence table, and only with company approval for data handling). The demo makes no LLM call and needs no API key.
- **Sample data only.** 3 sample roles, 6 sample resumes per role (**calculator default 30 resumes per role is editable**). Resumes you add are your own text and are your responsibility - use sample or anonymised data only. No real candidates, clients, recruiters or company data are included.
- **No Saarthi 360 connection.** No login, no API, no export import, no writes back. Phase 1 would start from an approved Saarthi 360 export or pasted JD; Phase 2 could sit inside Saarthi 360.
- **Saved in this browser only.** Session state (scorecard, decisions, questions, call notes, added resumes, calculator numbers) is kept in `localStorage` on this device. Nothing is uploaded or sent to a server. It does not sync across browsers or devices. **Reset whole demo** restores the app to its default state and rewrites the saved session with those defaults. Opening a preset demo URL (e.g. `?role=hr-recruiter&approved=1&seeded=1&stage=5`, used for screenshots) loads that preset and overwrites the saved session.
- **Not built:** auto-reject, auto-messaging candidates, sourcing, interview scheduling, BGV, offer letters, analytics dashboards.

### Deliberate guardrails
- The screen only runs **after** the recruiter approves the scorecard. Editing and re-approving resets decisions, questions and notes so old calls are never shown against a changed scorecard; the app compares the new scorecard with the last approved one, so clearly re-approving an unchanged scorecard keeps them. Scorecard draft edits also autosave before approval.
- No auto-reject: every candidate card has shortlist / hold / reject buttons; the tool only shows a draft fit label.
- Gaps are shown as "not found in resume - confirm in the call", not as proof the candidate lacks the skill. The weakest draft fit label is **`Gap - probe on call`** (never "likely no" or an auto-reject).
- The call sheet is marked "draft only - recruiter runs the call".
- Switching the **sample role** asks for confirmation before clearing that role's scorecard, decisions, questions and notes; added resumes are kept. Changing only the **sample resume set** does not clear call-sheet questions or notes.
- "Copy call sheet" copies to the clipboard; if the browser blocks clipboard access, it asks you to copy the text boxes manually or use **Download .txt** for the complete sheet.
- Added resumes are limited to 80-character names and kept local to the browser; removing one also removes its decision, questions, notes and call sheet selection. The added-resume form warns against pasting confidential candidate data.
- Downloads come straight from the browser and are labelled as demo/planning outputs where they include the 50% example.

---

## Files

| File | What it is |
|---|---|
| `index.html` | The demo page. Open this. |
| `favicon.svg` | Small "SC" icon for the browser tab. |
| `styles.css` | Hand-made paper/notebook look: cream background, ink borders, sticky notes. |
| `data.js` | Sample JDs, sample resume summaries, skill keyword patterns and display names, Indian city dictionary, the example JD used by **Use example format**, hiring-stage map, 4-week pilot plan. |
| `logic.js` | Pure logic: natural-language and labelled scorecard extraction, evidence matching, flags, fit labels, question generation, time-saved calculator, decision counts, custom-resume validation and HTML escaping, report/CSV builders. No DOM code. |
| `app.js` | UI state, rendering for the 5 steps (including the 6-sample vs 30-calculator note and example-JD button), event handlers, local-storage autosave/restore, URL-param presets, file downloads. |
| `tests.html` | 203 logic checks, run in the browser (includes natural-language JD parsing for HR Recruiter, Sales Executive, Back Office, Campus Trainee and a field role, plus three added-resume styles and HTML escaping). |
| `tests/browser_interaction_test.ps1` | Optional: 110 end-to-end checks in headless Chrome/Edge via DevTools (clicks, edits, scorecard draft autosave, re-approve reset, gates, add/remove resume in plain/bulleted/messy/HTML-like styles, example-JD button, natural-language Sales JD through the UI, call-sheet reset, reload persistence, downloads, reset, 390px overflow check, console-error check). Needs Windows PowerShell 5.1. Add `-Url <live url>` to run it against the live demo. |
| `README.md` | This file. |

### Running the optional browser test

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File ".\tests\browser_interaction_test.ps1"
```

It starts headless Chrome (or Edge) on a temporary profile, loads `index.html` (or `-Url <live url>`), clicks through the full flow, prints `PASS`/`FAIL` lines and `RESULT passed=110 failed=0` at the end, checks 390px mobile overflow on all five steps and checks for uncaught exceptions and console errors, then closes the browser and removes the temporary profile.

Latest local run on 27 Dec 2026: `tests.html` -> `TOTAL 203 | PASS 203 | FAIL 0`; `browser_interaction_test.ps1` -> `RESULT passed=110 failed=0`; 0 page exceptions, 0 console errors; 390px mobile: no horizontal overflow on any step.

---

## If Saarthi 360 / Talent Corner wants to take it forward

Suggested next step (also on the last slide of the presentation): a 4-week pilot with one role family and one recruiter team, starting with a workflow walkthrough, anonymised resume examples, and access to an approved LLM environment. Success means: lower median first-pass time (measured in Week 1 and compared in Week 4), the fit table agreeing with recruiter calls often enough to be useful, and recruiters saying the call sheet saved them thinking time. If it doesn't clear those bars, stop.

Built by Sohel Shaikh, 27 December 2026.
