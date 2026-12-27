/* Shortlist Copilot - UI logic (plain JS, no build step). */

var STORAGE_KEY = 'shortlistCopilot.v2';

function defaultImpact() {
  return {
    resumes: 30,
    manualPerResume: 4,
    toolPerResume: 2,
    manualSetup: 25,
    toolSetup: 12,
    manualCall: 20,
    toolCall: 8
  };
}

var state = {
  step: 1,
  roleId: 'hr-recruiter',
  resumeSetId: 'hr-recruiter',
  customJd: '',
  jdText: SAMPLE_ROLES[0].jd,
  scorecard: null,
  approved: false,
  approvedPick: null,
  decisions: {},
  questions: {},
  callNotes: {},
  selectedCandidate: null,
  extraCandidates: {},
  showAddResume: false,
  impact: defaultImpact()
};

var TAB_LABELS = ['Requirement', 'Scorecard', 'Resume screen', 'Call sheet', 'Decisions & 50%'];

function esc(v) {
  return escapeHtml(v);
}

function byId(id) { return document.getElementById(id); }

function getRole(id) {
  for (var i = 0; i < SAMPLE_ROLES.length; i++) if (SAMPLE_ROLES[i].id === id) return SAMPLE_ROLES[i];
  return null;
}

function currentCandidates() {
  var base = (CANDIDATES[state.resumeSetId] || []).slice();
  var extra = state.extraCandidates[state.resumeSetId] || [];
  return base.concat(extra);
}

function findCandidateById(id) {
  var cands = currentCandidates();
  for (var i = 0; i < cands.length; i++) if (cands[i].id === id) return cands[i];
  return null;
}

function ensureExtraList() {
  if (!Array.isArray(state.extraCandidates[state.resumeSetId])) state.extraCandidates[state.resumeSetId] = [];
  return state.extraCandidates[state.resumeSetId];
}

/* Signature of the scorecard fields that affect screening. Used to compare
   a newly approved scorecard with the last approved one, not the live draft. */
function scorecardPick(o) {
  if (!o) return '';
  return JSON.stringify([o.title, o.location, o.expMin, o.expMax, o.budgetLpa, o.noticeDays, o.must, o.good]);
}

function hasCallWork() {
  return Object.keys(state.decisions).length > 0 ||
    Object.keys(state.questions).length > 0 ||
    Object.keys(state.callNotes).length > 0;
}

function downloadText(filename, text, mime) {
  var blob = new Blob([text], { type: mime || 'text/plain;charset=utf-8' });
  var url = URL.createObjectURL(blob);
  var a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  window.setTimeout(function () {
    if (a.parentNode) a.parentNode.removeChild(a);
    URL.revokeObjectURL(url);
  }, 1000);
}

function fmtMin(m) {
  var r = Math.round(m);
  if (r >= 60) {
    var h = Math.floor(r / 60);
    var mm = r % 60;
    return h + ' h' + (mm ? ' ' + mm + ' min' : '');
  }
  return r + ' min';
}

function loadRole(roleId) {
  state.roleId = roleId;
  state.scorecard = null;
  state.approved = false;
  state.approvedPick = null;
  state.decisions = {};
  state.questions = {};
  state.callNotes = {};
  state.selectedCandidate = null;
  var role = getRole(roleId);
  if (role) {
    state.jdText = role.jd;
    state.resumeSetId = role.id;
  } else {
    state.jdText = state.customJd || '';
  }
}

function toast(msg) {
  var t = byId('toast');
  if (!t) return;
  t.textContent = msg;
  t.classList.add('show');
  window.clearTimeout(toast._timer);
  toast._timer = window.setTimeout(function () { t.classList.remove('show'); }, 2400);
}

function go(step) {
  state.step = Math.max(1, Math.min(5, step));
  render(true);
}

/* ---------- persistence: browser autosave + URL presets for demos ---------- */

var saveTimer = null;

function copyTextMap(obj) {
  var out = {};
  if (obj && typeof obj === 'object' && !Array.isArray(obj)) {
    Object.keys(obj).forEach(function (k) {
      if (typeof obj[k] === 'string') out[k] = obj[k];
    });
  }
  return out;
}

function copyExtras(raw) {
  var out = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  Object.keys(raw).forEach(function (setId) {
    if (!CANDIDATES[setId] || !Array.isArray(raw[setId])) return;
    out[setId] = raw[setId].filter(function (c) {
      return c && typeof c === 'object' && typeof c.id === 'string' && typeof c.name === 'string' && typeof c.summary === 'string';
    }).map(function (c) {
      return {
        id: c.id,
        name: c.name,
        exp: parseFloat(c.exp) || 0,
        location: String(c.location || ''),
        noticeDays: parseFloat(c.noticeDays) || 0,
        expectedLpa: parseFloat(c.expectedLpa) || 0,
        summary: c.summary,
        custom: true
      };
    });
  });
  return out;
}

function loadSavedState() {
  var raw;
  try { raw = window.localStorage.getItem(STORAGE_KEY); } catch (e) { return false; }
  if (!raw) return false;
  var saved;
  try { saved = JSON.parse(raw); } catch (e) { return false; }
  if (!saved || saved.v !== 2) return false;

  var step = parseInt(saved.step, 10);
  state.step = (step >= 1 && step <= 5) ? step : 1;
  state.roleId = (saved.roleId === 'custom' || getRole(saved.roleId)) ? saved.roleId : 'hr-recruiter';
  state.resumeSetId = CANDIDATES[saved.resumeSetId] ? saved.resumeSetId : (getRole(state.roleId) ? state.roleId : 'hr-recruiter');
  state.customJd = typeof saved.customJd === 'string' ? saved.customJd : '';
  state.jdText = typeof saved.jdText === 'string' ? saved.jdText : SAMPLE_ROLES[0].jd;

  if (saved.scorecard && typeof saved.scorecard === 'object' && Array.isArray(saved.scorecard.must)) {
    state.scorecard = saved.scorecard;
    state.approved = saved.approved === true && state.scorecard.must.length > 0;
  } else {
    state.scorecard = null;
    state.approved = false;
  }
  if (typeof saved.approvedPick === 'string') state.approvedPick = saved.approvedPick;
  else state.approvedPick = (state.approved && state.scorecard) ? scorecardPick(state.scorecard) : null;

  state.extraCandidates = copyExtras(saved.extraCandidates);
  state.decisions = copyTextMap(saved.decisions);
  state.questions = copyTextMap(saved.questions);
  state.callNotes = copyTextMap(saved.callNotes);
  state.selectedCandidate = typeof saved.selectedCandidate === 'string' ? saved.selectedCandidate : null;
  state.showAddResume = false;

  state.impact = defaultImpact();
  if (saved.impact && typeof saved.impact === 'object') {
    Object.keys(state.impact).forEach(function (k) {
      if (saved.impact[k] !== undefined && saved.impact[k] !== null) state.impact[k] = saved.impact[k];
    });
  }
  return true;
}

function updateSaveStatus(ok) {
  var el = byId('saveStatus');
  if (!el) return;
  if (ok) {
    var now = new Date();
    var hh = ('0' + now.getHours()).slice(-2);
    var mm = ('0' + now.getMinutes()).slice(-2);
    el.textContent = 'Saved in this browser \u00b7 ' + hh + ':' + mm;
    el.className = 'save-status ok';
    el.title = 'Stored only in this browser (localStorage). Nothing is sent to a server.';
  } else {
    el.textContent = 'Browser storage blocked - changes stay in this tab only';
    el.className = 'save-status bad';
    el.title = 'This browser did not allow local storage.';
  }
}

