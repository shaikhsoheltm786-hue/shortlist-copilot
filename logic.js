/* Shortlist Copilot prototype - pure logic.
   This is a rule-based demo, not an AI model. It reads the sample JDs and resumes
   with simple keyword rules so the whole flow can be tried offline. */

function escapeRegExp(s) {
  return String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function escapeHtml(v) {
  return String(v === null || v === undefined ? '' : v).replace(/[&<>"']/g, function (ch) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
  });
}

function phraseRegex(phrase) {
  var p = String(phrase || '').toLowerCase().trim();
  if (!p) return null;
  var stem = p.charAt(p.length - 1) === '*';
  if (stem) p = p.slice(0, -1);
  if (!p) return null;
  var first = p.charAt(0);
  var last = p.charAt(p.length - 1);
  var src = (/\w/.test(first) ? '\\b' : '') + escapeRegExp(p);
  if (!stem && /\w/.test(last)) src += '\\b';
  try { return new RegExp(src, 'i'); } catch (e) { return null; }
}

function findPhraseIndex(text, phrase) {
  if (!text || !phrase) return -1;
  var re = phraseRegex(phrase);
  if (!re) return -1;
  var m = re.exec(String(text));
  return m ? m.index : -1;
}

function matchesPhrase(text, phrase) {
  if (!text || !phrase) return false;
  var p = String(phrase).toLowerCase().trim();
  if (!p) return false;
  var re = phraseRegex(p);
  if (!re) {
    p = p.replace(/\*$/, '');
    return String(text).toLowerCase().indexOf(p) !== -1;
  }
  return re.test(String(text));
}

function skillDisplay(key) {
  var k = String(key || '').toLowerCase();
  if (typeof SKILL_LABELS !== 'undefined' && SKILL_LABELS[k]) return SKILL_LABELS[k];
  return String(key || '').replace(/\b\w/g, function (c) { return c.toUpperCase(); });
}

function getPatterns(skill) {
  var key = String(skill || '').toLowerCase().trim();
  return SKILL_PATTERNS[key] || [key];
}

/* Find skill keys whose phrases actually occur in a piece of text. Earliest mention first.
   Generic "sales" is dropped when the same words are part of a more specific phrase
   (e.g. "field sales" -> Field sales, not Sales + Field sales). */
function detectMentionedSkills(text) {
  if (!text) return [];
  var matches = [];
  Object.keys(SKILL_PATTERNS).forEach(function (key) {
    var pats = getPatterns(key);
    var best = null;
    for (var i = 0; i < pats.length; i++) {
      var idx = findPhraseIndex(text, pats[i]);
      if (idx !== -1) {
        var len = String(pats[i]).replace(/\*$/, '').length;
        if (!best || idx < best.index || (idx === best.index && len > best.length)) {
          best = { key: key, index: idx, length: len };
        }
      }
    }
    if (best) matches.push(best);
  });
  matches.sort(function (a, b) {
    if (a.index !== b.index) return a.index - b.index;
    if (b.length !== a.length) return b.length - a.length;
    return a.key < b.key ? -1 : (a.key > b.key ? 1 : 0);
  });
  var out = [];
  matches.forEach(function (m) {
    if (m.key === 'sales') {
      var insideSpecific = matches.some(function (o) {
        return o.key !== 'sales' && o.index <= m.index && (o.index + o.length) >= (m.index + m.length);
      });
      if (insideSpecific) return;
    }
    if (out.indexOf(m.key) === -1) out.push(m.key);
  });
  return out;
}

function stripListPrefix(line) {
  return String(line || '').replace(/^\s*(?:[-*•●▪◦–—]+|\d+[.)])\s+/, '').trim();
}

