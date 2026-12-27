/* ============================================================
   ImpactMojo site search: Ctrl+K / Cmd+K, "/" or the search button.
   Fuse.js over data/search-index.json for the results, plus two small
   separate Fuse instances: short answers from data/faq.json (shown first,
   under "Answers") and Field Radio transcripts. Opening with a string,
   ImpactMojoSearch.open('certificate'), starts with that query.
   ============================================================ */
(function () {
  'use strict';

  var FUSE_CDN = 'https://cdn.jsdelivr.net/npm/fuse.js@7.0.0/dist/fuse.min.js';
  var INDEX_URL = '/data/search-index.json';

  var fuse = null;
  var searchData = null;
  /* Set when Fuse.js or the index cannot be fetched (jsDelivr blocked, offline,
     a 404). Without it the panel kept showing its idle prompt whatever was
     typed, so a visitor could not tell a broken search from an empty one. */
  var loadFailed = false;
  var loading = false;
  var pageSize = 15;
  var visibleCount = pageSize;
  var typeFilter, subjectFilter;

  /* The main index config. Exposed below as _options so the ranking can be
     replayed in node against the real index. */
  var FUSE_OPTIONS = {
    keys: [
      { name: 'title', weight: 0.45 },
      { name: 'description', weight: 0.25 },
      { name: 'tags', weight: 0.15 },
      { name: 'category', weight: 0.1 },
      { name: 'id', weight: 0.05 }
    ],
    threshold: 0.35,
    distance: 200,
    includeScore: true,
    minMatchCharLength: 2,
    limit: 20
  };

  /* Synonyms. Each rule matches the lowercased query and names a second query
     that is run alongside it. People search with the words they use at work
     ("M&E", "pricing", "login"); the index is written with the site's own
     names ("MEL", "Membership", "Log in"). Whole-query rules are anchored so
     that, for example, "cost effectiveness" is not read as a price question. */
  var SYNONYMS = [
    [/(^|\s)(m\s*&\s*e|m\s+and\s+e|monitoring\s*(and|&)?\s*evaluation)(\s|$)/, 'monitoring and evaluation'],
    [/^labs?$/, 'free studio'],
    [/^(membership\s+|subscription\s+)?(price|prices|pricing|cost|costs|fees?|plans?)$/, 'membership'],
    [/^(log\s*-?\s*in|sign\s*-?\s*in|signin)$/, 'log in'],
    [/^(sign\s*-?\s*up|register|create\s+(an\s+)?account)$/, 'create a free account'],
    [/^r$/, 'R language'],
    [/^(hindi|tamil|bengali|bangla|telugu|marathi|languages?|translations?|translate)$/, 'languages'],
    [/^(beginners?|start\s+here|basics)$/, 'start here']
  ];

  function synonymFor(query) {
    var q = query.toLowerCase().trim();
    for (var i = 0; i < SYNONYMS.length; i++) {
      if (SYNONYMS[i][0].test(q)) {
        var alt = SYNONYMS[i][1];
        return alt.toLowerCase() === q ? null : alt;
      }
    }
    return null;
  }

  /* Paid products and the Marginalia specials matched free courses and tools
     word for word, so "logframe" put a paid template beside the free builder
     and "monitoring and evaluation" led with three specials. A small penalty
     moves them below a free item of near-equal score and leaves a clearly
     better match where it was. */
  var TYPE_PENALTY = { product: 0.08, special: 0.08 };
  var SYNONYM_BONUS = 0.05;

  // Read the whole index, not just Fuse's first 15 results: filters should
  // never hide a relevant resource merely because it was ranked on page two.
  // Normalisation is accent-insensitive for Latin text, while retaining Indic
  // vowel marks and combining characters in every other script.
  function normalise(text) {
    return String(text == null ? '' : text).toLowerCase().normalize('NFD')
      .replace(/(\p{Script=Latin})\p{M}+/gu, '$1').normalize('NFC')
      .replace(/[^\p{L}\p{N}\p{M}]+/gu, ' ').trim().replace(/\s+/g, ' ');
  }
  function words(text) { return normalise(text).split(' ').filter(Boolean); }
  function phrase(field, q) { return (' ' + field + ' ').indexOf(' ' + q + ' ') !== -1; }
  var profiles = new WeakMap();
  function profile(item) {
    if (profiles.has(item)) return profiles.get(item);
    var title = normalise(item.title), tags = normalise((item.tags || []).join(' ') + ' ' + (item.category || '') + ' ' + (item.track || ''));
    var description = normalise(item.description), identity = normalise((item.id || '') + ' ' + (item.url || ''));
    var fields = [title, tags, description, identity];
    var p = { title: title, tags: tags, description: description, identity: identity,
      fields: fields, tokens: fields.map(function (f) { return f.split(' ').filter(Boolean); }) };
    profiles.set(item, p);
    return p;
  }
  var WORD_COST = [0, 0.14, 0.32, 0.20];
  function wordCost(p, word) {
    var best = Infinity;
    p.tokens.forEach(function (tokens, i) {
      if (tokens.indexOf(word) !== -1) best = Math.min(best, WORD_COST[i]);
      // Long prefixes accommodate plurals and typing without interpreting a
      // short acronym (e.g. R, AI, MEL) as a fragment of unrelated words.
      else if (word.length >= 4 && tokens.some(function (w) { return w.indexOf(word) === 0; }))
        best = Math.min(best, WORD_COST[i] + 0.06);
    });
    return best;
  }
  function lexicalScore(p, query) {
    var q = normalise(query), terms = words(query);
    if (!q || !terms.length) return Infinity;
    if (p.title === q) return -0.70;
    // A phrase in the title is stronger than scattered keywords or a match
    // buried in a description. Every substantive term must otherwise match.
    if (phrase(p.title, q)) return -0.35 - (p.title.indexOf(q + ' ') === 0 ? 0.08 : 0) + (p.title.length - q.length) * 0.00015;
    if (phrase(p.tags, q)) return -0.24;
    var content = terms.filter(function (w) { return STOPWORDS.indexOf(w) === -1; });
    if (content.length) terms = content;
    var costs = terms.map(function (w) { return wordCost(p, w); });
    if (costs.some(function (v) { return !Number.isFinite(v); })) return Infinity;
    var score = costs.reduce(function (a, b) { return a + b; }, 0) / costs.length;
    if (phrase(p.description, q)) score -= 0.06;
    return score;
  }
  // One conservative insertion, deletion, substitution or adjacent
  // transposition. Do not autocorrect real short words, names or acronyms.
  function oneEdit(a, b) {
    if (Math.abs(a.length - b.length) > 1 || a === b) return false;
    if (a.length === b.length) {
      var diff = [];
      for (var i = 0; i < a.length; i++) if (a[i] !== b[i]) diff.push(i);
      return diff.length === 1 || (diff.length === 2 && diff[1] === diff[0]+1 &&
        a[diff[0]] === b[diff[1]] && a[diff[1]] === b[diff[0]]);
    }
    var shorter = a.length < b.length ? a : b, longer = shorter === a ? b : a;
    var j = 0; while (j < shorter.length && shorter[j] === longer[j]) j++;
    return shorter.slice(j) === longer.slice(j+1);
  }
  var vocabularies = new WeakMap();
  function vocabulary(entries) {
    if (vocabularies.has(entries)) return vocabularies.get(entries);
    var vocab = new Map();
    entries.forEach(function (item) {
      var p = profile(item);
      var primary = new Set(p.tokens[0].concat(p.tokens[1]));
      primary.forEach(function (w) { vocab.set(w, (vocab.get(w) || 0) + 1); });
    });
    vocabularies.set(entries, vocab);
    return vocab;
  }
  function correctedQuery(entries, query) {
    var terms = words(query), vocab = vocabulary(entries);
    var keys = Array.from(vocab.keys());
    var changed = false;
    var corrected = terms.map(function (w) {
      if (!/^[a-z]{5,}$/.test(w) || vocab.has(w) || keys.some(function (k) { return k.indexOf(w) === 0; })) return w;
      var candidates = keys.filter(function (k) { return oneEdit(w, k); })
        .sort(function (a, b) { return vocab.get(b) - vocab.get(a); });
      // Where spellings are genuinely ambiguous, don't pretend to know what
      // the reader meant. The existing Fuse fallback can still show matches.
      if (!candidates.length || (candidates.length > 1 && vocab.get(candidates[0]) < 3 * vocab.get(candidates[1]))) return w;
      changed = true; return candidates[0];
    });
    return changed ? corrected.join(' ') : null;
  }
  function rankEntries(entries, query, f) {
    query = String(query || '').trim();
    if (!query) return { matches: [], corrected: null };
    var alt = synonymFor(query);
    var lists = alt ? [alt, query] : [query];
    function direct(queries) {
      return entries.reduce(function (out, item) {
        var p = profile(item);
        var score = Infinity;
        queries.forEach(function (q, i) {
          score = Math.min(score, lexicalScore(p, q) - (i === 0 && alt ? SYNONYM_BONUS : 0));
        });
        // A near-tie should favour an actual course, studio or data explorer
        // over a derivative reading, paid note, or profile. Exact titles still
        // win. Search queries for a law case remain precise.
        var primaryBonus = /^(course|flagship|lab|explorer)$/.test(item.type) && score < 0 ? 0.07 : 0;
        if (/^(r)$/i.test(query) && !isInSubject(item, 'data-tech')) return out;
        if (Number.isFinite(score)) out.push({ item: item, score: score + (TYPE_PENALTY[item.type] || 0) - primaryBonus });
        return out;
      }, []);
    }
    var out = direct(lists), corrected = null;
    if (!out.length && !alt) {
      var suggestion = correctedQuery(entries, query);
      if (suggestion) {
        var retry = direct([suggestion]);
        if (retry.length) { corrected = suggestion; out = retry; }
      }
    }
    // Preserve Fuse's real fuzzy matching for harder misspellings and
    // paraphrases. Use it only when there is no lexical match, so a query for
    // survey doesn't bury exact hits under loosely similar words.
    if (!out.length && f) {
      var best = new Map();
      lists.forEach(function (q, i) {
        f.search(q).forEach(function (r) {
          var s = (r.score || 0) + (TYPE_PENALTY[r.item.type] || 0) - (i === 0 && alt ? SYNONYM_BONUS : 0);
          if (!best.has(r.item.id || r.item.url) || best.get(r.item.id || r.item.url).score > s)
            best.set(r.item.id || r.item.url, { item: r.item, score: s });
        });
      });
      out = Array.from(best.values());
    }
    out.sort(function (a, b) {
      return a.score - b.score || a.item.title.localeCompare(b.item.title, 'en');
    });
    return { matches: out, corrected: corrected };
  }

  // Retain the existing test/debug entry point and its 15-result contract.
  function rank(f, query, entries) {
    var docs = entries || (f && f.getIndex && f.getIndex().docs) || searchData;
    if (!docs) {
      // Older Fuse versions may not expose documents; keep the callable API.
      return f.search(query, { limit: 15 });
    }
    return rankEntries(docs, query, f).matches.slice(0, pageSize);
  }

  function priceOf(item) {
    if (item.price) return item.price;
    var tags = item.tags || [];
    for (var i = 0; i < tags.length; i++) {
      if (/^₹\s?[0-9][0-9,]*$/.test(tags[i])) return tags[i];
    }
    return '';
  }
  var modal = null;
  var input = null;
  var resultsList = null;
  var countEl = null;
  var liveEl = null;
  var visible = false;
  var opener = null;      // the element that had focus when the panel opened
  var openedAt = 0;

  /* What each result is, in the reader's words. The index's own `type` values
     are internal ("lab", "book-summary", "dataverse"), and a course's category
     says whether it is a flagship or a 101 deck. */
  var TYPE_LABEL = {
    bct: 'BCT technique', dataverse: 'Dataset', game: 'Game', lab: 'Studio',
    page: 'Page', 'book-summary': 'Reading companion', blog: 'Blog post',
    'deep-dive': 'Deep dive', product: 'Product', 'practice-pack': 'Practice pack',
    tool: 'Tool', 'data-dive': 'Investigation', 'data-note': 'Investigation',
    timeline: 'Timeline', poster: 'Poster', reference: 'Reference',
    handout: 'Handout', challenge: 'Challenge', showcase: 'Work sample',
    special: 'Special', 'field-radio': 'Field Radio', 'field-talkies': 'Field Talkies', explorer: 'Data explorer',
    'law-guide': 'Law guide', 'reading-list': 'Reading list', theory: 'Theory',
    fundamental: 'Fundamentals', 'landing-page': 'Page', dataset: 'Dataset'
  };

  function typeLabel(item) {
    if (item.type === 'course') {
      var c = String(item.category || '');
      if (/101|foundational/i.test(c) || /^\/101-courses\//.test(item.url || '')) return '101 course';
      if (/workbook/i.test(c)) return 'Practice workbook';
      return 'Course';
    }
    if (item.type === 'tool' && /code school/i.test(item.category || '')) return 'Code School';
    return TYPE_LABEL[item.type] || 'Page';
  }

  // The catalogue has six learning tracks; the main index has richer types,
  // categories and tags rather than a single track field. Subjects can
  // overlap (e.g. gender-sensitive MEL is both Gender and MEL).
  var TYPE_GROUPS = [
    ['all', 'All types'], ['courses', 'Courses'],
    ['tools', 'Tools & games'], ['data', 'Data'],
    ['reading', 'Readings'], ['products', 'Products'], ['pages', 'Site & help']
  ];
  var SUBJECTS = [
    ['all', 'All subjects'], ['data-tech', 'Data & tech'],
    ['gender', 'Gender & equity'], ['policy', 'Policy & economics'],
    ['mel', 'MEL & research'], ['philosophy', 'Law & philosophy'],
    ['health', 'Health & wellbeing']
  ];
  var TYPE_MAP = {
    course:'courses', flagship:'courses', code:'courses', 'practice-pack':'courses',
    fundamental:'courses', theory:'courses', challenge:'courses', timeline:'reading',
    lab:'tools', premium:'tools', tool:'tools', game:'tools', bct:'tools',
    dataverse:'data', dataset:'data', explorer:'data', 'data-dive':'data', 'data-note':'data',
    'book-summary':'reading', 'deep-dive':'reading', 'reading-list':'reading',
    reference:'reading', handout:'reading', poster:'reading', blog:'reading',
    special:'reading', 'field-radio':'reading', 'field-talkies':'reading',
    'law-guide':'reading', 'annotated-act':'reading', showcase:'reading',
    product:'products', page:'pages', 'landing-page':'pages', program:'pages'
  };
  function typeGroup(item) {
    if (item.type === 'tool' && /code school/i.test(item.category || '')) return 'courses';
    return TYPE_MAP[item.type] || 'pages';
  }
  var SUBJECT_TERMS = {
    'data-tech': /\b(data|dataset|dataverse|statistics|statistical|econometrics|coding|python|r language|sql|software|technology|digital|gis|geospatial|visualisation|visualization|dashboard|machine learning|artificial intelligence|ai|algorithm)\b/,
    gender: /\b(gender|feminis\w*|women|girls|caste|disability|inclusion|inclusive|intersectionality|social justice|gesi|equity|queer|sexuality)\b/,
    policy: /\b(policy|economic\w*|finance|budget\w*|poverty|livelihood\w*|employment|welfare|development theory|fiscal|trade|agricultur\w*|climate)\b/,
    mel: /\b(mel|m e|monitoring|evaluat\w*|measurement|indicator\w*|impact|theory of change|logframe|research methods|sampling|survey\w*|questionnaire\w*|fieldwork|qualitative|quantitative|causal|evidence)\b/,
    philosophy: /\b(philosoph\w*|law|legal|rights|governance|constitution\w*|court\w*|ethics|justice|ambedkar|gandhi|citizenship|democracy|politic\w*|accountability)\b/,
    health: /\b(health|nutrition|epidemiolog\w*|wellbeing|well being|communication|behavio\w*|mental|education|learning|child\w*|disease|wash|sanitation|nfhs)\b/
  };
  function isInSubject(item, subject) {
    if (subject === 'all') return true;
    if (item.track === subject) return true;
    var p = profile(item);
    return Boolean(SUBJECT_TERMS[subject] && SUBJECT_TERMS[subject].test(p.title + ' ' + p.tags));
  }
  function matchesFilters(item, type, subject) {
    return (type === 'all' || typeGroup(item) === type) && isInSubject(item, subject);
  }
  function optionsHTML(options) {
    return options.map(function (o) { return '<option value="' + o[0] + '">' + escapeHTML(o[1]) + '</option>'; }).join('');
  }

  /* Suggestions shown before anything is typed and after a search that finds
     nothing. Each one returns something on the live index. */
  var SUGGESTIONS = ['theory of change', 'NFHS', 'certificate', 'sample size', 'gender', 'R and Python'];

  /* ---- Recent searches (this browser only) ---- */
  var RECENT_KEY = 'im-search-recent';
  function readRecent() {
    try {
      var v = JSON.parse(window.localStorage.getItem(RECENT_KEY) || '[]');
      return Array.isArray(v) ? v.filter(function (s) { return typeof s === 'string' && s; }).slice(0, 5) : [];
    } catch (e) { return []; }
  }
  function saveRecent(q) {
    q = String(q || '').trim();
    if (q.length < 2) return;
    var list = readRecent().filter(function (s) { return s.toLowerCase() !== q.toLowerCase(); });
    list.unshift(q);
    try { window.localStorage.setItem(RECENT_KEY, JSON.stringify(list.slice(0, 5))); } catch (e) { /* private mode */ }
  }
  function clearRecent() {
    try { window.localStorage.removeItem(RECENT_KEY); } catch (e) { /* private mode */ }
  }

  /* ---- Load Fuse.js ---- */
  function loadFuse(cb) {
    if (window.Fuse) return cb();
    var script = document.createElement('script');
    script.src = FUSE_CDN;
    script.onload = cb;
    script.onerror = function () {
      console.warn('ImpactMojo Search: advanced fuzzy matching and answers unavailable');
    };
    document.head.appendChild(script);
  }

  /* ---- Load search index ---- */
  function loadIndex(cb) {
    if (searchData) return cb(searchData);
    var controller = window.AbortController ? new AbortController() : null;
    var timeoutId = controller ? setTimeout(function () { controller.abort(); }, 10000) : null;
    fetch(INDEX_URL, controller ? { signal: controller.signal } : {})
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (data) { searchData = data; cb(data); })
      .catch(function (e) { console.warn('ImpactMojo Search: Failed to load index', e); markFailed(); })
      .finally(function () { if (timeoutId) clearTimeout(timeoutId); });
  }

  function markFailed() {
    loadFailed = true;
    loading = false;
    if (visible && input) renderResults(input.value.trim());
  }

  /* ---- Initialize Fuse instance ---- */
  function initFuse() {
    loadFailed = false;
    loading = true;
    loadIndex(function (data) {
      loading = false;
      if (visible && input) renderResults(input.value.trim());
      loadFuse(function () {
        fuse = new window.Fuse(data, FUSE_OPTIONS);
        if (visible && input) renderResults(input.value.trim());
      });
    });
  }

  /* ---- Answers ----
     Short answers to common questions about the platform (certificates,
     prices, languages, how to get in touch), from data/faq.json. They replace
     the answer bank of the retired Mojini chat assistant, and they are shown
     above the results because a question with a one-line answer should not
     send anyone to a page to find it.

     Like the Field Radio transcripts below, they get their own small Fuse
     instance and are fetched when someone first opens search. Adding them to
     the main index would move its ranking (.claude/rules/testing.md item 22
     measured that for transcripts), and the main options are not touched.

     An answer sits above everything else, so a wrong one costs more than a
     missing one, and plain fuzzy matching was measured to be too loose for
     that: "caste" scored 0.05 against the certificate answer, one letter
     away from "case". So the query is cut to its content words, and every
     one of them must appear in the question or the keywords of the same
     entry (Fuse extended search: 'word is an exact substring). Only words of
     seven letters or more are matched fuzzily, which keeps "certficate"
     working. The answer text itself is not searched. */
  var FAQ_URL = '/data/faq.json';
  var ANSWER_OPTIONS = {
    keys: [
      { name: 'keywords', weight: 0.6 },
      { name: 'q', weight: 0.4 }
    ],
    useExtendedSearch: true,
    threshold: 0.3,
    ignoreLocation: true,
    includeScore: true
  };
  var ANSWER_MAX_SCORE = 0.4;
  var STOPWORDS = ('a an the is are am be do does did can could how what where which who whom why when ' +
    'i im me my we our you your it its to of for in on at by with and or about any there this that ' +
    'get got have has need want please tell show find give').split(' ');
  var faqData = null, faqFuse = null, faqTried = false;

  function answerQuery(text) {
    var words = String(text).toLowerCase().replace(/[^a-z0-9\s-]/g, ' ').split(/\s+/);
    var out = [];
    words.forEach(function (w) {
      w = w.replace(/^-+|-+$/g, '');
      if (w.length < 2 || STOPWORDS.indexOf(w) !== -1) return;
      out.push(w.length >= 7 ? w : "'" + w);
    });
    return out.join(' ');
  }

  function loadAnswers() {
    if (faqTried) return;
    faqTried = true;
    fetch(FAQ_URL)
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (d) {
        faqData = (d && Array.isArray(d.answers) ? d.answers : []).filter(function (a) { return a && a.q && a.a; });
        if (visible && input) renderResults(input.value.trim());
      })
      .catch(function (e) { faqTried = false; console.warn('ImpactMojo Search: answers unavailable', e); });
  }

  function answerHits(query) {
    if (!faqFuse && faqData && faqData.length && window.Fuse) faqFuse = new window.Fuse(faqData, ANSWER_OPTIONS);
    if (!faqFuse || query.length < 3) return [];
    var alt = synonymFor(query);
    var best = {}, order = [];
    (alt ? [alt, query] : [query]).forEach(function (q) {
      var expr = answerQuery(q);
      if (!expr) return;
      faqFuse.search(expr).forEach(function (r) {
        if (r.score > ANSWER_MAX_SCORE) return;
        var id = r.item.id || r.item.q;
        if (!(id in best)) { best[id] = r; order.push(id); }
        else if (r.score < best[id].score) best[id] = r;
      });
    });
    return order.map(function (id) { return best[id]; })
      .sort(function (a, b) { return a.score - b.score; })
      .slice(0, 2)
      .map(function (r) { return r.item; });
  }

  /* An answer is plain text. Escape it, then make two things clickable:
     root-relative .html paths on this site and https links. Nothing else in
     the text can become markup. */
  function linkify(text) {
    var s = escapeHTML(text);
    s = s.replace(/https:\/\/[^\s<"']*[^\s<"'.,;:)]/g, function (u) {
      return '<a href="' + u + '" target="_blank" rel="noopener noreferrer">' + u + '</a>';
    });
    s = s.replace(/(^|[\s(])(\/[A-Za-z0-9_\-\/]+\.html)/g, function (m, pre, path) {
      return pre + '<a href="' + path + '">' + path + '</a>';
    });
    return s;
  }

  /* ---- Field Radio transcripts ----
     The station's clips carry ~45,000 characters of transcript. They are
     deliberately NOT in data/search-index.json: that file is fetched on every
     page load (initFuse runs on DOMContentLoaded below), so carrying them
     there would charge every visitor on every page for a search few of them
     run. They are fetched here instead, once, when search is first opened.

     Why a second Fuse instance rather than another key on the main one: the
     main index uses Fuse's default location scoring with distance 200, which
     ranks a match by how near it sits to the start of the field. That is fine
     for a title and useless for a 4,000-character transcript -- measured, a
     transcript key on the main index matched nothing that was not in the
     opening line. ignoreLocation fixes it, and setting it globally moved the
     top result on a quarter of ordinary queries. So it is set here only. */
  var trClips = null, trFuse = null, trTried = false;

  function loadTranscripts() {
    if (trTried) return;
    trTried = true;
    // Audio is on Field Radio and video on Field Talkies; both carry transcripts.
    var get = function (url) {
      return fetch(url).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); });
    };
    Promise.all([get('/data/field-radio.json'), get('/data/field-talkies.json')])
      .then(function (d) {
        var radio = (d[0] && Array.isArray(d[0].clips) ? d[0].clips : []).map(function (c) {
          return { id: c.id, transcript: c.transcript, row: 'FIELD-RADIO-' + c.id };
        });
        var films = (d[1] && Array.isArray(d[1].films) ? d[1].films : []).map(function (c) {
          return { id: c.id, transcript: c.transcript, row: 'FIELD-TALKIES-' + c.id };
        });
        trClips = radio.concat(films).filter(function (c) { return c && c.id && c.transcript; });
        if (visible && input) renderResults(input.value.trim());
      })
      .catch(function (e) { console.warn('ImpactMojo Search: transcripts unavailable', e); });
  }

  /* Clips whose transcript matches, as index entries, minus any already shown. */
  function transcriptHits(query, already) {
    // Built on first use, so it does not matter whether Fuse or the clips
    // arrived first.
    if (!trFuse && trClips && trClips.length && window.Fuse) {
      trFuse = new window.Fuse(trClips, {
        keys: [{ name: 'transcript' }],
        threshold: 0.3,
        ignoreLocation: true,
        minMatchCharLength: 4,
        includeScore: true,
        limit: 5
      });
    }
    if (!trFuse || !searchData || query.length < 4) return [];
    var seen = {};
    already.forEach(function (r) { seen[r.item.id] = true; });
    var out = [];
    trFuse.search(query).forEach(function (r) {
      var entry = null;
      for (var i = 0; i < searchData.length; i++) {
        if (searchData[i].id === r.item.row) { entry = searchData[i]; break; }
      }
      if (entry && !seen[entry.id]) { seen[entry.id] = true; out.push({ item: entry }); }
    });
    return out;
  }

  /* ---- Build the panel ---- */
  var SEARCH_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>';

  function createModal() {
    modal = document.createElement('div');
    modal.id = 'impactmojo-search-modal';
    modal.innerHTML =
      '<div class="ims-backdrop" aria-hidden="true"></div>' +
      '<div class="ims-dialog" role="dialog" aria-modal="true" aria-labelledby="ims-heading">' +
        '<h2 id="ims-heading" class="ims-sr">Search ImpactMojo</h2>' +
        '<div class="ims-input-row">' +
          '<span class="ims-search-icon">' + SEARCH_SVG + '</span>' +
          '<input id="ims-input" type="search" placeholder="Search courses, tools, data and answers" ' +
            'autocomplete="off" spellcheck="false" enterkeyhint="go" aria-label="Search ImpactMojo" aria-describedby="ims-help">' +
          '<button type="button" class="ims-close" aria-label="Close search"><span class="ims-close-key">Esc</span>' +
            '<svg class="ims-close-x" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>' +
          '</button>' +
        '</div>' +
        '<div class="ims-filters" role="group" aria-label="Filter search results">' +
          '<label for="ims-type" class="ims-sr">Resource type</label><select id="ims-type" aria-label="Resource type">' + optionsHTML(TYPE_GROUPS) + '</select>' +
          '<label for="ims-subject" class="ims-sr">Subject</label><select id="ims-subject" aria-label="Subject">' + optionsHTML(SUBJECTS) + '</select>' +
          '<button type="button" class="ims-reset-filters" aria-label="Clear filters">Clear</button>' +
        '</div>' +
        '<div id="ims-results" class="ims-results"></div>' +
        '<div class="ims-footer">' +
          '<span id="ims-help" class="ims-help"><kbd>&uarr;</kbd><kbd>&darr;</kbd> to move, <kbd>Enter</kbd> to open, <kbd>Esc</kbd> to close</span>' +
          '<span class="ims-count" id="ims-count"></span>' +
        '</div>' +
        '<div id="ims-live" class="ims-sr" role="status" aria-live="polite"></div>' +
      '</div>';
    document.body.appendChild(modal);

    input = document.getElementById('ims-input');
    resultsList = document.getElementById('ims-results');
    countEl = document.getElementById('ims-count');
    liveEl = document.getElementById('ims-live');
    typeFilter = document.getElementById('ims-type');
    subjectFilter = document.getElementById('ims-subject');
    [typeFilter, subjectFilter].forEach(function (filter) {
      filter.addEventListener('change', function () {
        visibleCount = pageSize;
        renderResults(input.value.trim());
      });
    });
    modal.querySelector('.ims-reset-filters').addEventListener('click', function () {
      typeFilter.value = subjectFilter.value = 'all';
      visibleCount = pageSize;
      renderResults(input.value.trim());
    });

    modal.querySelector('.ims-backdrop').addEventListener('click', closeSearch);
    modal.querySelector('.ims-close').addEventListener('click', closeSearch);
    input.addEventListener('input', onInput);
    input.addEventListener('keydown', onInputKeydown);
    modal.addEventListener('keydown', onPanelKeydown);

    resultsList.addEventListener('click', function (e) {
      if (e.target.closest('.ims-more')) {
        visibleCount += pageSize;
        var was = resultsList.scrollTop, firstNew = visibleCount - pageSize;
        renderResults(input.value.trim());
        resultsList.scrollTop = was;
        var next = resultsList.querySelectorAll('.ims-result')[firstNew];
        if (next) next.focus({ preventScroll: true });
        return;
      }
      var chip = e.target.closest('[data-q]');
      if (chip) {
        e.preventDefault();
        input.value = chip.getAttribute('data-q');
        visibleCount = pageSize;
        renderResults(input.value.trim());
        input.focus();
        return;
      }
      if (e.target.closest('.ims-clear-recent')) {
        e.preventDefault();
        clearRecent();
        renderResults('');
        input.focus();
        return;
      }
      var link = e.target.closest('a[href]');
      if (link) {
        saveRecent(input.value);
        // A link to another part of this page does not unload it, so close.
        if (link.target !== '_blank') setTimeout(closeSearch, 0);
      }
    });
  }

  /* ---- Styles ----
     The panel carries its own tokens, light and dark, so it reads the same on
     every page whatever that page's own palette declares. Ink #0F172A on
     white is 17.9:1, muted #475569 is 7.6:1, accent ink #0369A1 is 5.9:1; in
     dark, #F1F5F9, #CBD5E1 and #7DD3FC on #0F172A are 16.3:1, 12.0:1 and
     11.0:1. */
  function injectStyles() {
    var LIGHT = '--ims-bg:#FFFFFF;--ims-ink:#0F172A;--ims-muted:#475569;--ims-accent:#0369A1;--ims-border:#E2E8F0;' +
      '--ims-hover:#F1F5F9;--ims-active:#E0F2FE;--ims-chip:#F8FAFC;--ims-tag-bg:#F0F9FF;--ims-tag-ink:#075985;' +
      '--ims-answer:#F0F9FF;--ims-answer-bd:#BAE6FD;--ims-mark:#FEF3C7;--ims-backdrop:rgba(15,23,42,.45)';
    var DARK = '--ims-bg:#0F172A;--ims-ink:#F1F5F9;--ims-muted:#CBD5E1;--ims-accent:#7DD3FC;--ims-border:#334155;' +
      '--ims-hover:#1E293B;--ims-active:#0C4A6E;--ims-chip:#1E293B;--ims-tag-bg:#082F49;--ims-tag-ink:#BAE6FD;' +
      '--ims-answer:#0B2537;--ims-answer-bd:#075985;--ims-mark:#713F12;--ims-backdrop:rgba(2,6,23,.7)';
    var M = '#impactmojo-search-modal';
    var css = document.createElement('style');
    css.textContent =
      M + '{' + LIGHT + ';display:none;position:fixed;inset:0;z-index:99999;font-family:"Inter",system-ui,-apple-system,"Segoe UI",sans-serif;' +
        'color:var(--ims-ink);-webkit-font-smoothing:antialiased;line-height:1.45;text-align:left}' +
      'html[data-theme="dark"] ' + M + ',html.dark ' + M + '{' + DARK + '}' +
      '@media(prefers-color-scheme:dark){html:not([data-theme]) ' + M + '{' + DARK + '}}' +
      M + '.ims-open{display:flex;align-items:flex-start;justify-content:center;padding:min(12vh,96px) 16px 16px}' +
      M + ' *{box-sizing:border-box}' +
      '.ims-sr{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}' +
      '.ims-backdrop{position:fixed;inset:0;background:var(--ims-backdrop);backdrop-filter:blur(3px);-webkit-backdrop-filter:blur(3px)}' +
      '.ims-dialog{position:relative;width:100%;max-width:680px;max-height:min(640px,calc(100vh - 32px));max-height:min(640px,calc(100dvh - 32px));' +
        'background:var(--ims-bg);color:var(--ims-ink);border:1px solid var(--ims-border);border-radius:14px;' +
        'box-shadow:0 24px 60px rgba(15,23,42,.28);display:flex;flex-direction:column;overflow:hidden}' +
      '.ims-input-row{display:flex;flex-shrink:0;align-items:center;gap:10px;padding:12px 14px 12px 18px;border-bottom:1px solid var(--ims-border)}' +
      '.ims-search-icon{display:flex;color:var(--ims-muted);flex-shrink:0}.ims-search-icon svg{width:20px;height:20px}' +
      '#ims-input{flex:1;min-width:0;border:0;outline:none;font:inherit;font-size:1.0625rem;padding:8px 0;background:transparent;color:var(--ims-ink);-webkit-appearance:none;appearance:none}' +
      '#ims-input::-webkit-search-cancel-button{-webkit-appearance:none}' +
      '#ims-input::placeholder{color:var(--ims-muted);opacity:1}' +
      '.ims-close{display:inline-flex;align-items:center;justify-content:center;min-width:44px;min-height:36px;padding:4px 8px;border:1px solid var(--ims-border);' +
        'border-radius:8px;background:var(--ims-chip);color:var(--ims-muted);font:inherit;font-size:.75rem;font-weight:600;cursor:pointer;flex-shrink:0}' +
      '.ims-close:hover{color:var(--ims-ink)}.ims-close-x{display:none;width:18px;height:18px}' +
      '.ims-filters{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.3fr) auto;gap:8px;padding:10px 14px;border-bottom:1px solid var(--ims-border);flex-shrink:0}' +
      '.ims-filters select,.ims-reset-filters,.ims-more{min-height:38px;border:1px solid var(--ims-border);border-radius:7px;background:var(--ims-chip);color:var(--ims-ink);font:inherit;font-size:.84rem;padding:6px 9px;min-width:0;cursor:pointer}' +
      '.ims-filters select:focus-visible,.ims-reset-filters:focus-visible,.ims-more:focus-visible{outline:2px solid var(--ims-accent);outline-offset:1px}' +
      '.ims-reset-filters{color:var(--ims-accent);font-weight:600}' +
      '.ims-more{display:block;width:calc(100% - 20px);margin:8px 10px;color:var(--ims-accent);font-weight:600}' +
      '.ims-results{overflow-y:auto;overscroll-behavior:contain;flex:1;padding:6px 8px 10px}' +
      '.ims-group{margin:0;padding:12px 10px 6px;font-size:.75rem;font-weight:600;letter-spacing:.04em;text-transform:uppercase;color:var(--ims-muted);display:flex;align-items:center;justify-content:space-between;gap:8px}' +
      '.ims-list{list-style:none;margin:0;padding:0}' +
      '.ims-result{display:block;padding:10px 12px;border-radius:10px;text-decoration:none;color:var(--ims-ink);outline:none;border:1px solid transparent}' +
      '.ims-result:hover{background:var(--ims-hover)}' +
      '.ims-result:focus-visible,.ims-result:focus,.ims-result.ims-active{background:var(--ims-active);border-color:var(--ims-accent)}' +
      '.ims-title{display:block;font-weight:600;font-size:.95rem;color:var(--ims-ink);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
      '.ims-desc{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;font-size:.84rem;color:var(--ims-muted);margin-top:2px}' +
      '.ims-meta{display:flex;flex-wrap:wrap;align-items:center;gap:6px 10px;margin-top:6px;font-size:.75rem;color:var(--ims-muted)}' +
      '.ims-tag{display:inline-block;padding:1px 8px;border-radius:999px;background:var(--ims-tag-bg);color:var(--ims-tag-ink);font-weight:600}' +
      '.ims-price{font-weight:600;color:var(--ims-ink)}' +
      '.ims-hl{background:var(--ims-mark);color:inherit;border-radius:2px;padding:0 1px}' +
      '.ims-answer{margin:2px 0 8px;padding:12px 14px;border:1px solid var(--ims-answer-bd);border-radius:10px;background:var(--ims-answer)}' +
      '.ims-answer + .ims-answer{margin-top:8px}' +
      '.ims-answer-q{display:flex;align-items:center;gap:8px;margin:0 0 4px;font-size:.95rem;font-weight:600;color:var(--ims-ink)}' +
      '.ims-answer-a{margin:0;font-size:.875rem;color:var(--ims-ink)}' +
      '.ims-answer-a a{color:var(--ims-accent);text-decoration:underline;text-underline-offset:2px;word-break:break-word}' +
      '.ims-answer-link{display:inline-flex;align-items:center;gap:4px;margin-top:8px;padding:4px 10px;border-radius:8px;font-size:.84rem;font-weight:600;' +
        'color:var(--ims-accent);text-decoration:none;border:1px solid var(--ims-answer-bd);outline:none}' +
      '.ims-answer-link:hover{text-decoration:underline}' +
      '.ims-answer-link:focus-visible,.ims-answer-link:focus,.ims-answer-link.ims-active{background:var(--ims-active);border-color:var(--ims-accent)}' +
      '.ims-empty{padding:14px 10px 8px;color:var(--ims-muted);font-size:.9rem}' +
      '.ims-empty strong{color:var(--ims-ink)}' +
      '.ims-empty a{color:var(--ims-accent);text-decoration:underline}' +
      '.ims-chips{display:flex;flex-wrap:wrap;gap:8px;padding:2px 10px 8px}' +
      '.ims-chip{display:inline-flex;align-items:center;gap:6px;min-height:36px;padding:6px 12px;border:1px solid var(--ims-border);border-radius:999px;background:var(--ims-chip);' +
        'color:var(--ims-ink);font:inherit;font-size:.84rem;cursor:pointer}' +
      '.ims-chip:hover{border-color:var(--ims-accent);color:var(--ims-accent)}' +
      '.ims-chip:focus-visible{outline:2px solid var(--ims-accent);outline-offset:2px}' +
      '.ims-clear-recent{border:0;background:none;padding:4px 6px;font:inherit;font-size:.75rem;font-weight:600;letter-spacing:0;text-transform:none;color:var(--ims-accent);cursor:pointer;text-decoration:underline}' +
      '.ims-footer{display:flex;align-items:center;gap:16px;padding:10px 18px;border-top:1px solid var(--ims-border);font-size:.75rem;color:var(--ims-muted)}' +
      '.ims-footer kbd{font:inherit;font-size:.7rem;padding:1px 5px;border-radius:4px;border:1px solid var(--ims-border);background:var(--ims-chip);color:var(--ims-ink);margin:0 1px}' +
      '.ims-count{margin-left:auto;white-space:nowrap}' +
      M + ' a:focus-visible,' + M + ' button:focus-visible{outline:2px solid var(--ims-accent);outline-offset:2px}' +
      '@media(max-width:600px){' +
        M + '.ims-open{padding:8px}' +
        '.ims-dialog{max-height:calc(100vh - 16px);max-height:calc(100dvh - 16px);border-radius:12px}' +
        '.ims-help{display:none}.ims-close-key{display:none}.ims-close-x{display:block}' +
        '.ims-footer{padding:8px 14px;gap:0}.ims-count{white-space:normal}.ims-filters{gap:6px;padding:8px}.ims-filters select,.ims-reset-filters{font-size:.76rem;padding:5px;min-height:40px}.ims-title{white-space:normal;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}' +
      '}' +
      '@media(prefers-reduced-motion:no-preference){.ims-result,.ims-chip{transition:background .12s,border-color .12s}}' +
      /* Navbar search button */
      '.ims-nav-btn{display:inline-flex;align-items:center;gap:6px;padding:6px 14px;border-radius:8px;border:1px solid var(--border-color,#e2e8f0);background:var(--surface-color,#f8fafc);color:var(--text-secondary,#475569);cursor:pointer;font-size:0.82rem;font-family:inherit;transition:all 0.2s;margin-left:8px}' +
      '.ims-nav-btn:hover{border-color:var(--accent-color,#6366F1);color:var(--text-primary,#1e293b);box-shadow:0 2px 8px rgba(99,102,241,0.15)}' +
      '.ims-nav-btn svg{width:15px;height:15px}' +
      '.ims-nav-btn kbd{font-size:0.65rem;padding:1px 5px;border-radius:3px;border:1px solid var(--border-color,#d1d5db);background:var(--card-bg,#fff);font-family:monospace;color:var(--text-secondary,#475569)}' +
      '@media(max-width:768px){.ims-nav-btn kbd{display:none}.ims-nav-btn{padding:6px 10px}}' +
      /* Mobile button (#1062). The desktop button lives in .nav-buttons, which
         css/imx-main.css sets to display:none !important below 768px, so on a
         phone it was in the DOM at 0x0 and there was no search entry in the
         hamburger menu either. This one sits in .nav-container, which stays
         visible, and appears only where the other one disappears. 44px square
         is the minimum comfortable tap target. */
      /* order:98 because the mobile bar sequences itself with flex order, not
         DOM order: .logo-container is 1, .nav-buttons 2, .mobile-menu-toggle
         99. A button left at the default 0 renders before the logo, which is
         where this one first landed. 98 puts it immediately left of the
         hamburger, and margin-left:auto keeps the pair together on the right. */
      '.ims-nav-btn--m{display:none;align-items:center;justify-content:center;width:44px;height:44px;padding:0;' +
        'order:98;margin:0 4px 0 auto;border-radius:10px;border:1px solid var(--border-color,#e2e8f0);' +
        'background:var(--surface-color,#f8fafc);color:var(--text-secondary,#475569);cursor:pointer;flex:0 0 auto}' +
      '.ims-nav-btn--m svg{width:20px;height:20px}' +
      '[data-theme="dark"] .ims-nav-btn--m{background:#1e293b;color:#e2e8f0;border-color:#334155}' +
      '@media(max-width:768px){.ims-nav-btn--m{display:inline-flex}}' +
      /* --text-secondary is defined in dark mode but --surface-color is not,
         so the button kept its light fallback background under light text:
         1.42:1. Pin both sides for dark rather than relying on the vars. */
      '[data-theme="dark"] .ims-nav-btn{background:#1e293b;color:#e2e8f0;border-color:#334155}';
    document.head.appendChild(css);
  }

  /* ---- Render ---- */
  function setStatus(count, live) {
    countEl.textContent = count || '';
    liveEl.textContent = live || '';
  }

  function chipsHTML(list, cls) {
    return '<div class="ims-chips">' + list.map(function (q) {
      return '<button type="button" class="ims-chip ' + (cls || '') + '" data-q="' + escapeHTML(q) + '">' + escapeHTML(q) + '</button>';
    }).join('') + '</div>';
  }

  function idleHTML() {
    var html = '';
    var recent = readRecent();
    if (recent.length) {
      html += '<h3 class="ims-group">Recent searches<button type="button" class="ims-clear-recent">Clear</button></h3>' +
        chipsHTML(recent, 'ims-chip--recent');
    }
    html += '<h3 class="ims-group">Try searching for</h3>' + chipsHTML(SUGGESTIONS) +
      '<p class="ims-empty">Search ' + (searchData ? searchData.length.toLocaleString('en-IN') + ' pages' : 'every page') +
      ' across courses, Studios, data explorers, reading companions and datasets, with short answers to common questions about ImpactMojo.</p>';
    return html;
  }

  function answerHTML(a) {
    var url = String(a.url || '');
    var ext = /^https?:/.test(url);
    return '<div class="ims-answer">' +
      '<p class="ims-answer-q"><span class="ims-tag">Answer</span>' + escapeHTML(a.q) + '</p>' +
      '<p class="ims-answer-a">' + linkify(a.a) + '</p>' +
      (url ? '<a class="ims-answer-link" data-nav href="' + escapeHTML(url) + '"' +
        (ext ? ' target="_blank" rel="noopener noreferrer"' : '') + '>' +
        escapeHTML(a.label || 'Open the page') + ' <span aria-hidden="true">&rarr;</span></a>' : '') +
      '</div>';
  }

  function resultHTML(item, query) {
    var price = item.type === 'product' ? priceOf(item) : '';
    var label = price ? 'Paid' : typeLabel(item);
    var url = String(item.url || '');
    var cat = item.category && String(item.category).toLowerCase() !== label.toLowerCase() ? item.category : '';
    return '<li><a class="ims-result" data-nav href="' + escapeHTML(url) + '"' +
      (url.indexOf('http') === 0 ? ' target="_blank" rel="noopener noreferrer"' : '') + '>' +
      '<span class="ims-title">' + highlightMatch(item.title, query) + '</span>' +
      (item.description ? '<span class="ims-desc">' + escapeHTML(item.description) + '</span>' : '') +
      '<span class="ims-meta"><span class="ims-tag">' + escapeHTML(label) + '</span>' +
        (price ? '<span class="ims-price">' + escapeHTML(price) + '</span>' : '') +
        (cat ? '<span>' + escapeHTML(cat) + '</span>' : '') +
      '</span></a></li>';
  }

  function plural(n, one, many) { return n + ' ' + (n === 1 ? one : many); }

  var lastQuery = null, lastData = null, lastFuse = null, lastRanked = null;
  function fullResults(query) {
    if (lastQuery === query && lastData === searchData && lastFuse === fuse) return lastRanked;
    lastQuery = query; lastData = searchData; lastFuse = fuse;
    lastRanked = rankEntries(searchData, query, fuse);
    return lastRanked;
  }

  function renderResults(query) {
    if (!resultsList) return;
    var type = typeFilter ? typeFilter.value : 'all', subject = subjectFilter ? subjectFilter.value : 'all';
    var filtered = type !== 'all' || subject !== 'all';
    var hasQuery = query && (query.length >= 2 || /^r$/i.test(query));
    if (!hasQuery && !filtered) {
      resultsList.innerHTML = idleHTML();
      setStatus('', '');
      return;
    }
    var answers = hasQuery && !filtered ? answerHits(query) : [];
    var ranked = searchData && hasQuery ? fullResults(query) : null;
    var matching = searchData ? (ranked ? ranked.matches : searchData.map(function (item) { return { item: item }; }))
      .filter(function (r) { return matchesFilters(r.item, type, subject); }) : [];
    var results = matching.slice(0, visibleCount);
    var radio = hasQuery && searchData ? transcriptHits(query, matching).filter(function (r) {
      return matchesFilters(r.item, type, subject);
    }) : [];
    var html = '';
    if (answers.length) html += '<h3 class="ims-group">Answers</h3>' + answers.map(answerHTML).join('');
    if (ranked && ranked.corrected) html += '<p class="ims-empty">Showing results for <strong>' + escapeHTML(ranked.corrected) + '</strong>.</p>';
    if (results.length) {
      html += '<h3 class="ims-group">' + plural(matching.length, 'result', 'results') + '</h3><ul class="ims-list">' +
        results.map(function (r) { return resultHTML(r.item, ranked && ranked.corrected || query); }).join('') + '</ul>';
      if (matching.length > results.length)
        html += '<button type="button" class="ims-more">Show more (' + (matching.length - results.length) + ' remaining)</button>';
    }
    // Keep transcript results in a separate section, as before.
    if (radio.length) html += '<h3 class="ims-group">Said on Field Radio and Field Talkies</h3><ul class="ims-list">' +
      radio.map(function (r) { return resultHTML(r.item, query); }).join('') + '</ul>';

    if (!searchData && !answers.length) {
      html = loadFailed ?
        '<p class="ims-empty" role="alert"><strong>Search could not load.</strong> Try the <a href="/sitemap.html">site map</a>.</p>' :
        '<p class="ims-empty">Search is loading.</p>';
      resultsList.innerHTML = html;
      setStatus('', '');
      return;
    }
    var total = matching.length + radio.length;
    if (!answers.length && !total) {
      resultsList.innerHTML = '<p class="ims-empty"><strong>No results' +
        (hasQuery ? ' for &ldquo;' + escapeHTML(query) + '&rdquo;' : '') +
        (filtered ? ' in these filters' : '') + '.</strong> ' +
        (filtered ? 'Try clearing a filter or searching a broader term.' : 'Check the spelling or try a broader word.') + '</p>' +
        '<h3 class="ims-group">Try searching for</h3>' + chipsHTML(SUGGESTIONS) +
        '<p class="ims-empty">You can also browse the <a href="/sitemap.html">site map</a>.</p>';
      setStatus('No results', 'No results' + (query ? ' for ' + query : ''));
      return;
    }
    resultsList.innerHTML = html;
    resultsList.scrollTop = 0;
    var parts = [];
    if (answers.length) parts.push(plural(answers.length, 'answer', 'answers'));
    if (matching.length) parts.push(results.length < matching.length ?
      results.length + ' of ' + matching.length + ' results' : plural(matching.length, 'result', 'results'));
    if (radio.length) parts.push(plural(radio.length, 'transcript match', 'transcript matches'));
    var summary = parts.join(' · ');
    setStatus(summary, summary);
  }

  function highlightMatch(text, query) {
    var safe = escapeHTML(text);
    if (!query) return safe;
    var q = escapeHTML(query);
    var regex = new RegExp('(' + q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'gi');
    return safe.replace(regex, '<mark class="ims-hl">$1</mark>');
  }

  function escapeHTML(str) {
    var map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
    return String(str || '').replace(/[&<>"']/g, function (c) { return map[c]; });
  }

  /* ---- Keyboard ----
     Focus stays in the box while typing. The arrow keys move real focus onto
     the results (each one is an ordinary link), so Enter opens it the way any
     link opens, a screen reader announces it as a link, and Tab still reaches
     the links inside an answer. Typing on a result sends the key back to the
     box. */
  function navItems() {
    return resultsList ? Array.prototype.slice.call(resultsList.querySelectorAll('[data-nav]')) : [];
  }

  function onInputKeydown(e) {
    var items = navItems();
    if (e.key === 'ArrowDown') {
      if (items.length) { e.preventDefault(); items[0].focus(); }
    } else if (e.key === 'Enter') {
      if (items.length) {
        e.preventDefault();
        saveRecent(input.value);
        items[0].click();
      }
    }
  }

  function onPanelKeydown(e) {
    if (e.key === 'Escape') {
      e.preventDefault();
      closeSearch();
      return;
    }
    if (e.key === 'Tab') {
      // Keep focus inside the panel while it is open.
      var f = Array.prototype.slice.call(modal.querySelectorAll('input,select,button,a[href]')).filter(function (el) {
        return el.offsetWidth || el.offsetHeight || el.getClientRects().length;
      });
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      return;
    }
    if (e.target === input || e.target.tagName === 'SELECT') return;
    var items = navItems();
    var i = items.indexOf(document.activeElement);
    if (i === -1) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (i < items.length - 1) items[i + 1].focus();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (i > 0) items[i - 1].focus(); else input.focus();
    } else if (e.key === 'Home' && !e.shiftKey) {
      e.preventDefault(); items[0].focus();
    } else if (e.key === 'End' && !e.shiftKey) {
      e.preventDefault(); items[items.length - 1].focus();
    } else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
      input.focus();   // the character lands in the box
    } else if (e.key === 'Backspace') {
      input.focus();
    }
  }

  function onInput() {
    visibleCount = pageSize;
    renderResults(input.value.trim());
  }

  /* ---- Open / Close ---- */
  /* open('certificate') opens with that text already searched, the cursor at
     the end: the homepage's own search box hands its text over this way. Any
     non-string argument (an event, say) is ignored. */
  function openSearch(query) {
    var q = typeof query === 'string' ? query.trim() : '';
    if (visible) {
      if (q) { input.value = q; visibleCount = pageSize; renderResults(q); placeCursor(); }
      return;
    }
    if (!modal) createModal();
    if (!searchData && !loading) initFuse();   // also retries after a failed index load
    loadAnswers();       // fetched when someone opens search, not on every page load
    loadTranscripts();
    opener = document.activeElement && document.activeElement !== document.body ? document.activeElement : null;
    visible = true;
    openedAt = Date.now();
    modal.classList.add('ims-open');
    input.value = q;
    typeFilter.value = subjectFilter.value = 'all';
    visibleCount = pageSize;
    renderResults(q);
    placeCursor();
    setTimeout(function () { if (visible && !modal.contains(document.activeElement)) placeCursor(); }, 50);
    document.body.style.overflow = 'hidden';
  }

  function placeCursor() {
    input.focus();
    try { input.setSelectionRange(input.value.length, input.value.length); } catch (e) { /* type=search in old engines */ }
  }

  function closeSearch() {
    if (!visible) return;
    visible = false;
    modal.classList.remove('ims-open');
    document.body.style.overflow = '';
    // Back to whatever opened it, so a keyboard reader keeps their place.
    if (opener && document.contains(opener) && typeof opener.focus === 'function') {
      try { opener.focus({ preventScroll: true }); } catch (err) { opener.focus(); }
    }
    opener = null;
  }

  /* ---- Global keyboard shortcut ----
     js/site-chrome.js may also answer Ctrl/Cmd+K by calling open(). When both
     listeners see the same keypress, whichever runs second must not undo the
     first, so a toggle within a moment of opening is ignored. */
  document.addEventListener('keydown', function (e) {
    if ((e.ctrlKey || e.metaKey) && !e.altKey && (e.key === 'k' || e.key === 'K')) {
      e.preventDefault();
      if (!visible) openSearch();
      else if (Date.now() - openedAt > 150) closeSearch();
      return;
    }
    if (e.key === '/' && !visible && !isInputFocused() && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault();
      openSearch();
    }
  });

  function isInputFocused() {
    var el = document.activeElement;
    return el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable);
  }

  var ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">' +
             '<circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>';

  function makeButton(cls, label, inner) {
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = cls;
    btn.setAttribute('aria-label', label);
    btn.innerHTML = inner;
    btn.addEventListener('click', function (e) { e.preventDefault(); openSearch(); });
    return btn;
  }

  /* ---- Inject nav button ---- */
  function injectNavButton() {
    /* Pages that load the shared top bar already have .im-sc-search there, and
       that one keeps its icon on a narrow screen. Two search buttons in one bar
       is worse than one. */
    if (document.querySelector('.im-sc-search')) return;

    var btn = makeButton('ims-nav-btn', 'Search (Ctrl+K)', ICON + 'Search' + '<kbd>⌘K</kbd>');

    /* Place in nav-buttons area (next to theme selector / auth buttons) for prominence */
    var navButtons = document.querySelector('.nav-buttons');
    if (navButtons) {
      var themeSelector = navButtons.querySelector('.theme-selector');
      if (themeSelector) {
        themeSelector.parentNode.insertBefore(btn, themeSelector);
      } else {
        navButtons.insertBefore(btn, navButtons.firstChild);
      }
      injectMobileButton();
      return;
    }

    /* Fallback: append to nav container. This one is not inside .nav-buttons,
       so it stays visible on a phone and needs no companion. */
    var nav = document.querySelector('.nav-with-badge') || document.querySelector('.nav-container');
    if (nav) {
      nav.style.display = 'flex';
      nav.style.alignItems = 'center';
      nav.appendChild(btn);
    }
  }

  /* ---- Mobile companion (#1062) ----
     .nav-buttons is display:none below 768px, so the button above cannot be
     reached on a phone; the hamburger menu carries no search entry either, and
     Ctrl+K is not available to someone holding a phone. This puts an icon-only
     button in .nav-container, which stays laid out at every width, next to the
     hamburger. CSS shows it only below the same breakpoint, so the two are
     never both on screen. */
  function injectMobileButton() {
    var container = document.querySelector('.nav-container');
    if (!container || container.querySelector('.ims-nav-btn--m')) return;
    var btn = makeButton('ims-nav-btn ims-nav-btn--m', 'Search', ICON);
    var toggle = container.querySelector('.mobile-menu-toggle, #mobile-menu-btn');
    /* The toggle is not always a direct child of .nav-container (on updates.html it
       sits one level down), and insertBefore throws unless it is, which stopped
       this script on those pages. Insert beside it in its own parent instead. */
    if (toggle) toggle.parentNode.insertBefore(btn, toggle);
    else container.appendChild(btn);
  }

  /* ---- Init ---- */
  injectStyles();

  /* The index is about 190 KB compressed and the search library comes with it.
     Until 2026-11-15 both were fetched on every page load, for a search few
     visitors run. They now load when someone shows they are about to search:
     a touch, a pointer or keyboard focus on a search button or box. Opening
     search loads them too (openSearch), and results appear as soon as the
     index arrives, so nothing changes for a person who searches. */
  var SEARCH_UI = '.im-sc-search, .ims-nav-btn, [data-im-search], input[type="search"]';
  function warm(e) {
    if (searchData || loading) return;
    var t = e && e.target;
    if (t && t.closest && t.closest(SEARCH_UI)) initFuse();
  }
  ['pointerenter', 'pointerdown', 'touchstart', 'focusin'].forEach(function (n) {
    document.addEventListener(n, warm, { capture: true, passive: true });
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', injectNavButton);
  } else {
    injectNavButton();
  }

  window.ImpactMojoSearch = {
    open: openSearch, close: closeSearch,
    _rank: rank, _rankEntries: rankEntries, _matchesFilters: matchesFilters, _options: FUSE_OPTIONS,
    _answerOptions: ANSWER_OPTIONS, _answerMax: ANSWER_MAX_SCORE, _answerQuery: answerQuery
  };
})();
