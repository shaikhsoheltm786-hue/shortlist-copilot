# Shortlist Copilot - working demo

A small, browser-based working demo made for **Talent Corner's Founder's Office Tech/AI idea challenge** (one idea, max 3 slides, reply by 28 Dec 2026).

**Live demo:** https://shaikhsoheltm786-hue.github.io/shortlist-copilot/

It tries to show one thing: how a recruiter's **first pass from a requirement to a first shortlist** could take up to **50% less manual time**, with the recruiter still making every decision.

> This is a rule-based demo with sample data. It is not connected to Saarthi 360, has no login/API, and does not use any real candidate, client or company data. The 50% is a pilot target to measure, not a measured result or a promise.

---

## How to run it

No install, no server and no build step needed.

1. Open this folder: `Shortlist_Copilot_Prototype`
2. Double-click **`index.html`** (it opens in your normal browser - Chrome or Edge recommended).
3. That's it. Everything runs from `index.html`, `styles.css`, `data.js`, `logic.js`, `app.js` and `favicon.svg`. It also works when the folder is hosted as a static site (for example on GitHub Pages).

To see the sample data behind it: open **`tests.html`** in the same folder - it runs 134 automatic checks on the logic and shows `TOTAL 134 | PASS 134 | FAIL 0` at the top when all is well.

---

## What to try (5 minutes)

The demo is a 5-step flow. Each step is one tab at the top. Your work is saved in this browser as you go, so a refresh keeps your place.

| Step | What happens | What you can try |
|---|---|---|
| 1. Requirement | Pick a sample role or paste a JD. It reads simple lines like `Must-have:`, `Good-to-have:`, `Experience: 0-3 years`, `Budget: up to Rs 4.2 LPA`, `Notice period: 30 days`. | Click **Build my scorecard**. Or choose **Paste my own JD...** and try your own. |
| 2. Scorecard | Shows the draft scorecard. | Edit any field (e.g. move a skill between must-have and good-to-have), then click **Approve scorecard & screen resumes**. The screen only runs after you approve. |
| 3. Resume screen | 6 sample resumes are checked against the approved scorecard. For every must-have skill it shows the **exact resume line** as proof, marks missing skills clearly, and lists things **to confirm** (notice period, location, experience, budget). | Mark candidates **Shortlist / Hold / Reject** (click again to unmark). Change the **Sample resume set** to see another 6 sample resumes. Click **+ Add a resume** to paste a short sample/anonymised resume of your own and screen it the same way (saved only in this browser; use **Remove** to delete it). Open **Open call sheet**. A custom JD reuses whichever sample resume set is selected. |
| 4. Call sheet | A draft **Quality Call Pitch** sheet: proof to check, gaps to probe, 5 editable screening questions (including salary and joining), and call notes. | Edit the questions, type call notes, switch candidates in the dropdown, click **Copy call sheet** or **Download .txt**. **Reset draft questions** brings back the auto-generated questions. |
| 5. Decisions & 50% | Pilot decision log, a 10-stage hiring map showing where the helper touches and what it does not touch, the first-pass effort calculator, and the 4-week pilot plan. | Change any number in the calculator - total time and % saved update live. Click **Download full report (.md)** or **Download decisions (.csv)** for the current role. **Reset example numbers** restores the calculator defaults; **Reset whole demo** clears saved decisions, added resumes, notes and calculator changes too. |

The 3 sample roles are:
- **HR Recruiter (franchise team) - Mumbai**
- **Campus Trainee - Operations (SME client) - Nashik**
- **Back Office Executive - Pune**

Each role comes with its own set of 6 made-up sample resumes (names "Sample Candidate A-F"). None of the people or roles are real. Resumes you add are stored only in your own browser.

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
- **Week 2 - Build:** a small working version on an approved Saarthi 360 export (or pasted JD). No API needed.
- **Week 3 - Test side by side:** run one role family with one recruiter team and 2-3 franchise partners. Compare the fit table with the recruiter's calls.
- **Week 4 - Decide:** check first-pass time, agreement with recruiter decisions, and recruiter feedback. Integrate or stop.

Before the pilot, the team would also need to agree: what counts as "first pass time", how many resumes per role, who records the timings, and that no decision is auto-rejected or auto-messaged.

---

## What is real and what is demo