function cleanUnknownSkill(raw) {
  var s = stripListPrefix(raw).replace(/[*_`]/g, '').replace(/\s+/g, ' ').trim();
  s = s.replace(/^(?:strong|good|excellent|great|basic|working|hands-on|proven|solid|effective|sound)\s+/i, '');
  s = s.replace(/^(?:knowledge|proficiency|proficient|experience|exposure|familiarity|ability|command|understanding)\s+(?:in|of|with|to)?\s*/i, '');
  s = s.replace(/^(?:tools?|software|platforms?)\s+(?:like|such as)\s+/i, '');
  s = s.replace(/\s+(?:skills?|knowledge|experience)$/i, '');
  s = s.replace(/[.;,:]+$/g, '').trim();
  return s;
}

function splitSkillItems(raw) {
  var items = [];
  String(raw || '').replace(/\r?\n/g, '\n').split(/\n|[,;|]/).forEach(function (part) {
    var piece = stripListPrefix(part);
    if (!piece) return;
    piece.split(/\s+(?:and|&)\s+/i).forEach(function (sub) {
      var s = stripListPrefix(sub);
      if (s) items.push(s);
    });
  });
  return items;
}

/* Parse an explicit list such as "Must-have: communication, MS Excel, CRM tools like Zoho".
   Bullets, numbers, commas, semicolons, newlines and "and" are accepted. Known skills map to
   their canonical names; unknown items are kept as written (trimmed, title-cased). */
function parseSkills(text) {
  var seen = {};
  var out = [];
  splitSkillItems(text).forEach(function (item) {
    var keys = detectMentionedSkills(item);
    if (keys.length) {
      keys.forEach(function (key) {
        var display = skillDisplay(key);
        if (!seen[display.toLowerCase()]) {
          seen[display.toLowerCase()] = true;
          out.push(display);
        }
      });
    } else {
      var s = cleanUnknownSkill(item).replace(/\b\w/g, function (c) { return c.toUpperCase(); });
      if (s && !seen[s.toLowerCase()]) {
        seen[s.toLowerCase()] = true;
        out.push(s);
      }
    }
  });
  return out;
}

function parseJdSections(text) {
  var res = { mustRaw: [], goodRaw: [], otherLines: [], mustFound: false, goodFound: false };
  var mode = null;
  String(text || '').split(/\r?\n/).forEach(function (rawLine) {
    var raw = rawLine.trim();
    if (!raw) { mode = null; return; }
    var isBullet = /^\s*(?:[-*•●▪◦–—]+|\d+[.)])\s+/.test(raw);
    var cleaned = stripListPrefix(raw).replace(/\*\*|__/g, '').trim();
    var mm = cleaned.match(/^must[\s-]*have(?:s)?(?:\s+(?:skills?|requirements?))?\s*(?::|\-|–|—)?\s*(.*)$/i);
    if (mm) {
      res.mustFound = true;
      mode = 'must';
      if (mm[1].trim()) res.mustRaw.push(mm[1].trim());
      return;
    }
    var gm = cleaned.match(/^good[\s-]*to[\s-]*have(?:s)?(?:\s+(?:skills?|requirements?))?\s*(?::|\-|–|—)?\s*(.*)$/i);
    if (gm) {
      res.goodFound = true;
      mode = 'good';
      if (gm[1].trim()) res.goodRaw.push(gm[1].trim());
      return;
    }
    if (mode && !isBullet && isOtherJdHeading(cleaned)) {
      mode = null;
      res.otherLines.push(raw);
      return;
    }
    if (mode === 'must') { res.mustRaw.push(cleaned); return; }
    if (mode === 'good') { res.goodRaw.push(cleaned); return; }
    res.otherLines.push(raw);
  });
  return res;
}

function isOtherJdHeading(line) {
  var t = String(line || '').replace(/\*\*|__/g, '').trim();
  if (!t) return false;
  var endsColon = /[:：]\s*$/.test(t);
  var base = t.replace(/[:：]\s*$/, '').trim();
  var known = /^(?:key\s+)?(?:responsibilities|duties|requirements|qualifications|what\s+you(?:'|’| wi)?ll\s+do|what\s+we(?:'|’)?re\s+looking\s+for|about(?:\s+the\s+role|\s+us)?|role\s+overview|job\s+description|job\s+summary|benefits|perks|why\s+join(?:\s+us)?|how\s+to\s+apply|location|experience|salary|budget|ctc|compensation|notice(?:\s+period)?)$/i;
  return known.test(base) || (endsColon && base.length <= 60);
}

function cleanTitleText(raw) {
  var t = String(raw || '').replace(/\r?\n/g, ' ').replace(/[*_`]/g, '');
  t = t.replace(/\s*\|.*$/, ' ');
  t = t.replace(/\.\s+.*$/, ' ');
  t = t.replace(/\s+/g, ' ').trim();
  t = t.replace(/^[\s\-–—:;,]+/, '');
  t = t.replace(/^(?:a|an|the)\s+/i, '');
  t = t.replace(/\s+(?:for|at|in|with|who|that|having)\s+.*$/i, ' ');
  t = t.replace(/[.;,:]+$/g, '').trim();
  t = t.replace(/[\s\-–—,;:]+$/g, '').trim();
  if (t.length > 60) t = t.slice(0, 60).replace(/[\s\-–—,;:]+$/g, '').trim();
  return t;
}