function saveState() {
  var ok = false;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({
      v: 2,
      step: state.step,
      roleId: state.roleId,
      resumeSetId: state.resumeSetId,
      customJd: state.customJd,
      jdText: state.jdText,
      scorecard: state.scorecard,
      approved: state.approved,
      approvedPick: state.approvedPick,
      decisions: state.decisions,
      questions: state.questions,
      callNotes: state.callNotes,
      selectedCandidate: state.selectedCandidate,
      extraCandidates: state.extraCandidates,
      impact: state.impact
    }));
    ok = true;
  } catch (e) { ok = false; }
  updateSaveStatus(ok);
  return ok;
}

function scheduleSave() {
  window.clearTimeout(saveTimer);
  saveTimer = window.setTimeout(function () { saveState(); }, 120);
}

function readText(id) {
  var el = byId(id);
  return el ? el.value : '';
}

/* URL params create preset demo/screenshot states. Returns true when a known preset param was present. */
function loadFromQuery() {
  var q;
  try { q = new URLSearchParams(window.location.search); } catch (e) { return false; }
  var known = ['role', 'jdcustom', 'approved', 'built', 'seeded', 'stage', 'call'];
  var used = false;
  for (var k = 0; k < known.length; k++) if (q.has(known[k])) used = true;
  if (!used) return false;

  var role = q.get('role');
  if (role && getRole(role)) loadRole(role);
  if (q.get('jdcustom') === '1') { state.roleId = 'custom'; state.jdText = state.customJd || ''; }
  if (q.get('approved') === '1' && state.jdText.trim()) {
    var sc = buildScorecard(state.jdText);
    if (sc.must.length) {
      state.scorecard = sc;
      state.approved = true;
      state.approvedPick = scorecardPick(sc);
    }
  } else if (q.get('built') === '1' && state.jdText.trim()) {
    var scBuilt = buildScorecard(state.jdText);
    if (scBuilt.must.length) state.scorecard = scBuilt;
  }
  if (q.get('seeded') === '1' && state.approved) seedDecisions();
  var stage = parseInt(q.get('stage'), 10);
  if (stage >= 1 && stage <= 5 && state.approved) state.step = stage;
  else if (stage >= 1 && stage <= 2) state.step = stage;
  if (q.get('call') && state.approved) {
    state.selectedCandidate = q.get('call');
    state.step = 4;
  }
  return true;
}

function seedDecisions() {
  var cands = currentCandidates();
  var shortlists = 0, holds = 0, rejects = 0;
  cands.forEach(function (c) {
    var ev = evaluateCandidate(state.scorecard, c);
    if (ev.fit === 'strong' && shortlists < 2) { state.decisions[c.id] = 'shortlist'; shortlists++; }
    else if (ev.fit === 'call' && holds < 1) { state.decisions[c.id] = 'hold'; holds++; }
    else if (ev.fit === 'gap' && rejects < 1) { state.decisions[c.id] = 'reject'; rejects++; }
  });
  var first = cands.filter(function (c) { return state.decisions[c.id] === 'shortlist'; })[0];
  if (first) state.selectedCandidate = first.id;
}

/* ---------- rendering: shell ---------- */

function renderTabs() {
  var el = byId('tabs');
  if (!el) return;
  var html = '';
  for (var i = 0; i < 5; i++) {
    var n = i + 1;
    var cls = 'tab' + (state.step === n ? ' active' : '');
    var sub = '';
    if (n === 2 && state.approved) sub = '<span class="tab-dot" title="Scorecard approved">done</span>';
    if (n === 3) {
      var cnt = countDecisions(currentCandidates(), state.decisions);
      var marked = cnt.shortlist + cnt.hold + cnt.reject;
      if (marked) sub = '<span class="tab-dot" title="Decisions marked">' + marked + '</span>';
    }
    html += '<button class="' + cls + '" data-action="go" data-step="' + n + '"' + (state.step === n ? ' aria-current="step"' : '') + '>' +
      '<span class="tab-num">' + n + '</span><span class="tab-label">' + esc(TAB_LABELS[i]) + '</span>' + sub + '</button>';
  }
  el.innerHTML = html;
}

function render(scrollTop) {
  var y = window.scrollY || 0;
  var app = byId('app');
  if (!app) return;
  app.innerHTML = renderStep();
  renderTabs();
  if (scrollTop) window.scrollTo(0, 0);
  else window.scrollTo(0, y);
  if (state.step === 5) updateImpactUI();
  saveState();
}

function renderStep() {
  if (state.step === 1) return renderStep1();
  if (state.step === 2) return renderStep2();
  if (state.step === 3) return renderStep3();
  if (state.step === 4) return renderStep4();
  return renderStep5();
}

function gate(title, text, btnLabel, step) {
  return '<section class="card gate">' +
    '<div class="note-sticky small-sticky">One step first</div>' +
    '<h2>' + esc(title) + '</h2>' +
    '<p>' + esc(text) + '</p>' +
    '<button class="btn primary" data-action="go" data-step="' + step + '">' + esc(btnLabel) + '</button>' +
    '</section>';
}

/* ---------- step 1 ---------- */

function renderStep1() {
  var roleOptions = SAMPLE_ROLES.map(function (r) {
    return '<option value="' + esc(r.id) + '"' + (state.roleId === r.id ? ' selected' : '') + '>' + esc(r.label) + '</option>';
  }).join('');
  roleOptions += '<option value="custom"' + (state.roleId === 'custom' ? ' selected' : '') + '>Paste my own JD...</option>';

  return '' +
    '<section class="step-head">' +
      '<div>' +
        '<span class="kicker">Step 1 of 5</span>' +
        '<h2>Start with the requirement</h2>' +
        '<p class="lead">Pick a sample role or paste your own JD. It becomes a scorecard draft that you can edit and approve.</p>' +
      '</div>' +
      '<div class="note-sticky tilt">your work saves<br>in this browser</div>' +
    '</section>' +
    '<div class="grid-2">' +
      '<div class="card">' +
        '<label class="lbl" for="roleSelect">Sample role</label>' +
        '<select id="roleSelect" class="input">' + roleOptions + '</select>' +
        '<label class="lbl" for="jdInput">Job description / requirement</label>' +
        '<textarea id="jdInput" class="input textarea" rows="16" placeholder="Paste the JD here...">' + esc(state.jdText) + '</textarea>' +
        '<p class="hint">Reads simple lines like <b>Must-have:</b>, <b>Good-to-have:</b>, <b>Experience: 0-3 years</b>, <b>Budget: up to Rs 4.2 LPA</b> and <b>Notice period: 30 days</b>. Natural-language JDs also work: the title, location, experience, budget and notice period are read from sentences and bullets; without a Must-have list, only skills actually mentioned in the JD are picked.</p>' +
        '<div class="row">' +
          '<button class="btn primary" data-action="build-scorecard">Build my scorecard &rarr;</button>' +
          '<button class="btn ghost" data-action="use-example-jd" type="button">Use example format</button>' +
          '<span id="step1Msg" class="inline-msg err"></span>' +
        '</div>' +
      '</div>' +
      '<aside class="card soft">' +
        '<h3 class="card-title">What this app does</h3>' +
        '<ol class="plain-list">' +
          '<li><b>Reads the JD</b> and drafts must-have / good-to-have skills, experience, location, budget and notice period.</li>' +
          '<li><b>Screens resumes</b> (sample ones, or text you add) and shows the exact resume line as proof.</li>' +
          '<li><b>Drafts 5 call questions</b> and a one-page call sheet for the Quality Call Pitch.</li>' +
          '<li><b>Logs your decisions</b> and opens a calculator for the first-pass effort target.</li>' +
          '<li><b>Saves in this browser</b> and lets you download a report, decisions CSV and call sheet.</li>' +
        '</ol>' +
        '<p class="small"><b>Honest note:</b> this is a rule-based demo with sample data. A real version would use a company-approved LLM API inside the agreed workflow.</p>' +
        '<p class="small"><b>Not in this demo:</b> no Saarthi 360 login, no API, no real candidates, no auto-reject, no auto-message.</p>' +
      '</aside>' +
    '</div>';
}