### Real, working code
- Reading a JD and turning it into a scorecard draft (title, location, experience range, budget, notice period, must-have and good-to-have skills).
- Matching each resume against the scorecard and returning the **exact sentence** from the resume that supports each matched skill.
- Flagging gaps: missing must-have skills, notice period over the limit, expected pay over budget, experience outside range, location different from the role.
- Generating 5 draft screening questions (proof question, gap questions, flag questions, salary, joining/location).
- Recruiter decisions with counts and a pilot log, call-sheet copy text, live effort calculator, reset controls.
- Adding your own resume sample (name/code, experience, location, notice period, expected pay, resume text) with validation, then screening it through the same evidence flow. Added resumes are labelled "added by you" and can be removed.
- Autosaving the session in this browser's local storage and restoring it on refresh.
- Downloading the current call sheet as `.txt`, a full screening report as `.md`, and the decisions log as `.csv` (Excel-safe: quotes escaped and formula-leading cells neutralised). All downloads are generated in the browser from the current state.

### Demo only (not production)
- **The "AI" here is rule-based keyword matching in plain JavaScript** (`logic.js`), not an LLM. It is intentionally simple and fully inspectable so the flow can be tried offline. A real Phase 1 would replace this layer with a company-approved LLM environment/API, with the same flow, approval gate and evidence table.
- **Sample data only.** 3 sample roles, 6 sample resumes per role. Resumes you add are your own text and are your responsibility - use sample or anonymised data only. No real candidates, clients, recruiters or company data are included.
- **No Saarthi 360 connection.** No login, no API, no export import, no writes back. Phase 1 would start from an approved Saarthi 360 export or pasted JD; Phase 2 could sit inside Saarthi 360.
- **Saved in this browser only.** Session state (scorecard, decisions, questions, call notes, added resumes, calculator numbers) is kept in `localStorage` on this device. Nothing is uploaded or sent to a server. It does not sync across browsers or devices. **Reset whole demo** restores the app to its default state and rewrites the saved session with those defaults. Opening a preset demo URL (e.g. `?role=hr-recruiter&approved=1&seeded=1&stage=5`, used for screenshots) loads that preset and overwrites the saved session.
- **Not built:** auto-reject, auto-messaging candidates, sourcing, interview scheduling, BGV, offer letters, analytics dashboards.

### Deliberate guardrails
- The screen only runs **after** the recruiter approves the scorecard. Editing and re-approving resets decisions, questions and notes so old calls are never shown against a changed scorecard; the app compares the new scorecard with the last approved one, so clearly re-approving an unchanged scorecard keeps them. Scorecard draft edits also autosave before approval.
- No auto-reject: every candidate card has shortlist / hold / reject buttons; the tool only shows a draft fit label.
- Gaps are shown as "not found in resume - confirm in the call", not as proof the candidate lacks the skill.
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
| `data.js` | Sample JDs, sample resume summaries, skill keyword patterns, hiring-stage map, 4-week pilot plan. |
| `logic.js` | Pure logic: scorecard extraction, evidence matching, flags, fit labels, question generation, time-saved calculator, decision counts, custom-resume validation, report/CSV builders. No DOM code. |
| `app.js` | UI state, rendering for the 5 steps, event handlers, local-storage autosave/restore, URL-param presets, file downloads. |
| `tests.html` | 134 logic checks, run in the browser. |
| `tests/browser_interaction_test.ps1` | Optional: 77 end-to-end checks in headless Chrome/Edge via DevTools (clicks, edits, scorecard draft autosave, re-approve reset, gates, add/remove resume, call-sheet reset, reload persistence, downloads, reset). Needs Windows PowerShell 5.1. |
| `README.md` | This file. |

### Running the optional browser test

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File ".\tests\browser_interaction_test.ps1"
```

It starts headless Chrome (or Edge) on a temporary profile, loads `index.html`, clicks through the full flow, prints `PASS`/`FAIL` lines and `RESULT passed=77 failed=0` at the end, then closes the browser and removes the temporary profile.

Latest local run on 26 Dec 2026: `tests.html` -> `TOTAL 134 | PASS 134 | FAIL 0`; `browser_interaction_test.ps1` -> `RESULT passed=77 failed=0`.

---

## If Saarthi 360 / Talent Corner wants to take it forward

Suggested next step (also on the last slide of the presentation): a 4-week pilot with one role family and one recruiter team, starting with a workflow walkthrough, anonymised resume examples, and access to an approved LLM environment. Success means: lower median first-pass time (measured in Week 1 and compared in Week 4), the fit table agreeing with recruiter calls often enough to be useful, and recruiters saying the call sheet saved them thinking time. If it doesn't clear those bars, stop.

Built by Sohel Shaikh, 26 December 2026.