function extractTitle(text, lines) {
  var t = '';
  var m = text.match(/(?:^|\n)\s*(?:[-*•●▪◦]\s*)?(?:\*\*|__)?\s*(?:role|position|job\s*title|designation|post|title)\s*(?:\*\*|__)?\s*[:\-–—]\s*([^\n]+)/i);
  if (m) t = m[1];
  if (!t) {
    m = text.match(/\b(?:we\s+are|we're|we\s+’re|currently)?\s*(?:hiring|looking\s+for|seeking|recruiting)\s+(?:for\s+)?(?:the\s+)?(?:position\s+of\s+|role\s+of\s+)?(?:(?:an|a|the)\b\s*)?([^\n.;!?]+)/i);
    if (m) t = m[1];
  }
  if (!t) {
    m = text.match(/(?:^|\n)\s*(?:[-*•●▪◦]\s*)?(?:hiring|opening|vacancy)\s*[:\-–—]\s*([^\n]+)/i);
    if (m) t = m[1];
  }
  if (!t) t = lines[0] || '';
  if (/^[-=*_]{3,}$/.test(t.trim())) t = '';
  return cleanTitleText(t) || 'Untitled role';
}

function findCityInText(text) {
  if (!text) return null;
  var best = null;
  (typeof INDIAN_CITIES !== 'undefined' ? INDIAN_CITIES : []).forEach(function (city) {
    city.aliases.forEach(function (alias) {
      var idx = findPhraseIndex(text, alias);
      if (idx !== -1) {
        if (!best || idx < best.index || (idx === best.index && alias.length > best.matched.length)) {
          best = { name: city.name, index: idx, matched: alias };
        }
      }
    });
  });
  return best;
}

function cleanLocationText(raw) {
  var s = String(raw || '').replace(/\r?\n/g, ' ').replace(/\s+/g, ' ').trim();
  s = s.replace(/^[\s\-–—:;,]+/, '');
  s = s.replace(/[.;]+$/g, '').trim();
  s = s.replace(/\s*\([^)]*\)\s*/g, ' ').replace(/\s+/g, ' ').trim();
  s = s.replace(/\s+(?:office|location)$/i, '').trim();
  if (s.length > 60) s = s.slice(0, 60).trim();
  return s;
}

function extractLocation(text, title) {
  var explicitRe = /(?:^|\n)\s*(?:[-*•●▪◦]\s*)?(?:\*\*|__)?\s*(?:job\s+|work\s+|base\s+)?(?:location|city|based\s+in|office\s+(?:location|in|at))(?:\*\*|__)?\s*(?::|\-|–|—)\s*([^\n]+)/i;
  var m = text.match(explicitRe);
  if (m) {
    var captured = m[1];
    var city = findCityInText(captured);
    if (city) return city.name;
    var cleaned = cleanLocationText(captured.split('|')[0].split(';')[0]);
    if (cleaned) return cleaned;
  }
  var phraseRe = /\b(?:based|located|office|operating|headquartered|branch)\s+(?:is\s+)?(?:in|at)\s+([^\n.,;]+)/i;
  m = text.match(phraseRe);
  if (m) {
    var city2 = findCityInText(m[1]);
    if (city2) return city2.name;
  }
  if (title) {
    var cityT = findCityInText(title);
    if (cityT) return cityT.name;
  }
  var cityAny = findCityInText(text);
  return cityAny ? cityAny.name : '';
}

function parseExperience(text) {
  var m = text.match(/\b(?:between\s+)?(\d+(?:\.\d+)?)\s*(?:-|–|—|\bto\b|\band\b)\s*(\d+(?:\.\d+)?)\s*\+?\s*(?:years?|yrs?)\b/i);
  if (m) {
    var a = parseFloat(m[1]), b = parseFloat(m[2]);
    if (!isNaN(a) && !isNaN(b) && b >= a) return { min: a, max: b };
  }
  m = text.match(/\b(?:minimum|min\.?|at\s+least|from|over|more\s+than)\s*(?:of\s+)?(\d+(?:\.\d+)?)\s*\+?\s*(?:years?|yrs?)\b/i);
  if (m) { var n1 = parseFloat(m[1]); return { min: n1, max: n1 + 2 }; }
  m = text.match(/(\d+(?:\.\d+)?)\s*\+\s*(?:years?|yrs?)\b/i);
  if (m) { var n2 = parseFloat(m[1]); return { min: n2, max: n2 + 2 }; }
  m = text.match(/\b(\d+(?:\.\d+)?)\s*(?:years?|yrs?)\s+(?:of\s+)?(?:relevant\s+|work\s+|professional\s+|total\s+)?experience\b/i);
  if (m) { var n3 = parseFloat(m[1]); return { min: n3, max: n3 + 2 }; }
  if (/\bfreshers?\b|\bfresh\s+(?:graduate|passout|pass-out)\b/i.test(text)) return { min: 0, max: 1 };
  return { min: 0, max: 5 };
}

function parseBudgetLpa(text) {
  var m;
  var toNum = function (s) { var n = parseFloat(String(s || '').replace(/,/g, '')); return isNaN(n) ? null : n; };
  m = text.match(/(?:salary\s+)?(?:budget|ctc|compensation|pay\s+package|package|salary(?:\s+(?:range|budget))?)\s*(?:is|of|:|\-|–|—|=)?\s*(?:up\s*to|around|approx\.?|max(?:imum)?|within)?\s*(?:rs\.?|inr|₹)?\s*([\d,]+(?:\.\d+)?)\s*(?:lpa|lakhs?|lacs?|lakh)?\b/i);
  if (m) { var v1 = toNum(m[1]); if (v1 !== null) return v1; }
  m = text.match(/(?:up\s*to|max(?:imum)?|within|around)\s*(?:rs\.?|inr|₹)?\s*([\d,]+(?:\.\d+)?)\s*(?:lpa|lakhs?|lacs?|lakh)\b/i);
  if (m) { var v2 = toNum(m[1]); if (v2 !== null) return v2; }
  m = text.match(/₹\s*([\d,]+(?:\.\d+)?)\s*(lpa|lakhs?|lacs?|lakh)?\b/i);
  if (m) { var v3 = toNum(m[1]); if (v3 !== null) return v3; }
  m = text.match(/(?:rs\.?|inr)\s*([\d,]+(?:\.\d+)?)\s*(?:lpa|lakhs?|lacs?|lakh)\b/i);
  if (m) { var v4 = toNum(m[1]); if (v4 !== null) return v4; }
  m = text.match(/([\d,]+(?:\.\d+)?)\s*(?:lpa|lakhs?|lacs?|lakh)\b/i);
  if (m) { var v5 = toNum(m[1]); if (v5 !== null) return v5; }
  return null;
}

function parseNoticeDays(text) {
  var m = text.match(/notice(?:\s*period)?\s*(?:is|of|:|\-|–|—|=)?\s*(?:within\s+|max(?:imum)?\s+|up\s*to\s+)?(\d+)\s*days?\b/i);
  if (m) return parseInt(m[1], 10);
  m = text.match(/(\d+)\s*[- ]?days?\s*(?:or\s+(?:less|fewer)\s*)?notice/i);
  if (m) return parseInt(m[1], 10);
  var monthWords = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6 };
  var toMonths = function (s) {
    var k = String(s || '').toLowerCase();
    return monthWords[k] ? monthWords[k] * 30 : (parseInt(k, 10) || 0) * 30;
  };
  m = text.match(/\bnotice(?:\s*period)?\s*(?:is|of|:|\-|–|—|=)?\s*(?:within\s+|max(?:imum)?\s+|up\s*to\s+)?(one|two|three|four|five|six|\d+)\s*months?\b/i);
  if (m) return toMonths(m[1]);
  m = text.match(/\b(one|two|three|four|five|six|\d+)\s*months?\s*notice\b/i);
  if (m) return toMonths(m[1]);
  if (/\bnotice(?:\s*period)?\s*(?:is|of|:|\-|–|—|=)?\s*immediate\b/i.test(text)) return 0;
  if (/\bimmediate\s+(?:joiner|joining|availability)\b|\bavailable\s+immediately\b|\bcan\s+join\s+immediately\b|\bjoining\s+immediately\b/i.test(text)) return 0;
  return null;
}