/* ---------- step 2 ---------- */

function chipList(items, cls) {
  if (!items || !items.length) return '<span class="muted">None</span>';
  return items.map(function (s) { return '<span class="chip ' + cls + '">' + esc(s) + '</span>'; }).join(' ');
}

function scSummaryRow(label, value) {
  return '<div class="sc-cell"><span class="mini-label">' + esc(label) + '</span><div class="sc-val">' + value + '</div></div>';
}

function renderStep2() {
  if (!state.scorecard) return gate('No scorecard yet', 'Start with the requirement and build a scorecard draft first.', 'Go to step 1', 1);
  var sc = state.scorecard;

  if (state.approved) {
    return '' +
      '<section class="step-head">' +
        '<div>' +
          '<span class="kicker">Step 2 of 5 &middot; approved</span>' +
          '<h2>Scorecard</h2>' +
          '<p class="lead">This is what every resume is checked against. You approved it, so the screen can run.</p>' +
        '</div>' +
        '<div class="note-sticky ok-sticky">the recruiter owns this step</div>' +
      '</section>' +
      '<div class="card">' +
        '<div class="card-head-row">' +
          '<h3 class="card-title">' + esc(sc.title) + '</h3>' +
          '<span class="badge ok">Approved by recruiter</span>' +
        '</div>' +
        '<div class="sc-grid">' +
          scSummaryRow('Must-have', chipList(sc.must, 'must')) +
          scSummaryRow('Good-to-have', chipList(sc.good, 'good')) +
          scSummaryRow('Experience', esc(sc.expMin + ' - ' + sc.expMax + ' years')) +
          scSummaryRow('Location', esc(sc.location || 'Not set')) +
          scSummaryRow('Budget', sc.budgetLpa === '' ? 'Not set' : 'up to Rs ' + esc(sc.budgetLpa) + ' LPA') +
          scSummaryRow('Notice period', sc.noticeDays === '' ? 'Not set' : esc(sc.noticeDays) + ' days or less') +
        '</div>' +
        '<div class="row gap">' +
          '<button class="btn primary" data-action="go" data-step="3">Screen sample resumes &rarr;</button>' +
          '<button class="btn ghost" data-action="edit-scorecard">Edit scorecard</button>' +
        '</div>' +
      '</div>';
  }

  return '' +
    '<section class="step-head">' +
      '<div>' +
        '<span class="kicker">Step 2 of 5</span>' +
        '<h2>Check the scorecard</h2>' +
        '<p class="lead">This is a first draft from the JD. Edit anything that is wrong, then approve it.</p>' +
      '</div>' +
      '<div class="note-sticky tilt">must-have = has to be on the resume<br>good-to-have = nice to have</div>' +
    '</section>' +
    '<div class="card">' +
      '<div class="form-grid">' +
        '<div class="field span-all"><label class="lbl" for="scTitle">Role title</label>' +
          '<input class="input" id="scTitle" data-sc-field="title" type="text" value="' + esc(sc.title) + '"></div>' +
        '<div class="field span-all"><label class="lbl" for="scMust">Must-have skills (comma separated)</label>' +
          '<input class="input" id="scMust" data-sc-field="must" type="text" value="' + esc(sc.must.join(', ')) + '"></div>' +
        '<div class="field span-all"><label class="lbl" for="scGood">Good-to-have skills (comma separated)</label>' +
          '<input class="input" id="scGood" data-sc-field="good" type="text" value="' + esc(sc.good.join(', ')) + '"></div>' +
        '<div class="field"><label class="lbl" for="scLocation">Location</label>' +
          '<input class="input" id="scLocation" data-sc-field="location" type="text" value="' + esc(sc.location) + '"></div>' +
        '<div class="field"><label class="lbl" for="scExpMin">Exp min (years)</label>' +
          '<input class="input" id="scExpMin" data-sc-field="expMin" type="number" min="0" step="0.5" value="' + esc(sc.expMin) + '"></div>' +
        '<div class="field"><label class="lbl" for="scExpMax">Exp max (years)</label>' +
          '<input class="input" id="scExpMax" data-sc-field="expMax" type="number" min="0" step="0.5" value="' + esc(sc.expMax) + '"></div>' +
        '<div class="field"><label class="lbl" for="scBudget">Budget max (Rs LPA)</label>' +
          '<input class="input" id="scBudget" data-sc-field="budgetLpa" type="number" min="0" step="0.1" value="' + esc(sc.budgetLpa) + '"></div>' +
        '<div class="field"><label class="lbl" for="scNotice">Notice max (days)</label>' +
          '<input class="input" id="scNotice" data-sc-field="noticeDays" type="number" min="0" step="1" value="' + esc(sc.noticeDays) + '"></div>' +
      '</div>' +
      '<div class="row">' +
        '<button class="btn primary" data-action="approve-scorecard">Approve scorecard &amp; screen resumes &rarr;</button>' +
        '<span id="step2Msg" class="inline-msg err"></span>' +
      '</div>' +
    '</div>';
}

function readScorecardForm() {
  var get = function (field) {
    var el = document.querySelector('[data-sc-field="' + field + '"]');
    return el ? el.value : '';
  };
  var numberOr = function (v, fallback) {
    if (v === '' || v === null || v === undefined) return fallback;
    var n = parseFloat(v);
    return isNaN(n) ? fallback : n;
  };
  return {
    title: get('title').trim() || 'Untitled role',
    location: get('location').trim(),
    expMin: numberOr(get('expMin'), 0),
    expMax: numberOr(get('expMax'), 0),
    budgetLpa: get('budgetLpa') === '' ? '' : numberOr(get('budgetLpa'), ''),
    noticeDays: get('noticeDays') === '' ? '' : numberOr(get('noticeDays'), ''),
    must: parseSkills(get('must')),
    good: parseSkills(get('good')),
    raw: state.jdText
  };
}

/* ---------- step 3 ---------- */

function fitBadge(ev) {
  return '<span class="fit fit-' + ev.fit + '">' + esc(ev.fitLabel) + '</span>';
}

function candidateMeta(c) {
  return esc(c.exp) + ' yrs exp &middot; ' + esc(c.location) + ' &middot; Notice ' + esc(c.noticeDays) + ' days &middot; Expected Rs ' + esc(c.expectedLpa) + ' LPA';
}

