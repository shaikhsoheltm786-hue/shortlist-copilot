param(
  [string]$Chrome = "",
  [string]$Url = "",
  [int]$Port = 9333
)

# Shortlist Copilot prototype - optional end-to-end interaction test.
# Drives headless Chrome/Edge through the DevTools protocol (no extra modules needed).
# Usage: powershell -NoProfile -ExecutionPolicy Bypass -File .\tests\browser_interaction_test.ps1

$ErrorActionPreference = "Stop"

if (-not $Chrome) {
  $candidates = @(
    "C:\Program Files\Google\Chrome\Application\chrome.exe",
    "C:\Program Files (x86)\Google\Chrome\Application\chrome.exe",
    "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
    "C:\Program Files\Microsoft\Edge\Application\msedge.exe"
  )
  foreach ($c in $candidates) { if (Test-Path $c) { $Chrome = $c; break } }
}
if (-not $Chrome) { throw "Could not find Chrome or Edge. Pass -Chrome <path>." }

if (-not $Url) {
  $index = Join-Path (Split-Path -Parent $PSScriptRoot) "index.html"
  $Url = ([Uri]$index).AbsoluteUri
}

$profile = Join-Path $env:TEMP ("sc_cdp_profile_" + $PID)
if (Test-Path $profile) { Remove-Item -Recurse -Force $profile -ErrorAction SilentlyContinue }

$browserProc = Start-Process -FilePath $Chrome -ArgumentList @(
  "--headless=new", "--disable-gpu", "--no-first-run", "--remote-debugging-port=$Port",
  "--user-data-dir=$profile", "--window-size=1360,1000", "about:blank"
) -PassThru -WindowStyle Hidden

$ws = $null
$passed = 0
$failed = 0
$script:msgId = 0
$script:pageErrors = New-Object System.Collections.ArrayList
$script:consoleErrors = New-Object System.Collections.ArrayList

function Get-WsUrl {
  for ($i = 0; $i -lt 60; $i++) {
    try {
      $list = Invoke-RestMethod -Uri "http://127.0.0.1:$Port/json/list" -TimeoutSec 2
      $page = $list | Where-Object { $_.type -eq "page" } | Select-Object -First 1
      if ($page -and $page.webSocketDebuggerUrl) { return $page.webSocketDebuggerUrl }
    } catch { }
    Start-Sleep -Milliseconds 250
  }
  throw "Browser DevTools endpoint not ready on port $Port"
}