function splitSentences(text) {
  var normalised = String(text || '').replace(/\r?\n/g, '\n').split('\n').map(stripListPrefix).join('\n');
  return normalised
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

/* Turn a pasted JD into a first-draft scorecard. The recruiter edits it in step 2.
   Supports both the simple "Label: value" format and natural-language JDs. */
function buildScorecard(jdText) {
  var text = String(jdText || '');
  var lines = text.split(/\r?\n/).map(function (l) { return l.trim(); }).filter(Boolean);
  var sections = parseJdSections(text);

  var title = extractTitle(text, lines);
  var location = extractLocation(text, title);
  var exp = parseExperience(text);
  var budget = parseBudgetLpa(text);
  var notice = parseNoticeDays(text);

  var must = [];
  var good = [];
  if (sections.mustFound) must = parseSkills(sections.mustRaw.join('\n'));
  if (sections.goodFound) good = parseSkills(sections.goodRaw.join('\n'));

  /* No explicit Must-have list: only skills whose phrases actually occur in the JD.
     The title is removed first so role nouns like "Sales Executive" do not become skills,
     and "reporting to ..." (who the role reports to) is not treated as a reporting skill. */
  if (!sections.mustFound) {
    var fallbackText = sections.otherLines.join('\n');
    if (title && title !== 'Untitled role') {
      fallbackText = fallbackText.replace(new RegExp(escapeRegExp(title), 'gi'), ' ');
    }
    fallbackText = fallbackText.replace(/\breporting\s+to\b[^.\n;]*/gi, ' ');
    must = detectMentionedSkills(fallbackText).map(skillDisplay);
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
    expMin: exp.min,
    expMax: exp.max,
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
    fitLabel: fit === 'strong' ? 'Strong fit - call' : (fit === 'call' ? 'Worth a call' : 'Gap - probe on call')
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
  else if (name.length > 80) errors.push('Candidate name must be 80 characters or fewer.');
  if (!location) errors.push('Location is required.');
  else if (location.length > 60) errors.push('Location must be 60 characters or fewer.');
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