function renderCandidateCard(c, ev) {
  var decision = state.decisions[c.id];
  var chips = ev.mustMatched.map(function (m) {
    return '<span class="chip ok" title="' + esc(m.evidence) + '">&#10003; ' + esc(m.skill) + '</span>';
  }).join(' ');
  ev.mustMissing.forEach(function (s) {
    chips += ' <span class="chip miss">&#10007; ' + esc(s) + '</span>';
  });

  var evidenceRows = ev.mustMatched.map(function (m) {
    return '<li><b>' + esc(m.skill) + ':</b> &ldquo;' + esc(m.evidence) + '&rdquo;</li>';
  }).join('');

  var missingRow = '';
  if (ev.mustMissing.length) {
    missingRow = '<li class="miss-row"><b>Not found in resume:</b> ' + esc(ev.mustMissing.join(', ')) + ' <span class="muted">- confirm in the call, do not assume.</span></li>';
  }

  var flags = '';
  if (ev.flags.length) {
    flags = '<div class="flags"><span class="mini-label">To confirm</span> ' + ev.flags.map(function (f) {
      return '<span class="flag">' + esc(f.text) + '</span>';
    }).join(' ') + '</div>';
  }

  var goodLine = '';
  if (ev.goodTotal) {
    var matchedNames = ev.goodMatched.map(function (g) { return g.skill; });
    goodLine = 'Good-to-have: ' + ev.goodCount + '/' + ev.goodTotal + ' found' +
      (matchedNames.length ? ' (' + esc(matchedNames.join(', ')) + ')' : '');
  }

  var decidedCls = decision ? ' decided-' + decision : '';
  var dBtn = function (kind, label, cls) {
    var active = decision === kind ? ' active-' + kind : '';
    return '<button class="pill-btn ' + cls + active + '" data-action="decide" data-cand="' + esc(c.id) + '" data-decision="' + kind + '" aria-pressed="' + (decision === kind ? 'true' : 'false') + '">' + label + '</button>';
  };

  return '' +
    '<article id="cand-' + esc(c.id) + '" class="cand' + decidedCls + '">' +
      '<div class="cand-top">' +
        '<div>' +
          '<div class="cand-name">' + esc(c.name) + (c.custom ? ' <span class="badge plain">added by you</span>' : '') + ' ' + fitBadge(ev) + '</div>' +
          '<div class="meta">' + candidateMeta(c) + '</div>' +
        '</div>' +
        '<div class="decide" role="group" aria-label="Decision for ' + esc(c.name) + '">' +
          dBtn('shortlist', 'Shortlist', 'p-shortlist') +
          dBtn('hold', 'Hold', 'p-hold') +
          dBtn('reject', 'Reject', 'p-reject') +
        '</div>' +
      '</div>' +
      '<div class="cand-body">' +
        '<div class="must-line"><span class="mini-label">Must-have ' + ev.mustCount + '/' + ev.mustTotal + '</span> ' + chips + '</div>' +
        '<ul class="evidence">' + evidenceRows +
          (missingRow ? missingRow : '<li class="allgood">All must-have skills found in the resume text.</li>') +
        '</ul>' +
        flags +
      '</div>' +
      '<div class="cand-foot">' +
        '<span class="small muted">' + goodLine + '</span>' +
        '<span class="cand-actions">' +
          (c.custom ? '<button class="linkbtn danger-link" data-action="remove-candidate" data-cand="' + esc(c.id) + '">Remove</button>' : '') +
          '<button class="linkbtn" data-action="call-sheet" data-cand="' + esc(c.id) + '">Open call sheet &rarr;</button>' +
        '</span>' +
      '</div>' +
    '</article>';
}

function resumeSetOptions(selected) {
  return SAMPLE_ROLES.map(function (r) {
    return '<option value="' + esc(r.id) + '"' + (selected === r.id ? ' selected' : '') + '>' + esc(r.label) + ' (6 sample resumes)</option>';
  }).join('');
}

function renderAddResumePanel() {
  if (!state.showAddResume) return '';
  return '' +
    '<section class="card add-resume-card" id="addResumePanel">' +
      '<div class="card-head-row">' +
        '<h3 class="card-title">Add a resume to screen</h3>' +
        '<span class="badge warn">Saved only in this browser</span>' +
      '</div>' +
      '<p class="hint no-margin">Paste a short resume summary or a sample you wrote. It is checked with the same rule-based logic against the approved scorecard.</p>' +
      '<div class="form-grid top-gap">' +
        '<div class="field span-all"><label class="lbl" for="newCandName">Candidate name or code</label>' +
          '<input class="input" id="newCandName" type="text" maxlength="80" placeholder="e.g. Candidate G"></div>' +
        '<div class="field"><label class="lbl" for="newCandExp">Experience (years)</label>' +
          '<input class="input" id="newCandExp" type="number" min="0" step="0.5" value="1"></div>' +
        '<div class="field"><label class="lbl" for="newCandLocation">Location</label>' +
          '<input class="input" id="newCandLocation" type="text" maxlength="60" placeholder="e.g. Mumbai"></div>' +
        '<div class="field"><label class="lbl" for="newCandNotice">Notice period (days)</label>' +
          '<input class="input" id="newCandNotice" type="number" min="0" step="1" value="30"></div>' +
        '<div class="field"><label class="lbl" for="newCandExpected">Expected pay (Rs LPA)</label>' +
          '<input class="input" id="newCandExpected" type="number" min="0.1" step="0.1" value="3"></div>' +
      '</div>' +
      '<label class="lbl" for="newCandSummary">Resume text</label>' +
      '<textarea id="newCandSummary" class="input textarea" rows="5" placeholder="Paste a short resume summary... e.g. 2 years as an HR recruiter in Mumbai. Sourced candidates on Naukri, screened resumes and kept trackers in MS Excel. Notice period 30 days. Expected salary 3.5 LPA."></textarea>' +
      '<p class="hint">Use sample or anonymised text only - do not paste confidential candidate data. Nothing is uploaded; it stays in this browser\'s local storage.</p>' +
      '<div class="row">' +
        '<button class="btn primary" data-action="save-custom-resume">Add &amp; screen resume</button>' +
        '<button class="btn ghost" data-action="cancel-custom-resume">Cancel</button>' +
        '<span id="addResumeMsg" class="inline-msg err"></span>' +
      '</div>' +
    '</section>';
}

function renderStep3() {
  if (!state.scorecard) return gate('No scorecard yet', 'Start with the requirement and build a scorecard draft first.', 'Go to step 1', 1);
  if (!state.approved) return gate('Approve the scorecard first', 'The screen only runs against an approved scorecard. Review it, edit if needed, then approve.', 'Go to the scorecard', 2);

  var sc = state.scorecard;
  var cands = currentCandidates();
  var customCount = (state.extraCandidates[state.resumeSetId] || []).length;
  var counts = countDecisions(cands, state.decisions);
  var cards = cands.map(function (c) {
    return renderCandidateCard(c, evaluateCandidate(sc, c));
  }).join('');

  return '' +
    '<section class="step-head">' +
      '<div>' +
        '<span class="kicker">Step 3 of 5</span>' +
        '<h2>Screen resumes with evidence</h2>' +
        '<p class="lead">Each resume is checked against your approved scorecard. The exact resume line is shown as proof, and gaps are called out. This is a draft - you decide.</p>' +
      '</div>' +
      '<div class="note-sticky ok-sticky">no auto-reject<br>no auto-message</div>' +
    '</section>' +
    '<div class="card toolbar">' +
      '<p class="hint demo-note" id="sampleCountNote">Demo has 6 sample resumes per role; calculator default 30 is editable.</p>' +
      '<div class="toolbar-row">' +
        '<label class="lbl inline" for="resumeSetSelect">Sample resume set</label>' +
        '<select id="resumeSetSelect" class="input auto">' + resumeSetOptions(state.resumeSetId) + '</select>' +
        '<button class="btn ghost small-btn" data-action="toggle-add-resume">' + (state.showAddResume ? 'Close add form' : '+ Add a resume') + '</button>' +
        '<span class="hint no-margin">for <b>' + esc(sc.title) + '</b> &middot; must-have: ' + esc(sc.must.join(', ')) + (customCount ? ' &middot; ' + customCount + ' added by you' : '') + '</span>' +
      '</div>' +
      '<div class="toolbar-row between">' +
        '<div class="counts">' +
          '<span class="count c-short">Shortlist <b>' + counts.shortlist + '</b></span>' +
          '<span class="count c-hold">Hold <b>' + counts.hold + '</b></span>' +
          '<span class="count c-reject">Reject <b>' + counts.reject + '</b></span>' +
          '<span class="count">Undecided <b>' + counts.undecided + '</b></span>' +
        '</div>' +
        '<div class="row gap-sm">' +
          '<button class="btn ghost" data-action="go" data-step="4">Call sheet &rarr;</button>' +
          '<button class="btn primary" data-action="go" data-step="5">Decisions &amp; 50% target &rarr;</button>' +
        '</div>' +
      '</div>' +
    '</div>' +
    renderAddResumePanel() +
    '<div class="cand-list">' + cards + '</div>' +
    '<p class="footnote">Sample resumes and names are made up for this demo. Resumes you add are saved only in this browser (local storage) and are not sent anywhere.</p>';
}

