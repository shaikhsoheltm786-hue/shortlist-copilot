/* Shortlist Copilot prototype - pure logic.
   This is a rule-based demo, not an AI model. It reads the sample JDs and resumes
   with simple keyword rules so the whole flow can be tried offline. */

function escapeRegExp(s) {
  return String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function matchesPhrase(text, phrase) {
  if (!text || !phrase) return false;
  var p = String(phrase).toLowerCase().trim();
  if (!p) return false;
  var stem = p.charAt(p.length - 1) === '*';
  if (stem) p = p.slice(0, -1);
  var first = p.charAt(0);
  var last = p.charAt(p.length - 1);
  var src = (/\w/.test(first) ? '\\b' : '') + escapeRegExp(p);
  if (!stem && /\w/.test(last)) src += '\\b';
  try {
    return new RegExp(src, 'i').test(text);
  } catch (e) {
    return String(text).toLowerCase().indexOf(p) !== -1;
  }
}

function normSkill(raw) {
  var k = String(raw || '').toLowerCase().replace(/\s+/g, ' ').trim();
  if (!k) return '';
  if (SKILL_ALIASES[k]) return SKILL_ALIASES[k];
  return k.replace(/\b\w/g, function (c) { return c.toUpperCase(); });
}

function parseSkills(text) {
  var seen = {};
  var out = [];
  String(text || '').split(/[,;\n]/).forEach(function (part) {
    var s = normSkill(part);
    if (s && !seen[s.toLowerCase()]) {
      seen[s.toLowerCase()] = true;
      out.push(s);
    }
  });
  return out;
}

function getPatterns(skill) {
  var key = String(skill || '').toLowerCase().trim();
  return SKILL_PATTERNS[key] || [key];
}

function splitSentences(text) {
  return String(text || '')
    .replace(/([.!?])\s+/g, '$1\n')
    .split('\n')
    .map(function (s) { return s.trim(); })
    .filter(Boolean);
}

function findEvidence(summary, skill) {
  var sentences = splitSentences(summary);
  var patterns = getPatterns(skill);
  for (var i = 0; i < sentences.length; i++) {
    for (var j = 0; j < patterns.length; j++) {
      if (matchesPhrase(sentences[i], patterns[j])) {
        return { matched: true, evidence: sentences[i], pattern: patterns[j] };
      }
    }
  }
  return { matched: false, evidence: null, pattern: null };
}

/* Turn a pasted JD into a first-draft scorecard. The recruiter edits it in step 2. */
function buildScorecard(jdText) {
  var text = String(jdText || '');
  var lines = text.split(/\r?\n/).map(function (l) { return l.trim(); }).filter(Boolean);

  var title = '';
  var m = text.match(/role\s*[:\-]\s*([^\n]+)/i);
  if (m) title = m[1].trim();
  if (!title) title = lines[0] || 'Untitled role';

  var location = '';
  m = text.match(/location\s*[:\-]\s*([^\n]+)/i);
  if (m) location = m[1].trim().replace(/\.$/, '');

  var expMin = 0;
  var expMax = 5;
  m = text.match(/(\d+(?:\.\d+)?)\s*(?:-|to)\s*(\d+(?:\.\d+)?)\s*(?:years?|yrs?)/i);
  if (m) {
    expMin = parseFloat(m[1]);
    expMax = parseFloat(m[2]);
  } else {
    m = text.match(/(\d+)\s*\+?\s*(?:years?|yrs?)/i);
    if (m) {
      expMin = parseFloat(m[1]);
      expMax = expMin + 2;
    }
  }

  var budget = null;
  m = text.match(/(?:up\s*to|budget|salary|ctc)[^0-9\n]{0,30}(?:rs\.?|inr)?\s*([\d.]+)\s*(?:lpa|lakhs?|lac)/i);
  if (!m) m = text.match(/(?:rs\.?|inr)?\s*([\d.]+)\s*(?:lpa|lakhs?|lac)/i);
  if (m) budget = parseFloat(m[1]);

  var notice = null;
  m = text.match(/notice[^0-9\n]{0,25}(\d+)\s*days?/i);
  if (m) notice = parseInt(m[1], 10);
  else if (/immediate\s+join|immediate\s+joining|immediately/i.test(text)) notice = 0;

  var must = [];
  var good = [];
  m = text.match(/must[-\s]?have\s*[:\-]\s*([^\n]+)/i);
  if (m) must = parseSkills(m[1]);
  m = text.match(/good[-\s]?to[-\s]?have\s*[:\-]\s*([^\n]+)/i);
  if (m) good = parseSkills(m[1]);

  if (!must.length) {
    var canonical = [];
    Object.keys(SKILL_PATTERNS).forEach(function (key) {
      var skills = getPatterns(key);
      // Use the first pattern group to decide if the skill is mentioned anywhere.
      var mentioned = false;
      for (var i = 0; i < skills.length; i++) {
        if (matchesPhrase(text, skills[i])) { mentioned = true; break; }
      }
      if (mentioned) canonical.push(key);
    });
    // Keep display names from the alias table where we have one.
    var seen = {};
    canonical.forEach(function (key) {
      var display = key.replace(/\b\w/g, function (c) { return c.toUpperCase(); });
      Object.keys(SKILL_ALIASES).forEach(function (alias) {
        if (SKILL_ALIASES[alias].toLowerCase() === key) {
          display = SKILL_ALIASES[alias];
          if (seen[display.toLowerCase()]) return;
        }
      });
      if (!seen[display.toLowerCase()]) {
        seen[display.toLowerCase()] = true;
        must.push(display);
      }
    });
    must = must.slice(0, 6);
  }

  // Remove duplicates and overlap between the two lists.
  var clean = function (arr) {
    var seen = {};
    return arr.filter(function (s) {
      var k = s.toLowerCase();
      if (seen[k]) return false;
      seen[k] = true;
      return true;
    });
  };
  must = clean(must);
  good = clean(good).filter(function (g) {
    return !must.some(function (m2) { return m2.toLowerCase() === g.toLowerCase(); });
  });

  return {
    title: title,
    location: location,
    expMin: expMin,
    expMax: expMax,
    budgetLpa: budget === null || isNaN(budget) ? '' : budget,
    noticeDays: notice === null || isNaN(notice) ? '' : notice,
    must: must,
    good: good,
    raw: text
  };
}

/* Screen one resume against an approved scorecard, with evidence for every match. */
function evaluateCandidate(sc, cand) {
  var mustMatched = [];
  var mustMissing = [];
  var goodMatched = [];
  var goodMissing = [];

  (sc.must || []).forEach(function (skill) {
    var ev = findEvidence(cand.summary, skill);
    if (ev.matched) mustMatched.push({ skill: skill, evidence: ev.evidence });
    else mustMissing.push(skill);
  });
  (sc.good || []).forEach(function (skill) {
    var ev = findEvidence(cand.summary, skill);
    if (ev.matched) goodMatched.push({ skill: skill, evidence: ev.evidence });
    else goodMissing.push(skill);
  });

  var flags = [];
  var loc = String(sc.location || '').trim().toLowerCase();
  var candLoc = String(cand.location || '').trim();
  var locationState = 'ok';

  if (loc) {
    if (candLoc.toLowerCase() === loc || candLoc.toLowerCase().indexOf(loc) !== -1) {
      locationState = 'ok';
    } else {
      var summaryLower = String(cand.summary || '').toLowerCase();
      var reloc = new RegExp('(relocat|shift|move|open to)[^.]{0,30}' + escapeRegExp(loc), 'i').test(summaryLower);
      locationState = reloc ? 'relocate' : 'other';
      if (locationState === 'relocate') {
        flags.push({
          type: 'location',
          text: 'Location: ' + candLoc + ' (willing to relocate)',
          question: 'This role is in ' + sc.location + '. How will you manage the move or commute?'
        });
      } else {
        flags.push({
          type: 'location',
          text: 'Location: ' + candLoc + ' (role is in ' + sc.location + ')',
          question: 'This role is in ' + sc.location + ', but your resume shows ' + candLoc + '. Are you willing to relocate or travel?'
        });
      }
    }
  }

  if (typeof sc.expMin === 'number' && !isNaN(sc.expMin) && cand.exp < sc.expMin) {
    flags.push({
      type: 'experience',
      text: 'Experience: ' + cand.exp + ' yrs (role asks ' + sc.expMin + '-' + sc.expMax + ' yrs)',
      question: 'This role asks for ' + sc.expMin + '-' + sc.expMax + ' years. What relevant work can you show?'
    });
  } else if (typeof sc.expMax === 'number' && !isNaN(sc.expMax) && cand.exp > sc.expMax) {
    flags.push({
      type: 'experience',
      text: 'Experience: ' + cand.exp + ' yrs (role asks ' + sc.expMin + '-' + sc.expMax + ' yrs)',
      question: 'You have ' + cand.exp + ' years of experience and this role is for ' + sc.expMin + '-' + sc.expMax + ' years. Why does this role interest you?'
    });
  }

  if (sc.noticeDays !== '' && sc.noticeDays !== null && typeof sc.noticeDays === 'number' && cand.noticeDays > sc.noticeDays) {
    flags.push({
      type: 'notice',
      text: 'Notice: ' + cand.noticeDays + ' days (role prefers ' + sc.noticeDays + ' days or less)',
      question: 'Your notice period is ' + cand.noticeDays + ' days; this role prefers ' + sc.noticeDays + ' days or less. Is an earlier start possible?'
    });
  }

  if (sc.budgetLpa !== '' && sc.budgetLpa !== null && typeof sc.budgetLpa === 'number' && cand.expectedLpa > sc.budgetLpa) {
    flags.push({
      type: 'budget',
      text: 'Expected pay: Rs ' + cand.expectedLpa + ' LPA (budget: up to Rs ' + sc.budgetLpa + ' LPA)',
      question: 'Your expected salary is Rs ' + cand.expectedLpa + ' LPA and the budget is up to Rs ' + sc.budgetLpa + ' LPA. Is that workable?'
    });
  }

  var totalMust = (sc.must || []).length;
  var missing = mustMissing.length;
  var flagCount = flags.length;
  var fit;

  if (totalMust === 0) fit = 'gap';
  else if (missing === 0 && flagCount === 0) fit = 'strong';
  else if (missing <= 1 && flagCount <= 2) fit = 'call';
  else fit = 'gap';

  return {
    mustMatched: mustMatched,
    mustMissing: mustMissing,
    goodMatched: goodMatched,
    goodMissing: goodMissing,
    flags: flags,
    locationState: locationState,
    mustCount: mustMatched.length,
    mustTotal: totalMust,
    goodCount: goodMatched.length,
    goodTotal: (sc.good || []).length,
    fit: fit,
    fitLabel: fit === 'strong' ? 'Strong fit - call' : (fit === 'call' ? 'Worth a call' : 'Gap - likely no')
  };
}

/* Five editable Quality Call Pitch questions, built from gaps + flags + proof. */
function generateQuestions(sc, cand, ev) {
  var qs = [];
  var focus = ev.mustMatched.slice(0, 2).map(function (m) { return m.skill; });

  if (focus.length >= 2) {
    qs.push('Walk me through your ' + focus[0] + ' and ' + focus[1] + ' work in your last role.');
  } else if (focus.length === 1) {
    qs.push('Tell me how you used ' + focus[0] + ' in your last role.');
  } else {
    qs.push('What experience do you have that fits this ' + sc.title + ' role?');
  }

  ev.mustMissing.forEach(function (skill) {
    if (qs.length < 3) qs.push('Your resume does not show ' + skill + '. Have you done it? Share one real example.');
  });
  ev.flags.forEach(function (flag) {
    if (qs.length < 3) qs.push(flag.question);
  });
  ev.goodMissing.forEach(function (skill) {
    if (qs.length < 3) qs.push('Do you have any experience with ' + skill + '?');
  });
  if (qs.length < 3 && ev.mustMatched[0] && ev.mustMatched[0].evidence) {
    qs.push('Your resume says: "' + ev.mustMatched[0].evidence + '" Can you tell me exactly what you did?');
  }

  var fillers = [
    'What are you looking for in your next role?',
    'Tell me about a time you handled a difficult situation at work.',
    'What do you know about this role and why does it interest you?'
  ];
  while (qs.length < 3) qs.push(fillers.shift());

  if (sc.budgetLpa !== '' && sc.budgetLpa !== null) {
    qs.push('What is your current and expected salary? (Budget: up to Rs ' + sc.budgetLpa + ' LPA)');
  } else {
    qs.push('What is your current and expected salary?');
  }
  if (sc.location) {
    qs.push('When can you join? Are you comfortable with the ' + sc.location + ' location?');
  } else {
    qs.push('When can you join?');
  }
  return qs.slice(0, 5);
}

/* Planning calculator for the 50% target. Defaults are example assumptions, not measured data. */
function computeImpact(inp) {
  var n = function (v) { var x = parseFloat(v); return isNaN(x) || x < 0 ? 0 : x; };
  var resumes = n(inp.resumes);
  var manual = resumes * n(inp.manualPerResume) + n(inp.manualSetup) + n(inp.manualCall);
  var tool = resumes * n(inp.toolPerResume) + n(inp.toolSetup) + n(inp.toolCall);
  var saved = manual - tool;
  var pct = manual > 0 ? (saved / manual) * 100 : 0;
  return {
    manualTotal: manual,
    toolTotal: tool,
    saved: saved,
    pct: pct,
    meetsTarget: pct >= 50
  };
}

function countDecisions(candidates, decisions) {
  var out = { shortlist: 0, hold: 0, reject: 0, undecided: 0 };
  candidates.forEach(function (c) {
    var d = decisions[c.id];
    if (d === 'shortlist' || d === 'hold' || d === 'reject') out[d] += 1;
    else out.undecided += 1;
  });
  return out;
}

/* ---------- app-level helpers: custom resume + exports ---------- */

function safeFileSlug(text) {
  var s = String(text || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  return s.slice(0, 48) || 'shortlist-copilot';
}

function formatMinutes(m) {
  var r = Math.round(parseFloat(m) || 0);
  if (r >= 60) {
    var h = Math.floor(r / 60);
    var mm = r % 60;
    return h + ' h' + (mm ? ' ' + mm + ' min' : '');
  }
  return r + ' min';
}

/* Validate and normalise a resume sample typed/pasted by the user. */
function buildCustomCandidate(input, id) {
  var data = input || {};
  var errors = [];
  var name = String(data.name || '').trim();
  var location = String(data.location || '').trim();
  var summary = String(data.summary || '').trim();

  if (!name) errors.push('Candidate name is required.');
  if (!location) errors.push('Location is required.');
  if (summary.length < 20) errors.push('Resume text must be at least 20 characters.');

  function readNumber(v, label, min) {
    if (v === '' || v === null || v === undefined) {
      errors.push(label + ' is required.');
      return null;
    }
    var n = parseFloat(v);
    if (isNaN(n) || !isFinite(n)) {
      errors.push(label + ' must be a number.');
      return null;
    }
    if (n < min) {
      errors.push(label + ' must be ' + min + ' or more.');
      return null;
    }
    return n;
  }

  var exp = readNumber(data.exp, 'Experience (years)', 0);
  var noticeDays = readNumber(data.noticeDays, 'Notice period (days)', 0);
  var expectedLpa = readNumber(data.expectedLpa, 'Expected pay (Rs LPA)', 0.1);

  if (errors.length) return { ok: false, errors: errors };
  return {
    ok: true,
    candidate: {
      id: id || 'custom-1',
      name: name,
      exp: exp,
      location: location,
      noticeDays: noticeDays,
      expectedLpa: expectedLpa,
      summary: summary,
      custom: true
    }
  };
}

/* Build a shareable/downloadable Markdown report for the whole role. */
function buildReportText(sc, candidates, decisions, questions, callNotes, impact, generatedAt) {
  var role = sc || {};
  var cands = candidates || [];
  var dec = decisions || {};
  var qs = questions || {};
  var notes = callNotes || {};
  var counts = countDecisions(cands, dec);
  var lines = [];

  lines.push('# Shortlist Copilot - screening report');
  if (generatedAt) lines.push('Generated: ' + generatedAt);
  lines.push('');
  lines.push('> Rule-based demo report. Sample or anonymised data only. Not connected to Saarthi 360. The 50% figure is a pilot target, not a measured result.');
  lines.push('');
  lines.push('## Role scorecard');
  lines.push('- Role: ' + (role.title || 'Untitled role'));
  lines.push('- Location: ' + (role.location || 'Not set'));
  lines.push('- Experience: ' + (role.expMin !== undefined ? role.expMin : 0) + ' to ' + (role.expMax !== undefined ? role.expMax : 0) + ' years');
  lines.push('- Budget: ' + (role.budgetLpa === '' || role.budgetLpa === null || role.budgetLpa === undefined ? 'Not set' : 'up to Rs ' + role.budgetLpa + ' LPA'));
  lines.push('- Notice period: ' + (role.noticeDays === '' || role.noticeDays === null || role.noticeDays === undefined ? 'Not set' : role.noticeDays + ' days or less'));
  lines.push('- Must-have: ' + ((role.must || []).join(', ') || 'None'));
  lines.push('- Good-to-have: ' + ((role.good || []).join(', ') || 'None'));
  lines.push('');

  lines.push('## Decisions (pilot log)');
  lines.push('- Shortlist: ' + counts.shortlist);
  lines.push('- Hold: ' + counts.hold);
  lines.push('- Reject: ' + counts.reject);
  lines.push('- Undecided: ' + counts.undecided);
  lines.push('');

  lines.push('## Candidates');
  if (!cands.length) lines.push('No candidates.');
  cands.forEach(function (c, idx) {
    var ev = evaluateCandidate(role, c);
    lines.push('');
    lines.push('### ' + (idx + 1) + '. ' + c.name + (c.custom ? ' (added by you)' : ''));
    lines.push('- Decision: ' + (dec[c.id] || 'Undecided'));
    lines.push('- Draft fit: ' + ev.fitLabel + ' (must-have ' + ev.mustCount + '/' + ev.mustTotal + ')');
    lines.push('- Profile: ' + c.exp + ' yrs exp | ' + (c.location || 'Location not set') + ' | Notice ' + c.noticeDays + ' days | Expected Rs ' + c.expectedLpa + ' LPA');
    lines.push('- Resume proof:');
    if (ev.mustMatched.length) {
      ev.mustMatched.forEach(function (m) { lines.push('  - ' + m.skill + ': "' + m.evidence + '"'); });
    } else {
      lines.push('  - None of the must-have skills found in the resume text.');
    }
    if (ev.mustMissing.length) lines.push('- Not found in resume (confirm in the call): ' + ev.mustMissing.join(', '));
    if (ev.flags.length) {
      lines.push('- To confirm:');
      ev.flags.forEach(function (f) { lines.push('  - ' + f.text); });
    }
    if (ev.goodTotal) {
      lines.push('- Good-to-have: ' + ev.goodCount + '/' + ev.goodTotal + ' found' +
        (ev.goodMatched.length ? ' (' + ev.goodMatched.map(function (g) { return g.skill; }).join(', ') + ')' : ''));
    }
    lines.push('- Draft call questions:');
    var qtext = qs[c.id] !== undefined ? qs[c.id] : generateQuestions(role, c, ev).join('\n');
    var qlist = String(qtext || '').split('\n').map(function (s) { return s.trim(); }).filter(Boolean);
    if (qlist.length) qlist.forEach(function (q, qi) { lines.push('  ' + (qi + 1) + '. ' + q); });
    else lines.push('  - No questions written.');
    var note = String(notes[c.id] || '').trim();
    if (note) {
      lines.push('- Call notes:');
      note.split(/\r?\n/).forEach(function (n) { lines.push('  ' + n); });
    }
  });
  lines.push('');

  var imp = impact || {};
  var out = computeImpact(imp);
  lines.push('## First-pass effort calculator (planning example)');
  lines.push('These default minutes are example assumptions, not measured timings. Week 1 of the pilot records real timings.');
  lines.push('');
  lines.push('| First-pass step (one role) | Now: manual (min) | With helper (min) |');
  lines.push('|---|---:|---:|');
  lines.push('| Read JD + make the scorecard | ' + (imp.manualSetup || 0) + ' | ' + (imp.toolSetup || 0) + ' |');
  lines.push('| Screen each resume (x ' + (imp.resumes || 0) + ' resumes) | ' + (imp.manualPerResume || 0) + ' | ' + (imp.toolPerResume || 0) + ' |');
  lines.push('| Draft Quality Call Pitch questions | ' + (imp.manualCall || 0) + ' | ' + (imp.toolCall || 0) + ' |');
  lines.push('');
  lines.push('- Manual total: ' + out.manualTotal + ' min (' + formatMinutes(out.manualTotal) + ')');
  lines.push('- With helper: ' + out.toolTotal + ' min (' + formatMinutes(out.toolTotal) + ')');
  lines.push('- Time saved: ' + out.saved + ' min (' + out.pct.toFixed(1) + '% less manual time)');
  lines.push('- Against the pilot target: ' + (out.manualTotal <= 0
    ? 'not enough example time to compare yet.'
    : (out.meetsTarget ? 'meets the 50% target with these example numbers (to test, not proven).' : 'below the 50% target with these example numbers.')));
  lines.push('');
  lines.push('---');
  lines.push('Recruiter owns every decision. No auto-reject, no auto-message. The official shortlist stays in Saarthi 360.');
  return lines.join('\n');
}

/* CSV for the pilot decision log (opens in Excel; guards against formula injection). */
function buildDecisionsCsv(sc, candidates, decisions) {
  var dec = decisions || {};
  function cell(v) {
    var s = String(v === null || v === undefined ? '' : v);
    if (/^[=+\-@]/.test(s)) s = "'" + s;
    return '"' + s.replace(/"/g, '""') + '"';
  }
  var lines = ['Candidate,Source,Draft fit,Must-have matched,Decision'];
  (candidates || []).forEach(function (c) {
    var ev = evaluateCandidate(sc, c);
    lines.push([
      cell(c.name),
      cell(c.custom ? 'Added by you' : 'Sample'),
      cell(ev.fitLabel),
      cell(ev.mustCount + '/' + ev.mustTotal),
      cell(dec[c.id] || 'undecided')
    ].join(','));
  });
  return lines.join('\n') + '\n';
}