try {
  $wsUrl = Get-WsUrl
  $ws = New-Object System.Net.WebSockets.ClientWebSocket
  $ct = [System.Threading.CancellationToken]::None
  $ws.ConnectAsync([Uri]$wsUrl, $ct).Wait()

  function Invoke-Cdp([string]$method, $params) {
    $script:msgId++
    $payload = @{ id = $script:msgId; method = $method; params = $params } | ConvertTo-Json -Depth 20 -Compress
    $bytes = [System.Text.Encoding]::UTF8.GetBytes($payload)
    $ws.SendAsync((New-Object System.ArraySegment[byte] -ArgumentList @(,$bytes)), [System.Net.WebSockets.WebSocketMessageType]::Text, $true, $ct).Wait()
    while ($true) {
      $sb = New-Object System.Text.StringBuilder
      do {
        $buf = New-Object byte[] 65536
        $res = $ws.ReceiveAsync((New-Object System.ArraySegment[byte] -ArgumentList @(,$buf)), $ct)
        $res.Wait()
        [void]$sb.Append([System.Text.Encoding]::UTF8.GetString($buf, 0, $res.Result.Count))
      } while (-not $res.Result.EndOfMessage)
      $txt = $sb.ToString()
      try { $obj = $txt | ConvertFrom-Json } catch { continue }
      if ($obj.PSObject.Properties.Name -contains "method") {
        if ($obj.method -eq "Runtime.exceptionThrown") {
          [void]$script:pageErrors.Add(($obj.params | ConvertTo-Json -Depth 8 -Compress))
        } elseif ($obj.method -eq "Runtime.consoleAPICalled" -and $obj.params.type -eq "error") {
          [void]$script:consoleErrors.Add(($obj.params.args | ConvertTo-Json -Depth 8 -Compress))
        } elseif ($obj.method -eq "Log.entryAdded" -and $obj.params.entry.level -eq "error") {
          [void]$script:consoleErrors.Add(($obj.params.entry | ConvertTo-Json -Depth 8 -Compress))
        }
        continue
      }
      if ($obj.PSObject.Properties.Name -contains "id" -and $obj.id -eq $script:msgId) { return $obj }
    }
  }

  [void](Invoke-Cdp "Page.enable" @{})
  [void](Invoke-Cdp "Runtime.enable" @{})
  [void](Invoke-Cdp "Log.enable" @{})
  [void](Invoke-Cdp "Page.navigate" @{ url = $Url })
  Start-Sleep -Milliseconds 1500

  function Eval([string]$expr) {
    $r = Invoke-Cdp "Runtime.evaluate" @{ expression = $expr; returnByValue = $true; awaitPromise = $true }
    if ($r.result.exceptionDetails) {
      return @{ error = ($r.result.exceptionDetails | ConvertTo-Json -Depth 6 -Compress) }
    }
    return $r.result.result.value
  }

  function Check([string]$name, $cond) {
    if ($cond) { $script:passed++; Write-Output "PASS $name" }
    else { $script:failed++; Write-Output "FAIL $name" }
  }

  Eval "window.confirm = function(){ return true; }; true" | Out-Null

  # 1. initial screen
  Check "step 1 heading renders" ((Eval "document.querySelector('#app h2') && document.querySelector('#app h2').textContent") -eq "Start with the requirement")
  Check "five tabs render" ((Eval "document.querySelectorAll('#tabs .tab').length") -eq 5)
  Check "sample role dropdown has 3 samples + custom" ((Eval "document.querySelectorAll('#roleSelect option').length") -eq 4)
  Check "app header names Tech/AI Idea Challenge" ((Eval "document.querySelector('.brand .sub').textContent") -match 'Tech/AI Idea Challenge')
  Check "Use example format button is present" ((Eval "!!document.querySelector('[data-action=use-example-jd]')") -eq $true)
  Check "JD format hint is present" (((Eval "document.querySelector('#app .hint').textContent") -match 'Must-have:') -and ((Eval "document.querySelector('#app .hint').textContent") -match 'Natural-language JDs also work'))

  # 2. build scorecard via click
  Eval "document.querySelector('[data-action=build-scorecard]').click(); true" | Out-Null
  Check "clicking Build goes to scorecard step" ((Eval "state.step") -eq 2)
  Check "scorecard draft parsed skills" ((Eval "state.scorecard.must.join('|')") -eq "Sourcing|Screening|Communication|MS Excel")
  Check "scorecard fields rendered" ((Eval "document.querySelector('#scTitle').value") -eq "HR Recruiter (franchise team)")
  Eval "var m = document.querySelector('#scMust'); m.value = 'Sourcing, Screening, MS Excel'; m.dispatchEvent(new Event('input', {bubbles:true})); true" | Out-Null
  Check "scorecard draft edits update state immediately" ((Eval "state.scorecard.must.join('|')") -eq "Sourcing|Screening|MS Excel")
  Start-Sleep -Milliseconds 300
  Check "scorecard draft edit autosaved before approval" ((Eval "JSON.parse(localStorage.getItem('shortlistCopilot.v2')).scorecard.must.join('|')") -eq "Sourcing|Screening|MS Excel")

  # 3. editing and approving
  Eval "document.querySelector('#scMust').value = 'Sourcing, Screening, MS Excel'; document.querySelector('#scGood').value = 'Communication, Naukri'; document.querySelector('[data-action=approve-scorecard]').click(); true" | Out-Null
  Check "approve moves to step 3" ((Eval "state.step") -eq 3)
  Check "scorecard saved as approved with edits" ((Eval "state.approved && state.scorecard.must.join('|')") -eq "Sourcing|Screening|MS Excel")
  Check "screen shows 6 candidates" ((Eval "document.querySelectorAll('.cand').length") -eq 6)
  Check "gap fit label says probe on call, not likely no" ((Eval "document.querySelector('#cand-hr4 .fit').textContent") -eq "Gap - probe on call")
  Check "step 3 shows the 6-sample vs 30-calculator note" ((Eval "document.querySelector('#sampleCountNote').textContent") -eq "Demo has 6 sample resumes per role; calculator default 30 is editable.")

  # 4. decision toggling
  Eval "document.querySelector('[data-cand=hr1][data-decision=shortlist]').click(); true" | Out-Null
  Check "shortlist click registered" ((Eval "state.decisions.hr1") -eq "shortlist")
  Check "shortlist count shows 1" ((Eval "document.querySelector('.count.c-short b').textContent") -eq "1")
  Eval "document.querySelector('[data-cand=hr1][data-decision=shortlist]').click(); true" | Out-Null
  Check "second click un-marks decision" ((Eval "typeof state.decisions.hr1") -eq "undefined")
  Eval "document.querySelector('[data-cand=hr1][data-decision=shortlist]').click(); document.querySelector('[data-cand=hr2][data-decision=hold]').click(); document.querySelector('[data-cand=hr4][data-decision=reject]').click(); true" | Out-Null
  Check "counts after 3 marks" ((Eval "JSON.stringify(countDecisions(CANDIDATES['hr-recruiter'], state.decisions))") -eq '{"shortlist":1,"hold":1,"reject":1,"undecided":3}')

  # 5. change resume set
  Eval "var s = document.querySelector('#resumeSetSelect'); s.value = 'back-office'; s.dispatchEvent(new Event('change', {bubbles:true})); true" | Out-Null
  Check "resume set switch changes displayed candidates" (((Eval "document.querySelectorAll('.cand').length") -eq 6) -and ((Eval "document.querySelector('.cand .fit').textContent") -match 'fit|call|Gap'))
  Check "decisions are keyed by candidate id (back-office undecided 6)" ((Eval "document.querySelector('.count.c-short b').textContent") -eq "0")
  Eval "var s = document.querySelector('#resumeSetSelect'); s.value = 'hr-recruiter'; s.dispatchEvent(new Event('change', {bubbles:true})); true" | Out-Null

  # 6. open call sheet for hr1
  Eval "document.querySelector('[data-action=call-sheet][data-cand=hr1]').click(); true" | Out-Null
  Check "call sheet opens on step 4" (((Eval "state.step") -eq 4) -and ((Eval "state.selectedCandidate") -eq "hr1"))
  Check "5 draft questions generated" ((Eval "document.querySelector('#callQuestions').value.split('\n').filter(function(l){return l.trim()}).length") -eq 5)
  Check "salary question in draft" ((Eval "document.querySelector('#callQuestions').value").Contains("salary"))
  Eval "var q = document.querySelector('#callQuestions'); q.value = 'Q1 edited by recruiter\nQ2 second\nQ3 third\nQ4 salary?\nQ5 join?'; q.dispatchEvent(new Event('input', {bubbles:true})); var n = document.querySelector('#callNotes'); n.value = 'Candidate confirmed 30 days notice.'; n.dispatchEvent(new Event('input', {bubbles:true})); true" | Out-Null
  Check "edited questions stored in state" ((Eval "state.questions.hr1.indexOf('Q1 edited by recruiter') === 0"))
  Check "call notes stored in state" ((Eval "state.callNotes.hr1") -eq "Candidate confirmed 30 days notice.")
  Check "call sheet text includes notes and proof" ((Eval "buildCallSheetText()").Contains("SCREENING QUESTIONS") -and (Eval "buildCallSheetText()").Contains("Q1 edited by recruiter") -and (Eval "buildCallSheetText()").Contains("CALL NOTES"))
  Check "reset draft questions restores 5" ((Eval "document.querySelector('[data-action=reset-questions]').click(); state.questions.hr1.split('\n').filter(function(l){return l.trim()}).length") -eq 5)
  Check "call notes survive reset questions" ((Eval "state.callNotes.hr1") -eq "Candidate confirmed 30 days notice.")

  # 7. switch candidate in call sheet
  Eval "var s = document.querySelector('#callCandSelect'); s.value = 'hr4'; s.dispatchEvent(new Event('change', {bubbles:true})); true" | Out-Null
  Check "call sheet switches to hr4" ((Eval "state.selectedCandidate") -eq "hr4")
  Check "hr4 draft questions mention missing sourcing and screening" ((Eval "document.querySelector('#callQuestions').value").Contains("Sourcing") -and (Eval "document.querySelector('#callQuestions').value").Contains("Screening"))

  # 8. decisions + effort calculator
  Eval "go(5); true" | Out-Null
  Check "step 5 renders decision table" (((Eval "state.step") -eq 5) -and ((Eval "document.querySelectorAll('.dec-table tbody tr').length") -eq 6))
  Check "step 5 calculator shows the 6-sample vs 30-calculator note" ((Eval "document.querySelector('#sampleCountNoteCalc').textContent") -eq "Demo has 6 sample resumes per role; calculator default 30 is editable.")
  Check "Week 2 plan says no Saarthi 360 API needed" (((Eval "document.querySelector('#app').textContent") -match 'No Saarthi 360 API needed in Week 2') -and ((Eval "document.querySelector('#app').textContent") -match 'LLM runs in an approved environment'))
  Check "impact default shows 2 h 45 min" ((Eval "document.querySelector('#impManual').textContent") -eq "2 h 45 min")
  Check "impact default shows 1 h 20 min" ((Eval "document.querySelector('#impTool').textContent") -eq "1 h 20 min")
  Check "impact default shows 1 h 25 min saved" ((Eval "document.querySelector('#impSaved').textContent") -eq "1 h 25 min")
  Check "impact default shows 51.5%" ((Eval "document.querySelector('#impPct').textContent") -eq "(51.5% less)")
  Check "impact verdict meets target" ((Eval "document.querySelector('#impVerdict').textContent").Contains("meets the 50% pilot target"))
  Check "tool bar width reflects 48%" ((Eval "document.querySelector('#impBarTool').style.width") -eq "48.4848%")

  Eval "var i = document.querySelector('[data-impact=toolPerResume]'); i.value = '4'; i.dispatchEvent(new Event('input', {bubbles:true})); true" | Out-Null
  Check "impact recomputes live when tool minutes change" (((Eval "document.querySelector('#impTool').textContent") -eq "2 h 20 min") -and ((Eval "document.querySelector('#impVerdict').textContent").Contains("below the 50% target")))
  Check "impact state updated" ((Eval "String(state.impact.toolPerResume)") -eq "4")
  Eval "document.querySelector('[data-action=reset-impact]').click(); true" | Out-Null
  Check "reset example numbers restores 51.5%" ((Eval "document.querySelector('#impPct').textContent") -eq "(51.5% less)")

  Eval "var i = document.querySelector('[data-impact=resumes]'); i.value = ''; i.dispatchEvent(new Event('input', {bubbles:true})); true" | Out-Null
  Check "empty resumes input handled safely" (((Eval "document.querySelector('#impVerdict').textContent").Contains("meets the 50% pilot target")) -and ((Eval "document.querySelector('#impManual').textContent") -eq "45 min"))
  Eval "document.querySelector('[data-action=reset-impact]').click(); true" | Out-Null
  Check "reset example numbers after empty input restores 51.5%" ((Eval "document.querySelector('#impPct').textContent") -eq "(51.5% less)")

  # 9. edit scorecard after approval resets decisions
  Eval "go(3); true" | Out-Null
  Check "back on step 3 after going to step 5" ((Eval "state.step") -eq 3)
  Eval "go(2); true" | Out-Null
  Eval "document.querySelector('[data-action=edit-scorecard]').click(); true" | Out-Null
  Check "edit scorecard shows form again" (((Eval "state.approved") -eq $false) -and (Eval "!!document.querySelector('#scMust')"))
  Eval "document.querySelector('[data-action=approve-scorecard]').click(); true" | Out-Null
  Check "re-approving an unchanged scorecard keeps decisions and notes" (((Eval "state.step") -eq 3) -and ((Eval "state.decisions.hr1") -eq "shortlist") -and ((Eval "state.callNotes.hr1") -eq "Candidate confirmed 30 days notice."))
  Eval "go(2); document.querySelector('[data-action=edit-scorecard]').click(); var m = document.querySelector('#scMust'); m.value = 'Sourcing, Screening, Communication, MS Excel'; m.dispatchEvent(new Event('input', {bubbles:true})); document.querySelector('[data-action=approve-scorecard]').click(); true" | Out-Null
  Check "re-approving typed scorecard changes resets decisions, questions and notes" (((Eval "state.step") -eq 3) -and ((Eval "Object.keys(state.decisions).length") -eq 0) -and ((Eval "Object.keys(state.questions).length") -eq 0) -and ((Eval "Object.keys(state.callNotes).length") -eq 0))
  Check "candidate fit updates after scorecard edit (hr1 strong)" ((Eval "document.querySelector('.cand .fit').textContent") -eq "Strong fit - call")

  # 10. role switch to campus trainee
  Eval "go(1); true" | Out-Null
  Eval "window.confirm = function(){ return false; }; var s = document.querySelector('#roleSelect'); s.value = 'campus-trainee'; s.dispatchEvent(new Event('change', {bubbles:true})); true" | Out-Null
  Check "cancelling role switch keeps role, scorecard and select value" (((Eval "state.roleId") -eq "hr-recruiter") -and ((Eval "state.scorecard !== null") -eq $true) -and ((Eval "document.querySelector('#roleSelect').value") -eq "hr-recruiter"))
  Eval "window.confirm = function(){ return true; }; var s = document.querySelector('#roleSelect'); s.value = 'campus-trainee'; s.dispatchEvent(new Event('change', {bubbles:true})); true" | Out-Null
  Check "role switch loads campus JD" ((Eval "document.querySelector('#jdInput').value").Contains("Campus Trainee - Operations"))
  Eval "document.querySelector('[data-action=build-scorecard]').click(); true" | Out-Null
  Check "campus scorecard parsed" ((Eval "state.scorecard.must.join('|')") -eq "Communication|MS Excel|Data entry|Reporting")
  Eval "document.querySelector('[data-action=approve-scorecard]').click(); true" | Out-Null
  Check "campus resumes shown (ct1..ct6)" ((Eval "CANDIDATES[state.resumeSetId].map(function(c){return c.id}).join(',')") -eq "ct1,ct2,ct3,ct4,ct5,ct6")

  # 11. custom JD path
  Eval "go(1); true" | Out-Null
  Eval "var s = document.querySelector('#roleSelect'); s.value = 'custom'; s.dispatchEvent(new Event('change', {bubbles:true})); var t = document.querySelector('#jdInput'); t.value = 'Role: Office Assistant\nLocation: Nashik\nExperience: 0-2 years\nBudget: up to Rs 2.5 LPA\nNotice period: 15 days\nMust-have: MS Excel, data entry, accuracy\nGood-to-have: Tally'; t.dispatchEvent(new Event('input', {bubbles:true})); document.querySelector('[data-action=build-scorecard]').click(); true" | Out-Null
  Check "custom JD builds scorecard from must-have line" ((Eval "state.scorecard.must.join('|')") -eq "MS Excel|Data entry|Accuracy")
  Check "custom JD extracts title, location, budget, notice" ((Eval "state.scorecard.title + ' / ' + state.scorecard.location + ' / ' + state.scorecard.budgetLpa + ' / ' + state.scorecard.noticeDays") -eq "Office Assistant / Nashik / 2.5 / 15")

  # 12. validation: bad JD shows error and stays
  Eval "document.querySelector('[data-action=approve-scorecard]').click(); go(1); var t = document.querySelector('#jdInput'); t.value = 'We need someone nice.'; t.dispatchEvent(new Event('input', {bubbles:true})); document.querySelector('[data-action=build-scorecard]').click(); true" | Out-Null
  Check "JD with no recognisable skills shows error and stays on step 1" (((Eval "state.step") -eq 1) -and ((Eval "document.querySelector('#step1Msg').textContent").Contains("Could not find must-have skills")))

  # 13. reset whole demo
  Eval "go(5); state.impact.toolPerResume = 4; true" | Out-Null
  Eval "document.querySelector('[data-action=reset-demo]').click(); true" | Out-Null
  Check "reset demo returns to step 1 clean" (((Eval "state.step") -eq 1) -and ((Eval "state.approved") -eq $false) -and ((Eval "Object.keys(state.decisions).length") -eq 0))
  Check "reset demo restores example calculator numbers" ((Eval "String(state.impact.toolPerResume)") -eq "2")
  Eval "go(5); true" | Out-Null
  Check "step 5 without an approved scorecard stays safe" (((Eval "state.step") -eq 5) -and ((Eval "document.querySelector('#app').textContent").Contains("No screening yet")))
  Eval "go(1); true" | Out-Null

  # 14. gates
  Eval "go(3); true" | Out-Null
  Check "step 3 before scorecard is blocked by gate" (((Eval "state.step") -eq 3) -and ((Eval "document.querySelector('.gate') !== null")))

  # 15. add your own resume + autosave + exports
  Eval "go(1); document.querySelector('[data-action=build-scorecard]').click(); document.querySelector('[data-action=approve-scorecard]').click(); document.querySelector('[data-action=toggle-add-resume]').click(); true" | Out-Null
  Check "add resume form opens on step 3" (((Eval "state.step") -eq 3) -and ((Eval "!!document.querySelector('#addResumePanel') && document.querySelectorAll('.cand').length") -eq 6))
  Eval "var n = document.querySelector('#newCandName'); n.value = 'Candidate G'; n.dispatchEvent(new Event('input', {bubbles:true})); var s = document.querySelector('#newCandSummary'); s.value = 'short'; s.dispatchEvent(new Event('input', {bubbles:true})); document.querySelector('[data-action=save-custom-resume]').click(); true" | Out-Null
  Check "invalid added resume shows error and stays open" (((Eval "document.querySelector('#addResumeMsg').textContent") -match 'at least 20 characters') -and ((Eval "!!document.querySelector('#addResumePanel') && document.querySelectorAll('.cand').length") -eq 6))
  Eval "var setv = function(id, v) { var el = document.querySelector(id); el.value = v; el.dispatchEvent(new Event('input', {bubbles:true})); }; setv('#newCandExp', '2'); setv('#newCandLocation', 'Mumbai'); setv('#newCandNotice', '30'); setv('#newCandExpected', '3.5'); setv('#newCandSummary', '2 years as an HR recruiter in Mumbai. Sourced candidates on Naukri and screened resumes in MS Excel. Notice period 30 days. Expected salary 3.5 LPA.'); document.querySelector('[data-action=save-custom-resume]').click(); true" | Out-Null
  $customId = Eval "state.extraCandidates['hr-recruiter'][0].id"
  Check "valid added resume is screened as seventh card" (((Eval "document.querySelectorAll('.cand').length") -eq 7) -and ((Eval "!document.querySelector('#addResumePanel')") -eq $true) -and ((Eval "state.extraCandidates['hr-recruiter'].length") -eq 1))
  Check "added resume shows evidence, gap and draft fit" (((Eval "var c = document.querySelector('#cand-' + state.extraCandidates['hr-recruiter'][0].id); c.textContent") -match 'Candidate G') -and ((Eval "var c = document.querySelector('#cand-' + state.extraCandidates['hr-recruiter'][0].id); c.textContent") -match 'Sourced candidates on Naukri') -and ((Eval "var c = document.querySelector('#cand-' + state.extraCandidates['hr-recruiter'][0].id); c.textContent") -match 'Not found in resume') -and ((Eval "document.querySelector('#cand-' + state.extraCandidates['hr-recruiter'][0].id + ' .fit').textContent") -eq 'Worth a call'))
  Eval "document.querySelector('[data-cand=' + state.extraCandidates['hr-recruiter'][0].id + '][data-decision=shortlist]').click(); true" | Out-Null
  Check "added resume can be marked by recruiter" (((Eval "state.decisions[state.extraCandidates['hr-recruiter'][0].id]") -eq "shortlist") -and ((Eval "document.querySelector('.count.c-short b').textContent") -eq "1"))
  Check "work is autosaved in browser storage" (((Eval "!!localStorage.getItem('shortlistCopilot.v2')") -eq $true) -and ((Eval "document.querySelector('#saveStatus').textContent") -match 'Saved in this browser'))

  # 16. reload restores session
  [void](Invoke-Cdp "Page.reload" @{})
  Start-Sleep -Milliseconds 1600
  Check "reload restores scorecard, added resume and decision" (((Eval "state.step") -eq 3) -and ((Eval "state.approved") -eq $true) -and ((Eval "currentCandidates().length") -eq 7) -and ((Eval "state.decisions[state.extraCandidates['hr-recruiter'][0].id]") -eq "shortlist"))
  Check "reload restores approved scorecard baseline" ((Eval "state.approvedPick === scorecardPick(state.scorecard)") -eq $true)

  # 17. exports (intercept the anchor click so the test does not write files)
  $dlUser = @'
  (function (action) {
    var orig = HTMLAnchorElement.prototype.click;
    var cap = {};
    HTMLAnchorElement.prototype.click = function () { cap.download = this.download; cap.href = this.href; };
    try { document.querySelector('[data-action=' + action + ']').click(); } finally { HTMLAnchorElement.prototype.click = orig; }
    return JSON.stringify({ name: cap.download || '', href: (cap.href || '').slice(0, 5), toast: (document.querySelector('#toast') || {}).textContent || '' });
  })
'@
  Eval "go(5); true" | Out-Null
  Check "step 5 shows report and CSV export buttons" (((Eval "!!document.querySelector('[data-action=download-report]') && !!document.querySelector('[data-action=download-csv]')") -eq $true))
  $repDl = Eval "($dlUser)('download-report')"
  Check "report download uses .md filename and confirms" (($repDl -match '"name":"shortlist-copilot-report-hr-recruiter-franchise-team.md"') -and ($repDl -match '"href":"blob:"') -and ($repDl -match 'Screening report downloaded'))
  $csvDl = Eval "($dlUser)('download-csv')"
  Check "CSV download uses .csv filename and confirms" (($csvDl -match '"name":"shortlist-copilot-decisions-hr-recruiter-franchise-team.csv"') -and ($csvDl -match '"href":"blob:"') -and ($csvDl -match 'Decisions downloaded'))
  Check "report text includes added resume and decisions" (((Eval "buildReportText(state.scorecard, currentCandidates(), state.decisions, state.questions, state.callNotes, state.impact, 'test')") -match 'Candidate G \(added by you\)') -and ((Eval "buildReportText(state.scorecard, currentCandidates(), state.decisions, state.questions, state.callNotes, state.impact, 'test')") -match 'Shortlist: 1'))

  Eval "state.selectedCandidate = state.extraCandidates['hr-recruiter'][0].id; go(4); true" | Out-Null
  Check "call sheet works for added resume" (((Eval "document.querySelector('#callQuestions').value.split('\n').filter(function(l){return l.trim()}).length") -eq 5) -and ((Eval "buildCallSheetText()") -match 'Candidate G'))
  $sheetDl = Eval "($dlUser)('download-sheet')"
  Check "call sheet download uses .txt filename and confirms" (($sheetDl -match '"name":"call-sheet-hr-recruiter-franchise-team-candidate-g.txt"') -and ($sheetDl -match '"href":"blob:"') -and ($sheetDl -match 'Call sheet downloaded'))

  Eval "var q = document.querySelector('#callQuestions'); q.value = 'Custom Q1\nCustom Q2\nCustom Q3\nCustom Q4 salary?\nCustom Q5 join?'; q.dispatchEvent(new Event('input', {bubbles:true})); var n = document.querySelector('#callNotes'); n.value = 'Custom candidate notes retained.'; n.dispatchEvent(new Event('input', {bubbles:true})); true" | Out-Null
  Check "custom call sheet edits stored in state" (((Eval "state.questions['$customId'].indexOf('Custom Q1') === 0") -eq $true) -and ((Eval "state.callNotes['$customId']") -eq "Custom candidate notes retained."))
  Eval "document.querySelector('[data-action=reset-questions]').click(); true" | Out-Null
  Check "reset draft questions restores auto questions for added resume" (((Eval "state.questions['$customId'].split('\n').filter(function(l){return l.trim()}).length") -eq 5) -and ((Eval "state.questions['$customId'].indexOf('Custom Q1') === -1") -eq $true) -and ((Eval "state.callNotes['$customId']") -eq "Custom candidate notes retained."))

  Eval "go(3); var s = document.querySelector('#resumeSetSelect'); s.value = 'back-office'; s.dispatchEvent(new Event('change', {bubbles:true})); true" | Out-Null
  Check "resume set switch keeps call-sheet questions and notes for later" (((Eval "state.callNotes['$customId']") -eq "Custom candidate notes retained.") -and ((Eval "state.questions['$customId'].split('\n').filter(function(l){return l.trim()}).length") -eq 5) -and ((Eval "state.selectedCandidate === null") -eq $true))
  Eval "var s = document.querySelector('#resumeSetSelect'); s.value = 'hr-recruiter'; s.dispatchEvent(new Event('change', {bubbles:true})); true" | Out-Null
  Check "switching back keeps added resume and its saved notes" (((Eval "currentCandidates().length") -eq 7) -and ((Eval "state.callNotes['$customId']") -eq "Custom candidate notes retained."))

  # 18. remove added resume
  Eval "go(3); document.querySelector('[data-action=remove-candidate][data-cand=$customId]').click(); true" | Out-Null
  Check "remove added resume clears card and its decision" (((Eval "currentCandidates().length") -eq 6) -and ((Eval "state.extraCandidates['hr-recruiter'].length") -eq 0) -and ((Eval "typeof state.decisions['$customId'] === 'undefined'") -eq $true))
  Check "added resume is not in saved state after removal" ((Eval "JSON.parse(localStorage.getItem('shortlistCopilot.v2')).extraCandidates['hr-recruiter'].length") -eq 0)

  # 19. reset clears saved data too
  Eval "state.extraCandidates['hr-recruiter'] = [{id:'custom-tmp',name:'Tmp',exp:1,location:'Pune',noticeDays:0,expectedLpa:2,summary:'Sourced candidates and screened resumes with strong communication and MS Excel.',custom:true}]; saveState(); document.querySelectorAll('#tabs .tab')[4].click(); document.querySelector('[data-action=reset-demo]').click(); true" | Out-Null
  Check "reset whole demo clears added resumes and saved state" (((Eval "Object.keys(state.extraCandidates).length") -eq 0) -and ((Eval "JSON.parse(localStorage.getItem('shortlistCopilot.v2')).extraCandidates && Object.keys(JSON.parse(localStorage.getItem('shortlistCopilot.v2')).extraCandidates).length") -eq 0) -and ((Eval "state.step") -eq 1))

  # 20. add a resume: bulleted, messy and HTML-like styles (plain paragraph was checked above)
  Eval "go(1); document.querySelector('[data-action=build-scorecard]').click(); document.querySelector('[data-action=approve-scorecard]').click(); true" | Out-Null
  Check "clean HR role is ready for added-resume style checks" (((Eval "state.step") -eq 3) -and ((Eval "document.querySelectorAll('.cand').length") -eq 6))

  Eval "document.querySelector('[data-action=toggle-add-resume]').click(); var setv = function(id, v) { var el = document.querySelector(id); el.value = v; el.dispatchEvent(new Event('input', {bubbles:true})); }; setv('#newCandName', 'Bullet Style'); setv('#newCandExp', '1'); setv('#newCandLocation', 'Pune'); setv('#newCandNotice', '60'); setv('#newCandExpected', '4.8'); setv('#newCandSummary', '- Sourced profiles on Naukri for sales roles\n- Screened 30 resumes a day and ran phone screens\n- Strong written communication with clients\n- Maintained trackers in MS Excel\n- Notice period: 60 days\n- Expected salary: 4.8 LPA'); document.querySelector('[data-action=save-custom-resume]').click(); true" | Out-Null
  Check "bulleted added resume is screened as seventh card" ((Eval "document.querySelectorAll('.cand').length") -eq 7)
  Check "bulleted resume shows exact proof quote" ((Eval "document.querySelector('#cand-' + state.extraCandidates['hr-recruiter'][0].id).textContent").Contains("Sourced profiles on Naukri for sales roles"))
  Check "bulleted resume shows 3 TO CONFIRM flags" (((Eval "document.querySelector('#cand-' + state.extraCandidates['hr-recruiter'][0].id).querySelectorAll('.flag').length") -eq 3) -and ((Eval "document.querySelector('#cand-' + state.extraCandidates['hr-recruiter'][0].id).textContent") -match 'To confirm') -and ((Eval "document.querySelector('#cand-' + state.extraCandidates['hr-recruiter'][0].id).textContent") -match 'Notice: 60 days'))
  Check "bulleted resume gap label uses probe on call" ((Eval "document.querySelector('#cand-' + state.extraCandidates['hr-recruiter'][0].id + ' .fit').textContent") -eq "Gap - probe on call")

  Eval "document.querySelector('[data-action=toggle-add-resume]').click(); var setv = function(id, v) { var el = document.querySelector(id); el.value = v; el.dispatchEvent(new Event('input', {bubbles:true})); }; setv('#newCandName', 'Messy Style'); setv('#newCandExp', '2'); setv('#newCandLocation', 'Mumbai'); setv('#newCandNotice', '45'); setv('#newCandExpected', '4.5'); setv('#newCandSummary', '2 yrs hr exec mumbai... sourced candidates thru naukri!! screened resumes daily; ms excel tracker; notice 45 days; expected 4.5 lpa ... call me'); document.querySelector('[data-action=save-custom-resume]').click(); true" | Out-Null
  Check "messy added resume is screened as eighth card" ((Eval "document.querySelectorAll('.cand').length") -eq 8)
  Check "messy resume shows exact proof quote" ((Eval "document.querySelector('#cand-' + state.extraCandidates['hr-recruiter'][1].id).textContent").Contains("sourced candidates thru naukri!!"))
  Check "messy resume shows 2 TO CONFIRM flags and Worth a call" (((Eval "document.querySelector('#cand-' + state.extraCandidates['hr-recruiter'][1].id).querySelectorAll('.flag').length") -eq 2) -and ((Eval "document.querySelector('#cand-' + state.extraCandidates['hr-recruiter'][1].id + ' .fit').textContent") -eq "Worth a call"))

  Eval "document.querySelector('[data-action=toggle-add-resume]').click(); var setv = function(id, v) { var el = document.querySelector(id); el.value = v; el.dispatchEvent(new Event('input', {bubbles:true})); }; setv('#newCandName', '<img src=x onerror=window.__xss=1>'); setv('#newCandExp', '1'); setv('#newCandLocation', 'Mumbai'); setv('#newCandNotice', '30'); setv('#newCandExpected', '3'); setv('#newCandSummary', '<b>Sourced</b> candidates via <script>window.__xss=2</script> Naukri; screened resumes with strong communication and MS Excel.'); document.querySelector('[data-action=save-custom-resume]').click(); true" | Out-Null
  Check "HTML-like added resume is screened as ninth card" ((Eval "document.querySelectorAll('.cand').length") -eq 9)
  Check "HTML in added resume stays escaped text, not markup" (((Eval "var c = document.querySelector('#cand-' + state.extraCandidates['hr-recruiter'][2].id); c.querySelector('img') === null && c.querySelector('script') === null && c.innerHTML.indexOf('&lt;script&gt;') !== -1 && c.innerHTML.indexOf('&lt;b&gt;') !== -1 && c.textContent.indexOf('<img src=x onerror=window.__xss=1>') !== -1") -eq $true) -and ((Eval "typeof window.__xss") -eq "undefined") -and ((Eval "document.querySelector('#cand-' + state.extraCandidates['hr-recruiter'][2].id).textContent").Contains("<script>window.__xss=2</script>")))
  Eval "document.querySelectorAll('#tabs .tab')[4].click(); document.querySelector('[data-action=reset-demo]').click(); true" | Out-Null
  Check "reset after added-resume style checks returns to clean step 1" (((Eval "state.step") -eq 1) -and ((Eval "Object.keys(state.extraCandidates).length") -eq 0))

  # 21. Use example format button
  Eval "document.querySelector('[data-action=use-example-jd]').click(); true" | Out-Null
  Check "Use example format switches to custom and inserts the known-good JD" (((Eval "state.roleId") -eq "custom") -and ((Eval "state.jdText").Contains("Role: Sales Executive")) -and ((Eval "document.querySelector('#roleSelect').value") -eq "custom") -and ((Eval "document.querySelector('#jdInput').value").Contains("Must-have: communication, MS Excel, CRM, Zoho")))
  Eval "document.querySelector('[data-action=build-scorecard]').click(); true" | Out-Null
  Check "example-format JD reaches scorecard step" ((Eval "state.step") -eq 2)
  Check "example-format scorecard fields parsed" (((Eval "state.scorecard.title + ' / ' + state.scorecard.location + ' / ' + state.scorecard.expMin + '-' + state.scorecard.expMax + ' / ' + state.scorecard.budgetLpa + ' / ' + state.scorecard.noticeDays") -eq "Sales Executive / Mumbai / 1-4 / 5 / 30") -and ((Eval "state.scorecard.must.join('|')") -eq "Communication|MS Excel|CRM|Zoho") -and ((Eval "state.scorecard.good.join('|')") -eq "Lead generation|Cold calling|Negotiation"))

  # 22. natural-language Sales JD through the UI
  Eval "go(1); true" | Out-Null
  Eval 'var t = document.querySelector("#jdInput"); t.value = "We are hiring a Sales Executive for our Mumbai office. Requirements: - 1 to 4 years of experience - Good communication skills - MS Excel and CRM tools like Zoho - Salary budget 5 LPA, notice period 30 days"; t.dispatchEvent(new Event("input", {bubbles:true})); document.querySelector("[data-action=build-scorecard]").click(); true' | Out-Null
  Check "natural Sales JD through UI reaches scorecard step" ((Eval "state.step") -eq 2)
  Check "natural Sales JD UI parsed title, location, experience, budget, notice" (((Eval "state.scorecard.title + ' / ' + state.scorecard.location + ' / ' + state.scorecard.expMin + '-' + state.scorecard.expMax + ' / ' + state.scorecard.budgetLpa + ' / ' + state.scorecard.noticeDays") -eq "Sales Executive / Mumbai / 1-4 / 5 / 30"))
  Check "natural Sales JD UI picked only mentioned skills" (((Eval "state.scorecard.must.join('|')") -eq "Communication|MS Excel|CRM|Zoho") -and ((Eval "state.scorecard.good.length") -eq 0))
  Check "natural Sales scorecard form shows parsed fields" (((Eval "document.querySelector('#scTitle').value") -eq "Sales Executive") -and ((Eval "document.querySelector('#scLocation').value") -eq "Mumbai") -and ((Eval "document.querySelector('#scMust').value") -eq "Communication, MS Excel, CRM, Zoho"))
  Eval "document.querySelectorAll('#tabs .tab')[4].click(); document.querySelector('[data-action=reset-demo]').click(); true" | Out-Null
  Check "reset after UI parser checks returns to clean step 1" ((Eval "state.step") -eq 1)

  # 23. mobile 390px: no horizontal overflow on all five steps
  [void](Invoke-Cdp "Emulation.setDeviceMetricsOverride" @{ width = 390; height = 844; deviceScaleFactor = 1; mobile = $true })
  Start-Sleep -Milliseconds 300
  Check "390px mobile viewport is active" ((Eval "window.innerWidth") -eq 390)
  Check "390px mobile: step 1 has no horizontal overflow" (((Eval "Math.max(document.documentElement.scrollWidth, document.body.scrollWidth)") -le ((Eval "window.innerWidth") + 1)))
  Eval "document.querySelector('[data-action=build-scorecard]').click(); true" | Out-Null
  Check "390px mobile: step 2 has no horizontal overflow" (((Eval "state.step") -eq 2) -and ((Eval "Math.max(document.documentElement.scrollWidth, document.body.scrollWidth)") -le ((Eval "window.innerWidth") + 1)))
  Eval "document.querySelector('[data-action=approve-scorecard]').click(); true" | Out-Null
  Check "390px mobile: step 3 has no horizontal overflow" (((Eval "state.step") -eq 3) -and ((Eval "Math.max(document.documentElement.scrollWidth, document.body.scrollWidth)") -le ((Eval "window.innerWidth") + 1)))
  Eval "go(4); true" | Out-Null
  Check "390px mobile: step 4 has no horizontal overflow" (((Eval "state.step") -eq 4) -and ((Eval "Math.max(document.documentElement.scrollWidth, document.body.scrollWidth)") -le ((Eval "window.innerWidth") + 1)))
  Eval "go(5); true" | Out-Null
  Check "390px mobile: step 5 has no horizontal overflow" (((Eval "state.step") -eq 5) -and ((Eval "Math.max(document.documentElement.scrollWidth, document.body.scrollWidth)") -le ((Eval "window.innerWidth") + 1)))

  # 24. uncaught page errors and console errors during the whole run
  Check "no uncaught page exceptions" ($script:pageErrors.Count -eq 0)
  if ($script:pageErrors.Count -gt 0) { Write-Output ("PAGE ERROR: " + $script:pageErrors[0]) }
  Check "no console errors" ($script:consoleErrors.Count -eq 0)
  if ($script:consoleErrors.Count -gt 0) { Write-Output ("CONSOLE ERROR: " + $script:consoleErrors[0]) }

  Write-Output ("RESULT passed=$passed failed=$failed")
  try { $ws.CloseAsync([System.Net.WebSockets.WebSocketCloseStatus]::NormalClosure, "done", $ct).Wait(2000) | Out-Null } catch { }
} finally {
  if ($ws) { try { $ws.Dispose() } catch { } }
  try {
    Get-CimInstance Win32_Process -ErrorAction SilentlyContinue |
      Where-Object { $_.CommandLine -and $_.CommandLine.Contains($profile) } |
      ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
  } catch { }
  if ($browserProc -and -not $browserProc.HasExited) { Stop-Process -Id $browserProc.Id -Force -ErrorAction SilentlyContinue }
  Start-Sleep -Milliseconds 400
  if (Test-Path $profile) { Remove-Item -Recurse -Force $profile -ErrorAction SilentlyContinue }
}

if ($failed -gt 0) { exit 1 }