/* ---------- step 4 ---------- */

function renderStep4() {
  if (!state.scorecard) return gate('No scorecard yet', 'Start with the requirement and build a scorecard draft first.', 'Go to step 1', 1);
  if (!state.approved) return gate('Approve the scorecard first', 'The call sheet is built from the approved scorecard.', 'Go to the scorecard', 2);

  var sc = state.scorecard;
  var cands = currentCandidates();
  if (!cands.length) return gate('No sample resumes', 'Pick a sample resume set on the resume screen.', 'Go to resume screen', 3);

  var sel = null;
  for (var i = 0; i < cands.length; i++) if (cands[i].id === state.selectedCandidate) sel = cands[i];
  if (!sel) {
    var firstShort = cands.filter(function (c) { return state.decisions[c.id] === 'shortlist'; })[0];
    var firstHold = cands.filter(function (c) { return state.decisions[c.id] === 'hold'; })[0];
    sel = firstShort || firstHold || cands[0];
    state.selectedCandidate = sel.id;
  }

  var ev = evaluateCandidate(sc, sel);
  if (state.questions[sel.id] === undefined) {
    state.questions[sel.id] = generateQuestions(sc, sel, ev).join('\n');
  }
  var notes = state.callNotes[sel.id] || '';

  var options = cands.map(function (c) {
    var d = state.decisions[c.id];
    var tag = d ? ' - ' + d : '';
    return '<option value="' + esc(c.id) + '"' + (c.id === sel.id ? ' selected' : '') + '>' + esc(c.name) + tag + '</option>';
  }).join('');

  var matchedChips = ev.mustMatched.map(function (m) {
    return '<span class="chip ok">&#10003; ' + esc(m.skill) + '</span>';
  }).join(' ');
  ev.mustMissing.forEach(function (s) {
    matchedChips += ' <span class="chip miss">&#10007; ' + esc(s) + '</span>';
  });

  var gapList = '';
  if (ev.mustMissing.length || ev.flags.length) {
    var items = [];
    ev.mustMissing.forEach(function (s) { items.push('Resume does not show <b>' + esc(s) + '</b> - ask for a real example.'); });
    ev.flags.forEach(function (f) { items.push(esc(f.text)); });
    gapList = '<div class="callout warn"><span class="mini-label">Check in the call</span><ul class="tight">' +
      items.map(function (t) { return '<li>' + t + '</li>'; }).join('') + '</ul></div>';
  } else {
    gapList = '<div class="callout okbox"><span class="mini-label">Good to go</span><p class="small no-margin">All must-have skills appear in the resume and no criteria flags were raised.</p></div>';
  }

  var proof = ev.mustMatched.map(function (m) {
    return '<li><b>' + esc(m.skill) + ':</b> &ldquo;' + esc(m.evidence) + '&rdquo;</li>';
  }).join('');

  return '' +
    '<section class="step-head">' +
      '<div>' +
        '<span class="kicker">Step 4 of 5</span>' +
        '<h2>Quality Call Pitch sheet</h2>' +
        '<p class="lead">Five draft questions and the proof to check on the call. Edit the sheet, make the call, write what you learn.</p>' +
      '</div>' +
      '<div class="note-sticky tilt">draft only<br>recruiter runs the call</div>' +
    '</section>' +
    '<div class="grid-call">' +
      '<div class="card">' +
        '<div class="toolbar-row">' +
          '<label class="lbl inline" for="callCandSelect">Candidate</label>' +
          '<select id="callCandSelect" class="input auto">' + options + '</select>' +
        '</div>' +
        '<div class="cand-name call-name">' + esc(sel.name) + ' ' + fitBadge(ev) + '</div>' +
        '<div class="meta">' + candidateMeta(sel) + '</div>' +
        '<div class="must-line"><span class="mini-label">Must-have ' + ev.mustCount + '/' + ev.mustTotal + '</span> ' + matchedChips + '</div>' +
        (proof ? '<h4 class="sub-title">Resume proof</h4><ul class="evidence compact">' + proof + '</ul>' : '') +
        gapList +
      '</div>' +
      '<div class="card sheet">' +
        '<div class="card-head-row">' +
          '<h3 class="card-title">Call sheet &middot; ' + esc(sc.title) + '</h3>' +
          '<span class="badge">Editable</span>' +
        '</div>' +
        '<label class="lbl" for="callQuestions">Screening questions (one per line)</label>' +
        '<textarea id="callQuestions" class="input textarea" rows="8" data-call-field="questions" data-cand="' + esc(sel.id) + '">' + esc(state.questions[sel.id]) + '</textarea>' +
        '<label class="lbl" for="callNotes">Call notes</label>' +
        '<textarea id="callNotes" class="input textarea" rows="5" placeholder="Notice period, salary expectation, availability, what the candidate actually did..." data-call-field="notes" data-cand="' + esc(sel.id) + '">' + esc(notes) + '</textarea>' +
        '<div class="row gap">' +
          '<button class="btn primary" data-action="copy-sheet">Copy call sheet</button>' +
          '<button class="btn" data-action="download-sheet">Download .txt</button>' +
          '<button class="btn ghost" data-action="reset-questions">Reset draft questions</button>' +
        '</div>' +
      '</div>' +
    '</div>' +
    '<div class="row gap end">' +
      '<button class="btn ghost" data-action="go" data-step="3">&larr; Back to resume screen</button>' +
      '<button class="btn primary" data-action="go" data-step="5">See decisions &amp; 50% target &rarr;</button>' +
    '</div>';
}

function buildCallSheetText() {
  var sc = state.scorecard;
  var sel = findCandidateById(state.selectedCandidate);
  if (!sel || !sc) return '';
  var ev = evaluateCandidate(sc, sel);
  var lines = [];
  lines.push('QUALITY CALL PITCH SHEET (draft)');
  lines.push('Role: ' + sc.title);
  lines.push('Candidate: ' + sel.name + ' | ' + sel.exp + ' yrs | ' + sel.location + ' | Notice ' + sel.noticeDays + ' days | Expected Rs ' + sel.expectedLpa + ' LPA');
  lines.push('Fit (draft): ' + ev.fitLabel + ' | Must-have ' + ev.mustCount + '/' + ev.mustTotal);
  lines.push('');
  lines.push('RESUME PROOF');
  ev.mustMatched.forEach(function (m) { lines.push('- ' + m.skill + ': "' + m.evidence + '"'); });
  if (ev.mustMissing.length) lines.push('- Not found in resume: ' + ev.mustMissing.join(', '));
  if (ev.flags.length) {
    lines.push('');
    lines.push('TO CONFIRM');
    ev.flags.forEach(function (f) { lines.push('- ' + f.text); });
  }
  lines.push('');
  lines.push('SCREENING QUESTIONS');
  var qs = (state.questions[sel.id] || '').split('\n').map(function (s) { return s.trim(); }).filter(Boolean);
  qs.forEach(function (q, i) { lines.push((i + 1) + '. ' + q); });
  var notes = (state.callNotes[sel.id] || '').trim();
  if (notes) {
    lines.push('');
    lines.push('CALL NOTES');
    lines.push(notes);
  }
  lines.push('');
  lines.push('Draft prepared by Shortlist Copilot (rule-based demo). Recruiter edits and decides.');
  return lines.join('\n');
}

/* ---------- step 5 ---------- */

function stageMapHtml() {
  var helperRows = STAGES.filter(function (s) { return s.n <= 5; }).map(function (s) {
    var tag = s.tag === 'helper' ? '<span class="stage-tag tag-helper">helper drafts</span>' :
      (s.tag === 'human' ? '<span class="stage-tag tag-human">recruiter decides</span>' : '<span class="stage-tag tag-none">not changed</span>');
    return '<div class="stage-row ' + (s.tag === 'helper' ? 'is-helper' : (s.tag === 'human' ? 'is-human' : 'is-none')) + '">' +
      '<span class="stage-num">' + s.n + '</span>' +
      '<div class="stage-main"><div class="stage-name">' + esc(s.name) + ' ' + tag + '</div>' +
      '<div class="stage-text">' + esc(s.text) + '</div></div></div>';
  }).join('');
  var rest = STAGES.filter(function (s) { return s.n > 5; }).map(function (s) { return s.n + '. ' + s.name; }).join(' &middot; ');
  return '<div class="stage-map">' + helperRows + '</div>' +
    '<p class="small muted rest-line"><b>Not changed by this prototype:</b> ' + rest + '.</p>';
}

function decisionsTableHtml() {
  var cands = currentCandidates();
  if (!state.approved) {
    return '<p class="small muted">No screening yet. Approve a scorecard and mark decisions on the resume screen, then they will show here.</p>' +
      '<button class="btn ghost" data-action="go" data-step="1">Start from step 1</button>';
  }
  var counts = countDecisions(cands, state.decisions);
  var rows = cands.map(function (c) {
    var ev = evaluateCandidate(state.scorecard, c);
    var d = state.decisions[c.id];
    var dBadge = d === 'shortlist' ? '<span class="badge ok">Shortlist</span>' :
      (d === 'hold' ? '<span class="badge warn">Hold</span>' :
        (d === 'reject' ? '<span class="badge bad">Reject</span>' : '<span class="badge plain">Not marked</span>'));
    return '<tr><td><b>' + esc(c.name) + '</b>' + (c.custom ? ' <span class="badge plain">added by you</span>' : '') + '</td><td>' + fitBadge(ev) + '</td><td>' + dBadge + '</td>' +
      '<td><button class="linkbtn" data-action="call-sheet" data-cand="' + esc(c.id) + '">Call sheet &rarr;</button></td></tr>';
  }).join('');

  return '' +
    '<div class="counts big-counts">' +
      '<span class="count c-short">Shortlist <b>' + counts.shortlist + '</b></span>' +
      '<span class="count c-hold">Hold <b>' + counts.hold + '</b></span>' +
      '<span class="count c-reject">Reject <b>' + counts.reject + '</b></span>' +
      '<span class="count">Undecided <b>' + counts.undecided + '</b></span>' +
    '</div>' +
    '<table class="dec-table"><thead><tr><th>Candidate</th><th>Draft fit</th><th>Your decision</th><th></th></tr></thead><tbody>' + rows + '</tbody></table>' +
    '<p class="small muted">Pilot log only. The official shortlist / hold / reject decision stays in Saarthi 360; this demo does not write to it.</p>' +
    '<div class="row gap export-row">' +
      '<button class="btn primary" data-action="download-report">Download full report (.md)</button>' +
      '<button class="btn" data-action="download-csv">Download decisions (.csv)</button>' +
    '</div>';
}

function impactRows() {
  var imp = state.impact;
  var row = function (label, keyManual, keyTool, suffixM, suffixT) {
    return '<tr>' +
      '<td>' + label + '</td>' +
      '<td><input class="input num" type="number" min="0" step="1" data-impact="' + keyManual + '" value="' + esc(imp[keyManual]) + '"> <span class="unit">' + suffixM + '</span></td>' +
      '<td><input class="input num" type="number" min="0" step="1" data-impact="' + keyTool + '" value="' + esc(imp[keyTool]) + '"> <span class="unit">' + suffixT + '</span></td>' +
      '</tr>';
  };
  return '' +
    '<p class="hint demo-note" id="sampleCountNoteCalc">Demo has 6 sample resumes per role; calculator default 30 is editable.</p>' +
    '<div class="impact-top">' +
      '<label class="lbl inline" for="impResumes">Resumes per role</label>' +
      '<input class="input num" id="impResumes" type="number" min="0" step="1" data-impact="resumes" value="' + esc(imp.resumes) + '">' +
    '</div>' +
    '<table class="impact-table">' +
      '<thead><tr><th>First-pass step (one role)</th><th>Now: manual</th><th>With helper (goal)</th></tr></thead>' +
      '<tbody>' +
        row('Read JD + make the scorecard', 'manualSetup', 'toolSetup', 'min', 'min') +
        row('Screen each resume', 'manualPerResume', 'toolPerResume', 'min / resume', 'min / resume') +
        row('Draft Quality Call Pitch questions', 'manualCall', 'toolCall', 'min', 'min') +
      '</tbody>' +
    '</table>' +
    '<div class="impact-out" id="impactOut">' +
      '<div class="imp-nums">' +
        '<div class="imp-num"><span class="mini-label">Now: manual estimate</span><b id="impManual">-</b></div>' +
        '<div class="imp-arrow">&rarr;</div>' +
        '<div class="imp-num"><span class="mini-label">With helper</span><b id="impTool">-</b></div>' +
        '<div class="imp-arrow">=</div>' +
        '<div class="imp-num good"><span class="mini-label">Time saved</span><b id="impSaved">-</b><span id="impPct" class="imp-pct"></span></div>' +
      '</div>' +
      '<div class="bar-wrap">' +
        '<div class="bar-label"><span>Now</span><span id="impBarManualPct">100%</span></div>' +
        '<div class="bar"><div class="bar-fill bar-now" id="impBarManual" style="width:100%"></div></div>' +
        '<div class="bar-label"><span>With helper</span><span id="impBarToolPct"></span></div>' +
        '<div class="bar"><div class="bar-fill bar-tool" id="impBarTool"></div></div>' +
      '</div>' +
      '<div class="row between wrap">' +
        '<span id="impVerdict" class="verdict"></span>' +
        '<button class="btn ghost small-btn" data-action="reset-impact">Reset example numbers</button>' +
      '</div>' +
      '<p class="small muted no-margin"><b>Planning example only.</b> The default minutes are guesses to show the maths, not measured results. Week 1 of the pilot records real timings; the 50% is a target to test, not a promise.</p>' +
    '</div>';
}

function renderStep5() {
  var weeks = PILOT_WEEKS.map(function (w) {
    return '<div class="week-card"><span class="week-tag">' + esc(w.week) + '</span><h4>' + esc(w.title) + '</h4><p>' + esc(w.text) + '</p></div>';
  }).join('');

  return '' +
    '<section class="step-head">' +
      '<div>' +
        '<span class="kicker">Step 5 of 5</span>' +
        '<h2>Decisions &amp; the 50% target</h2>' +
        '<p class="lead">Where the helper touches the hiring flow, and the maths behind the pilot target.</p>' +
      '</div>' +
      '<div class="note-sticky warn-sticky">50% = target for the first pass<br>to test in the pilot</div>' +
    '</section>' +

    '<div class="card">' +
      '<div class="card-head-row"><h3 class="card-title">1. Your decisions (pilot log)</h3><span class="badge plain">' + esc(state.scorecard ? state.scorecard.title : 'no scorecard') + '</span></div>' +
      decisionsTableHtml() +
    '</div>' +

    '<div class="grid-2 top-gap">' +
      '<div class="card">' +
        '<h3 class="card-title">2. Where the first pass gets shorter</h3>' +
        stageMapHtml() +
      '</div>' +
      '<div class="card soft">' +
        '<div class="note-sticky small-sticky no-tilt">scope of the 50%</div>' +
        '<h3 class="card-title">Only the first pass is counted</h3>' +
        '<p class="small">The target covers the manual work from <b>requirement to first shortlist</b>:</p>' +
        '<ul class="plain-list tight">' +
          '<li>JD &rarr; role scorecard</li>' +
          '<li>Reading every resume &rarr; checking an evidence table</li>' +
          '<li>Thinking of call questions &rarr; editing a draft call sheet</li>' +
        '</ul>' +
        '<p class="small"><b>Not counted / not changed:</b> sourcing, interview panels, BGV, offer, onboarding, analytics, salary negotiation and the final shortlist decision.</p>' +
        '<p class="small"><b>Same recruiter, same decision.</b> Saarthi 360 stays the place where the official decision lives.</p>' +
      '</div>' +
    '</div>' +

    '<div class="card top-gap">' +
      '<div class="card-head-row"><h3 class="card-title">3. First-pass effort calculator</h3><span class="badge warn">Target: up to 50% less manual time</span></div>' +
      impactRows() +
    '</div>' +

    '<h3 class="section-title">4. How the 50% gets tested</h3>' +
    '<div class="week-grid">' + weeks + '</div>' +

    '<div class="row between top-gap">' +
      '<button class="btn ghost" data-action="reset-demo">Reset whole demo</button>' +
      '<button class="btn primary" data-action="go" data-step="3">&larr; Back to resume screen</button>' +
    '</div>';
}

function updateImpactUI() {
  var out = computeImpact(state.impact);
  var setText = function (id, txt) { var el = byId(id); if (el) el.textContent = txt; };
  setText('impManual', fmtMin(out.manualTotal));
  setText('impTool', fmtMin(out.toolTotal));
  setText('impSaved', out.saved > 0 ? fmtMin(out.saved) : '0 min');
  setText('impPct', out.saved > 0 ? '(' + out.pct.toFixed(1) + '% less)' : '');
  setText('impBarManualPct', '100%');

  var ratio = out.manualTotal > 0 ? Math.max(0, Math.min(100, (out.toolTotal / out.manualTotal) * 100)) : 0;
  var toolBar = byId('impBarTool');
  if (toolBar) toolBar.style.width = ratio + '%';
  setText('impBarToolPct', Math.round(ratio) + '% of manual');

  var v = byId('impVerdict');
  if (v) {
    v.className = 'verdict';
    if (out.saved <= 0) {
      v.classList.add('bad');
      v.textContent = 'No saving with these numbers - adjust the estimates.';
    } else if (out.meetsTarget) {
      v.classList.add('ok');
      v.textContent = 'With these example numbers: ' + out.pct.toFixed(1) + '% less manual time - meets the 50% pilot target.';
    } else {
      v.classList.add('warn');
      v.textContent = 'With these example numbers: ' + out.pct.toFixed(1) + '% less - below the 50% target.';
    }
  }
}

/* ---------- events ---------- */

document.addEventListener('click', function (e) {
  var btn = e.target.closest ? e.target.closest('[data-action]') : null;
  if (!btn) return;
  var action = btn.getAttribute('data-action');

  if (action === 'go') {
    go(parseInt(btn.getAttribute('data-step'), 10));
    return;
  }

  if (action === 'use-example-jd') {
    state.roleId = 'custom';
    state.customJd = EXAMPLE_JD_TEXT;
    state.jdText = EXAMPLE_JD_TEXT;
    render(true);
    toast('Example JD inserted - click Build my scorecard.');
    return;
  }

  if (action === 'build-scorecard') {
    var jd = byId('jdInput') ? byId('jdInput').value : state.jdText;
    state.jdText = jd;
    if (state.roleId === 'custom') state.customJd = jd;
    var sc = buildScorecard(jd);
    var msg = byId('step1Msg');
    if (!jd.trim()) {
      if (msg) msg.textContent = 'Paste a JD or pick a sample role first.';
      return;
    }
    if (!sc.must.length) {
      if (msg) msg.textContent = 'Could not find must-have skills. Add a line like "Must-have: communication, MS Excel" and try again.';
      return;
    }
    state.scorecard = sc;
    state.approved = false;
    state.approvedPick = null;
    state.resumeSetId = state.roleId === 'custom' ? state.resumeSetId : state.roleId;
    state.decisions = {};
    state.questions = {};
    state.callNotes = {};
    state.selectedCandidate = null;
    go(2);
    return;
  }

  if (action === 'edit-scorecard') {
    state.approved = false;
    render(false);
    return;
  }

  if (action === 'approve-scorecard') {
    var next = readScorecardForm();
    var msg2 = byId('step2Msg');
    if (!next.must.length) {
      if (msg2) msg2.textContent = 'Add at least one must-have skill.';
      return;
    }
    if (next.expMax < next.expMin) {
      if (msg2) msg2.textContent = 'Experience max should be the same or higher than min.';
      return;
    }
    var nextPick = scorecardPick(next);
    var changed = state.approvedPick !== null ? (state.approvedPick !== nextPick) : hasCallWork();
    state.scorecard = next;
    state.approved = true;
    state.approvedPick = nextPick;
    if (changed) {
      state.decisions = {};
      state.questions = {};
      state.callNotes = {};
      state.selectedCandidate = null;
    }
    toast(changed ? 'Scorecard approved. Decisions reset for the updated scorecard.' : 'Scorecard approved.');
    go(3);
    return;
  }

  if (action === 'decide') {
    var cid = btn.getAttribute('data-cand');
    var dec = btn.getAttribute('data-decision');
    if (state.decisions[cid] === dec) delete state.decisions[cid];
    else state.decisions[cid] = dec;
    render(false);
    return;
  }

  if (action === 'call-sheet') {
    state.selectedCandidate = btn.getAttribute('data-cand');
    go(4);
    return;
  }

  if (action === 'reset-questions') {
    var sel = findCandidateById(state.selectedCandidate);
    if (sel && state.scorecard) {
      var ev = evaluateCandidate(state.scorecard, sel);
      state.questions[sel.id] = generateQuestions(state.scorecard, sel, ev).join('\n');
      render(false);
      toast('Draft questions restored.');
    }
    return;
  }

  if (action === 'copy-sheet') {
    var text = buildCallSheetText();
    var done = function () { toast('Call sheet copied to clipboard.'); };
    var fail = function () { toast('Could not copy automatically. Press Ctrl+A in each box to copy manually, or use Download .txt for the complete sheet.'); };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, fail);
    } else {
      fail();
    }
    return;
  }

  if (action === 'reset-impact') {
    state.impact = defaultImpact();
    render(false);
    toast('Example numbers restored.');
    return;
  }

  if (action === 'reset-demo') {
    state.impact = defaultImpact();
    state.step = 1;
    state.decisions = {};
    state.questions = {};
    state.callNotes = {};
    state.selectedCandidate = null;
    state.customJd = '';
    state.extraCandidates = {};
    state.showAddResume = false;
    try { window.localStorage.removeItem(STORAGE_KEY); } catch (e) { }
    loadRole('hr-recruiter');
    render(true);
    toast('Demo reset - added resumes and saved data cleared.');
    return;
  }

  if (action === 'toggle-add-resume') {
    state.showAddResume = !state.showAddResume;
    render(false);
    if (state.showAddResume) {
      var nameEl = byId('newCandName');
      if (nameEl) {
        try { nameEl.focus(); } catch (e) { }
      }
    }
    return;
  }

  if (action === 'cancel-custom-resume') {
    state.showAddResume = false;
    render(false);
    return;
  }

  if (action === 'save-custom-resume') {
    var built = buildCustomCandidate({
      name: readText('newCandName'),
      exp: readText('newCandExp'),
      location: readText('newCandLocation'),
      noticeDays: readText('newCandNotice'),
      expectedLpa: readText('newCandExpected'),
      summary: readText('newCandSummary')
    }, 'custom-' + Date.now().toString(36) + '-' + Math.floor(Math.random() * 1000));
    var addMsg = byId('addResumeMsg');
    if (!built.ok) {
      if (addMsg) addMsg.textContent = built.errors.join(' ');
      return;
    }
    ensureExtraList().push(built.candidate);
    state.showAddResume = false;
    render(false);
    toast('Resume added and screened against the approved scorecard.');
    var newCard = byId('cand-' + built.candidate.id);
    if (newCard && newCard.scrollIntoView) {
      try { newCard.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (e) { }
    }
    return;
  }

  if (action === 'remove-candidate') {
    var removeId = btn.getAttribute('data-cand');
    var list = ensureExtraList();
    var before = list.length;
    state.extraCandidates[state.resumeSetId] = list.filter(function (c) { return c.id !== removeId; });
    if (state.extraCandidates[state.resumeSetId].length !== before) {
      delete state.decisions[removeId];
      delete state.questions[removeId];
      delete state.callNotes[removeId];
      if (state.selectedCandidate === removeId) state.selectedCandidate = null;
      render(false);
      toast('Added resume removed.');
    }
    return;
  }

  if (action === 'download-sheet') {
    var sheetText = buildCallSheetText();
    if (!sheetText) { toast('Nothing to download yet.'); return; }
    var selForFile = findCandidateById(state.selectedCandidate);
    var sheetName = 'call-sheet-' + safeFileSlug(state.scorecard ? state.scorecard.title : 'role') + '-' + safeFileSlug(selForFile ? selForFile.name : 'candidate') + '.txt';
    downloadText(sheetName, sheetText + '\n', 'text/plain;charset=utf-8');
    toast('Call sheet downloaded (.txt).');
    return;
  }

  if (action === 'download-report') {
    if (!state.scorecard) { toast('No scorecard to report yet.'); return; }
    var reportText = buildReportText(state.scorecard, currentCandidates(), state.decisions, state.questions, state.callNotes, state.impact, new Date().toLocaleString());
    var reportName = 'shortlist-copilot-report-' + safeFileSlug(state.scorecard.title) + '.md';
    downloadText(reportName, reportText + '\n', 'text/markdown;charset=utf-8');
    toast('Screening report downloaded (.md).');
    return;
  }

  if (action === 'download-csv') {
    if (!state.scorecard) { toast('No scorecard to export yet.'); return; }
    var csvText = buildDecisionsCsv(state.scorecard, currentCandidates(), state.decisions);
    var csvName = 'shortlist-copilot-decisions-' + safeFileSlug(state.scorecard.title) + '.csv';
    downloadText(csvName, '\uFEFF' + csvText, 'text/csv;charset=utf-8');
    toast('Decisions downloaded (.csv).');
    return;
  }
});

document.addEventListener('input', function (e) {
  var t = e.target;
  if (!t) return;

  if (t.id === 'jdInput') {
    state.jdText = t.value;
    if (state.roleId === 'custom') {
      state.customJd = t.value;
    } else {
      var role = getRole(state.roleId);
      if (role && t.value !== role.jd) {
        state.roleId = 'custom';
        state.customJd = t.value;
        var sel = byId('roleSelect');
        if (sel) sel.value = 'custom';
      }
    }
    scheduleSave();
    return;
  }

  if (t.getAttribute && t.getAttribute('data-sc-field')) {
    var field = t.getAttribute('data-sc-field');
    if (state.scorecard) {
      if (field === 'must' || field === 'good') {
        state.scorecard[field] = parseSkills(t.value);
      } else if (field === 'expMin' || field === 'expMax' || field === 'budgetLpa' || field === 'noticeDays') {
        var rawNum = t.value === '' ? NaN : parseFloat(t.value);
        state.scorecard[field] = isNaN(rawNum) ? '' : rawNum;
      } else {
        state.scorecard[field] = t.value;
      }
      scheduleSave();
    }
    return;
  }

  if (t.getAttribute && t.getAttribute('data-call-field')) {
    var cid = t.getAttribute('data-cand');
    if (t.getAttribute('data-call-field') === 'questions') state.questions[cid] = t.value;
    else state.callNotes[cid] = t.value;
    scheduleSave();
    return;
  }

  if (t.getAttribute && t.getAttribute('data-impact')) {
    state.impact[t.getAttribute('data-impact')] = t.value;
    updateImpactUI();
    scheduleSave();
  }
});

document.addEventListener('change', function (e) {
  var t = e.target;
  if (!t) return;

  if (t.id === 'roleSelect') {
    var val = t.value;
    if (val === state.roleId) return;
    var hasWork = !!state.scorecard || hasCallWork();
    if (hasWork && !window.confirm("Switch sample role? This clears the current role's scorecard, decisions, call-sheet questions and notes. Added resumes are kept.")) {
      t.value = state.roleId;
      return;
    }
    loadRole(val);
    render(true);
    return;
  }

  if (t.id === 'resumeSetSelect') {
    state.resumeSetId = t.value;
    state.selectedCandidate = null;
    state.showAddResume = false;
    render(false);
    return;
  }

  if (t.id === 'callCandSelect') {
    state.selectedCandidate = t.value;
    render(false);
    return;
  }
});

document.addEventListener('DOMContentLoaded', function () {
  var usedPreset = loadFromQuery();
  var restored = false;
  if (!usedPreset) restored = loadSavedState();
  render(true);
  if (restored) toast('Your last session was restored from this browser.');
});
