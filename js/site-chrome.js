/**
 * ImpactMojo Site Chrome — one standard thin top bar + footer for every page.
 * Version 2.0.0 — October 2026
 *
 * Drop-in: add <script src="/js/site-chrome.js" defer></script> to any page.
 * The script (1) removes whatever legacy top bar / footer the page already has,
 * (2) injects the standard thin top bar and standard footer, and (3) wires the
 * theme buttons to the same contract as theme.js (it writes every theme key the
 * site reads, and sets data-theme on <html> plus the body mode class).
 * All future chrome changes happen in this one file.
 *
 * Top bar (left to right): logo (home) · the menu · [spacer] ·
 *   Search · Language · Membership · About · reading font (Aa) · theme ·
 *   Home · Log in / My account · Menu.
 * The Menu button opens the footer's link columns as a side sheet, so the
 * site's sections are one tap away from every page, not 30,000px down.
 * Footer: link columns (Learn, Explore, ImpactMojo, Help & legal) + licence line.
 *
 * Also on every page (homepage included): the WhatsApp share button, one slot
 * manager that stacks every floating button bottom-right without overlap, and
 * an analytics-cookie notice on pages that do not carry their own.
 *
 * Opt out (homepage only): put data-im-home on <html> or <body>, or set
 *   <meta name="im-chrome" content="off">.
 * Page name: from <meta name="im-page" content="…"> if present, else derived
 *   from <title> (text before the first | or —), else the <h1>, else the path.
 *
 * On the subdomain sites (climatetrace, howindialives and the rest) this same
 * file runs as a "guest": a page there carries <div data-im-bar> in its markup,
 * and only the bar is built, inside that element. The site keeps its own header,
 * footer, styles and service worker. scripts/sync-guest-chrome.py copies this
 * file and css/site-chrome-guest.css into those repositories.
 *
 * Layout shift: the bar is inserted after first paint, because this script is
 * deferred. A page that wants no shift links /css/site-chrome.css in <head>,
 * which reserves the bar's 46px before this script runs (see that file).
 */
(function () {
  'use strict';
  if (window.__imChrome) return;
  window.__imChrome = true;

  var root = document.documentElement;
  var meta = function (n) { var m = document.querySelector('meta[name="' + n + '"]'); return m && m.getAttribute('content'); };
  // ── Sections with an address of their own ──────────────────────────
  // _redirects serves one folder at each of these. Links inside the folder stay
  // on that address; every other link goes to www, where the session is.
  var OWN_ADDRESS = { 'bythenumbers.impactmojo.in': '/by-the-numbers/', 'investigations.impactmojo.in': '/datanotes/',
    'deepdives.impactmojo.in': '/deepdives/', 'timelines.impactmojo.in': '/timelines/',
    'researchtoaction.impactmojo.in': '/research-to-action/', 'fieldnotes.impactmojo.in': '/field-notes/',
    'cartoons.impactmojo.in': '/specials/marginalia/' };
  var OWN = OWN_ADDRESS[location.hostname] || '';
  function sendHome(e) {
    var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
    if (!a || a.hostname !== location.hostname || a.hasAttribute('download')) return;
    var p = a.pathname.toLowerCase();
    if (p.indexOf(OWN) === 0 || (a.hash && a.pathname === location.pathname)) return;
    a.href = 'https://www.impactmojo.in' + a.pathname + a.search + a.hash;
  }
  if (OWN) ['mouseover', 'focusin', 'touchstart', 'click', 'auxclick'].forEach(function (n) { document.addEventListener(n, sendHome, { capture: true, passive: true }); });

  function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }

  // ── Guest mode (the subdomain sites) ───────────────────────────────
  // The slot says which localStorage keys the site already uses, so the bar's
  // theme and font controls and the site's own code read the same choice:
  //   <div class="im-bar-slot" data-im-bar data-theme-key="ct.theme">
  // data-font-key and data-font-class are for sites with a reading font already.
  var slot = document.querySelector('[data-im-bar]');
  var GUEST = !!slot;
  var self = document.currentScript;
  var BASE = GUEST && self && self.src ? self.src.replace(/[^/]*$/, '') : '';

  // ── Analytics consent, as early as this script runs ────────────────
  // gtag is defined inline in <head> on ~1,000 pages and loads with no consent
  // signal. Until the reader chooses, analytics storage is denied. A deferred
  // script cannot run before the page's own gtag('config'), so pages that want
  // the default applied to the first hit need it in their head snippet too.
  var CONSENT_KEY = 'im-analytics-consent';
  var HAS_GA = typeof window.gtag === 'function';
  function consentChoice() {
    var v = store(CONSENT_KEY);
    if (v === 'granted' || v === 'denied') return v;
    // The homepage's older widget stored only an acceptance, under its own key.
    return store('cookieConsent') === 'true' ? 'granted' : null;
  }
  (function consentDefault() {
    if (GUEST || typeof window.gtag !== 'function') return;
    var c = consentChoice();
    try {
      if (c) window.gtag('consent', 'update', { analytics_storage: c });
      else window.gtag('consent', 'default', { analytics_storage: 'denied' });
    } catch (e) {}
  })();

  // ── Reading font (OpenDyslexic) ────────────────────────────────────
  // Applied here, at script execution, rather than inside boot(): a reader who
  // has chosen the font should not watch each page render in Inter first. The
  // rules and the four @font-face declarations live in /css/fonts.css, which
  // downloads nothing until this class is present.
  var DYS_KEY = (GUEST && slot.getAttribute('data-font-key')) || 'im-reading-font';
  var DYS_CLS = (GUEST && slot.getAttribute('data-font-class')) || 'im-dyslexic';
  function dysOn() { return store(DYS_KEY) === 'opendyslexic'; }
  if (dysOn()) root.classList.add(DYS_CLS);

  // ── Accessibility choices ──────────────────────────────────────────
  // The header's Accessibility menu stores these together and they are put on
  // <html> here, before the page paints, the same way as the reading font:
  // text size (zoom on <body>, so pages set in px grow too), wider spacing,
  // underlined links, reduced motion and a stronger focus outline. They replace
  // the third-party UserWay widget, which loaded on about 50 pages and on none
  // of the rest.
  var A11Y_KEY = 'im-a11y';
  var A11Y_FLAGS = ['spacing', 'links', 'motion', 'focus'];
  function a11yGet() { try { var v = JSON.parse(store(A11Y_KEY) || '{}'); return v && typeof v === 'object' ? v : {}; } catch (e) { return {}; } }
  function a11yApply(v) {
    root.classList.remove('im-a11y-text-1', 'im-a11y-text-2');
    if (v.text === 1 || v.text === 2) root.classList.add('im-a11y-text-' + v.text);
    A11Y_FLAGS.forEach(function (k) { root.classList.toggle('im-a11y-' + k, !!v[k]); });
  }
  a11yApply(a11yGet());

  // ── Opt-out (homepage) ─────────────────────────────────────────────
  var path = location.pathname.replace(/index\.html$/, '');
  var lpath = path.toLowerCase(); // Netlify lowercases paths, so match case-insensitively
  // Pages that keep their own chrome opt out with data-im-home or
  // <meta name="im-chrome" content="off">. The homepage itself takes the bar,
  // so every page has the same header. The WhatsApp button, the floating-button
  // slots and the consent notice (below) run on every page either way.
  var isHome = root.hasAttribute('data-im-home') || (document.body && document.body.hasAttribute('data-im-home'))
    || meta('im-chrome') === 'off';
  var isFront = path === '/' || path === '';

  // 101 decks: the slide pager, notes button and theme pill fill the bottom of
  // the screen, and the WhatsApp button covered them. Index, poster and practice
  // pages live elsewhere in the folder and are ordinary pages.
  // A 101 deck, at /101-courses/<slug>.html or /101-courses/native/<slug>.html,
  // with or without .html (Netlify serves both); never the series index.
  var isDeck = /^\/101-courses\/(native\/)?(?!index(\.html)?$)[^/]+$/i.test(location.pathname);

  // The Pinpoint Ventures contact line shows wherever this footer shows. Only
  // /admin (the CMS, not a reader page) is left without it.
  var showContact = !/^\/admin\//i.test(location.pathname);

  // Root-relative, so links work from any page depth and on any host. A guest
  // page is on another host, so there every link is absolute.
  var SITE = GUEST ? 'https://www.impactmojo.in' : '';
  function url(h) { return /^https?:/.test(h) ? h : SITE + h; }

  // The Data Room explorers sit at the site root, so they are listed by name
  // (the set linked from explorers.html).
  var EXPLORERS = ['aishe', 'aqi', 'aser', 'castes', 'cities', 'crime', 'csr', 'eci', 'energy', 'fiscal', 'hpi',
    'ihds', 'justice', 'mgnrega', 'migration', 'nas', 'nfhs-state', 'nfhs', 'nhts', 'plfs', 'scheme-tracker', 'udise',
    'neet', 'datacentres', 'districts', 'ipt'];
  function isExplorer() {
    var m = lpath.match(/^\/([a-z0-9-]+)(?:\.html)?$/);
    return !GUEST && !!m && EXPLORERS.indexOf(m[1]) !== -1;
  }

  // ── "Recently updated" dots ────────────────────────────────────────
  // scripts/stamp-nav-dots.py writes the dots into the homepage's own nav. The
  // bar replaces that nav, so build() reads them first and keeps the list for
  // a week, and the Menu sheet marks the same links on every page.
  var FRESH_KEY = 'im-fresh-nav';
  function normHref(h) {
    return String(h || '').toLowerCase().replace(/^https?:\/\/[^/]+/, '').replace(/index\.html$/, '').replace(/\.html$/, '').replace(/\/$/, '');
  }
  function harvestFresh() {
    var dots = document.querySelectorAll('[title="Recently updated"]');
    if (!dots.length) return;
    var list = [];
    [].forEach.call(dots, function (d) { var a = d.closest('a'); if (a) list.push(normHref(a.getAttribute('href'))); });
    try { localStorage.setItem(FRESH_KEY, JSON.stringify({ t: Date.now(), l: list })); } catch (e) {}
  }
  function freshHrefs() {
    try {
      var v = JSON.parse(localStorage.getItem(FRESH_KEY) || 'null');
      if (v && Date.now() - v.t < 7 * 864e5) return v.l || [];
    } catch (e) {}
    return [];
  }

  // ── Site links ─────────────────────────────────────────────────────
  // MENU is the header, in the order the owner set on 2026-12-25: Learn, Tools,
  // Data, Read, Work with Us, About, then Products (added in menuHtml).
  // It is the same on every page and every sister site. An item's fourth part is
  // the heading it sits under: Tools is grouped by who the tool is for (the
  // owner's request, 26 December 2026). NAV is the footer, and
  // holds everything MENU does plus Impact, Testimonials, Contribute and so on.
  // Not in any menu, at the owner's request: Teaching Principles, which About and
  // Plans introduce and link. Not in the header or the phone menu: ImpactLex (on
  // Related projects and in the footer) and the Scheme Tracker (an explorer in
  // the Data Room, like the rest). A site on Related Projects has no entry of its
  // own in the header or the phone menu, only the Related Projects page does (the
  // owner's rule, 26 December 2026). The footer lists them all.
  var MENU = [
    ['Learn', [
      ['/courses/', 'Flagship Courses', '23 courses with several modules each'],
      ['/101-courses/', '101 Series', '84 short courses, each a slide deck'],
      ['/code/', 'Code School', 'R, Python and SQL in your browser'],
      ['/practice-packs/', 'Practice Packs', 'Worked exercises by topic'],
      ['/fundamentals/', 'Concept Explorers', 'The Wheel of Power, the Power Cube and nine more'],
      ['/theories/', 'Theories of Development', 'Twelve arguments about how development happens'],
      ['/Games/', 'Simulations', 'Play out a policy or a programme'],
      ['/game-library.html', 'Game Library', 'Classroom games and activities'],
      ['/challenges.html', 'Case Challenges', 'Practice cases with a scoring guide'],
      ['/skills-profiler.html', 'Skills Profiler', 'A free check of what you know, in 40 questions']]],
    ['Tools', [
      ['/Labs/', 'Free Studio', 'Browser tools for the work itself', 'For researchers'],
      ['/premium-tools/', 'Pro Studio', 'Research tools, exports with a paid plan', 'For researchers'],
      ['/survey-instruments.html', 'Survey Instruments', 'Tested scales, with what to check before use', 'For researchers'],
      ['/bct-repository.html', 'NudgeKit', '203 behaviour change techniques', 'For programme teams'],
      ['/law-guides/', 'Law Guides', 'Indian laws for the social sector', 'For programme teams'],
      ['/law-guides/development-law-docket.html', 'Law Docket', 'Court judgments that changed development work', 'For programme teams'],
      ['/teach.html', 'Teach with ImpactMojo', 'Run a course or a workshop with our material', 'For teachers'],
      ['/lms-export.html', 'Courses for Your LMS', 'Download any course for Moodle, Canvas or Blackboard', 'For teachers'],
      ['/gradebook.html', 'Gradebook', 'Student work into one marks file', 'For teachers'],
      ['/facilitator-kits/', 'Facilitator Kits', 'Workshops you can edit and run live', 'For teachers']]],
    ['Data', [
      ['/explorers.html', 'Data Room', 'Charts you can explore and quote'],
      ['/dataverse.html', 'Dataverse', 'Datasets, papers and tools from around the world'],
      ['/field-radio.html', 'Field Radio', 'Short audio notes on development practice'],
      ['/field-talkies.html', 'Field Talkies', 'Video explainers on the hard parts of practice'],
      ['/the-long-view.html', 'The Long View', 'Charts drawn by hand from cited evidence'],
      ['/live-projects.html', 'Related Projects', 'Our other sites: data, investigations, reading lists, cartoons and field notes']]],
    ['Read', [
      ['/BookSummaries/', 'Reading Companions', 'Companions to key books'],
      ['/handouts.html', 'Handouts', 'Printable notes by track'],
      ['/blog.html', 'Blog', 'Essays and updates']]],
    ['Work with Us', [
      ['/premium.html', 'Plans', 'What is free, and what each plan adds'],
      ['/workshops.html', 'Team Workshops', 'Three-day workshops for organisations'],
      ['/events.html', 'Webinars', 'Small live sessions and clinics'],
      ['/coaching.html', 'Coaching', 'One-to-one help with research and careers']]],
    ['About', [
      ['/about.html', 'About ImpactMojo', 'Who we are and why ImpactMojo exists'],
      ['/walkthrough.html', 'Walkthrough', 'Slides for your organisation, with a PDF'],
      ['/updates#whats-new', 'What&rsquo;s New', 'Recent additions and changes'],
      ['/roadmap.html', 'Roadmap', 'What we are building next'],
      ['/about.html#community', 'Community', 'Places to ask a question and take part'],
      ['/about.html#partnerships', 'Partnerships', 'Who we work with, and how to partner'],
      ['/about.html#contact', 'Contact', 'Questions about courses, workshops or partnerships']]]
  ];
  var NAV = [
    ['Learn', [
      ['/courses/', 'Flagship Courses'], ['/101-courses/', '101 Series'], ['/code/', 'Code School'],
      ['/practice-packs/', 'Practice Packs'], ['/Games/', 'Simulations'], ['/game-library.html', 'Game Library'],
      ['/fundamentals/', 'Concept Explorers'], ['/theories/', 'Theories of Development'], ['/challenges.html', 'Case Challenges'], ['/skills-profiler.html', 'Skills Profiler']]],
    ['Tools', [
      ['/Labs/', 'Free Studio'], ['/premium-tools/', 'Pro Studio'], ['/law-guides/', 'Law Guides'],
      ['/law-guides/development-law-docket.html', 'Law Docket'], ['/survey-instruments.html', 'Survey Instruments'], ['/bct-repository.html', 'NudgeKit'],
      ['/teach.html', 'Teach with ImpactMojo'], ['/lms-export.html', 'Courses for Your LMS'], ['/gradebook.html', 'Gradebook'],
      ['/facilitator-kits/', 'Facilitator Kits'], ['/products.html', 'Products']]],
    ['Data', [
      ['/explorers.html', 'Data Room'], ['/by-the-numbers/', 'By the Numbers'], ['/dataverse.html', 'Dataverse'],
      ['/the-long-view.html', 'The Long View'], ['/DataNotes/', 'Investigations'],
      ['/field-radio.html', 'Field Radio'], ['/field-talkies.html', 'Field Talkies'], ['/live-projects.html', 'Related Projects']]],
    ['Read', [
      ['/BookSummaries/', 'Reading Companions'], ['/DeepDives/', 'Deep Dives'], ['/handouts.html', 'Handouts'],
      ['/impactlex/', 'ImpactLex'], ['/timelines/', 'Timelines'], ['/specials/marginalia/', 'Marginalia'], ['/research-to-action/', 'Research to Action'],
      ['/field-notes/', 'Field Notes'], ['/blog.html', 'Blog'], ['/dojos.html', 'Dojos &amp; Practice']]],
    ['ImpactMojo', [
      ['/about.html', 'About'], ['/about.html#transparency', 'Transparency'], ['/about.html#known-issues', 'Known Issues'],
      ['/about.html#community', 'Community'], ['/about.html#partnerships', 'Partnerships'],
      ['/about.html#contribute', 'Contribute'], ['/about.html#support', 'Support Us'],
      ['/impact-dashboard.html', 'Impact'], ['/testimonials.html', 'Testimonials'],
      ['/updates#whats-new', 'What&rsquo;s New'], ['/roadmap.html', 'Roadmap'], ['/walkthrough.html', 'Walkthrough']]],
    ['Work with Us', [
      ['/premium.html', 'Plans'], ['/workshops.html', 'Team Workshops'], ['/events.html', 'Webinars'], ['/coaching.html', 'Coaching'],
      ['https://github.com/ImpactMojo/ImpactMojo', 'GitHub']]],
    ['Help', [
      ['/about.html#contact', 'Contact'], ['/faq.html', 'FAQ'], ['/sitemap.html', 'Sitemap'],
      ['/verify-certificate.html', 'Verify a Certificate'], ['/accessibility.html', 'Accessibility']]],
    ['Legal', [
      ['/privacy-policy.html', 'Privacy'],
      ['/terms-of-service.html', 'Terms'], ['/refund-policy.html', 'Refunds'],
      ['/disclaimer.html', 'Disclaimer'], ['/grievance.html', 'Grievance'], ['/data-protection.html', 'Data Protection'],
      ['/ai-policy.html', 'AI Policy']]]
  ];
  // The footer's columns. Each is a <details> with its heading as the
  // <summary>, closed at every width (the owner's choice, 21 November 2026:
  // keep every link, show none until asked). On a phone the headings sit two
  // across and the one that is open takes the full width. From 700px the
  // headings are one row and a click on any of them opens or closes all
  // eight together, so the columns always line up.
  function navCols(colClass) {
    return NAV.map(function (col) {
      var links = col[1].map(function (l) {
        var href = url(l[0]);
        return '<a href="' + href + '">' + l[1] + '</a>';
      }).join('');
      return '<details class="' + colClass + '"><summary><h3>' + col[0] + '</h3></summary><div class="im-sc-foot-links">' + links + '</div></details>';
    }).join('');
  }
  var FOOT_WIDE = '(min-width:700px)';
  function setFootCols(foot, open) {
    foot.querySelectorAll('details.im-sc-foot-col').forEach(function (d) { d.open = open; });
  }
  // The phone Menu sheet. SHEET holds every link in NAV but the sites on
  // Related Projects, regrouped so that
  // no screen of the sheet lists more than six rows: a row is either a link
  // ([href, label]) or a section ([label, [rows]]) that opens a screen of its
  // own with a Back button. A link's third item is the line under it, used
  // where MENU has no description. When a link is added to NAV, add it here
  // too, with its line.
  var SHEET = [
    ['Learn', [
      ['Courses', [['/courses/', 'Flagship Courses'], ['/101-courses/', '101 Series'], ['/code/', 'Code School'], ['/practice-packs/', 'Practice Packs']]],
      ['Concepts', [['/fundamentals/', 'Concept Explorers'], ['/theories/', 'Theories of Development']]],
      ['Games and practice', [['/Games/', 'Simulations'], ['/game-library.html', 'Game Library'], ['/challenges.html', 'Case Challenges'], ['/skills-profiler.html', 'Skills Profiler']]]]],
    ['Tools', [
      ['For researchers', [['/Labs/', 'Free Studio'], ['/premium-tools/', 'Pro Studio'], ['/survey-instruments.html', 'Survey Instruments']]],
      ['For programme teams', [['/bct-repository.html', 'NudgeKit'], ['/law-guides/', 'Law Guides'], ['/law-guides/development-law-docket.html', 'Law Docket']]],
      ['For teachers', [['/teach.html', 'Teach with ImpactMojo'], ['/lms-export.html', 'Courses for Your LMS'], ['/gradebook.html', 'Gradebook'], ['/facilitator-kits/', 'Facilitator Kits']]],
]],
    ['Data', [
      ['/explorers.html', 'Data Room'], ['/dataverse.html', 'Dataverse'], ['/the-long-view.html', 'The Long View'],
      ['Listen and watch', [['/field-radio.html', 'Field Radio'], ['/field-talkies.html', 'Field Talkies']]],
      ['/live-projects.html', 'Related Projects']]],
    ['Read', [
      ['/BookSummaries/', 'Reading Companions'], ['/handouts.html', 'Handouts'], ['/blog.html', 'Blog'],
      ['/dojos.html', 'Dojos &amp; Practice', '90-minute skill sessions, in person and online']]],
    ['Work with Us', [['/premium.html', 'Plans'], ['/workshops.html', 'Team Workshops'], ['/events.html', 'Webinars'], ['/coaching.html', 'Coaching']]],
    ['About', [
      ['ImpactMojo', [['/about.html', 'About ImpactMojo'], ['/walkthrough.html', 'Walkthrough'], ['/updates#whats-new', 'What&rsquo;s New'], ['/roadmap.html', 'Roadmap']]],
      ['Results and record', [['/impact-dashboard.html', 'Impact', 'What learners have done with what they learned'], ['/testimonials.html', 'Testimonials', 'What learners say about ImpactMojo'], ['/about.html#transparency', 'Transparency', 'How many people we reach, and where the money comes from'], ['/about.html#known-issues', 'Known Issues', 'What we are fixing, and what we have fixed']]],
      ['Get Involved', [['/about.html#community', 'Community', 'Practitioners on WhatsApp and Discord'], ['/about.html#partnerships', 'Partnerships'], ['/about.html#contribute', 'Contribute', 'Propose a free course of your own'], ['/about.html#support', 'Support Us', 'Pay what you think is fair'], ['https://github.com/ImpactMojo/ImpactMojo', 'GitHub', 'The open-source code behind the site']]]]],
    ['Help &amp; legal', [
      ['Help', [['/about.html#contact', 'Contact', 'Questions about courses, workshops or partnerships'], ['/faq.html', 'FAQ', 'Answers on courses, certificates and accounts'], ['/verify-certificate.html', 'Verify a Certificate', 'Check that a certificate number is real'], ['/accessibility.html', 'Accessibility', 'Our standard, and how to report a barrier'], ['/sitemap.html', 'Sitemap', 'Every page, in one filterable map']]],
      ['Privacy and data', [['/privacy-policy.html', 'Privacy', 'What we collect and how we use it'], ['/data-protection.html', 'Data Protection', 'How we follow the DPDP Act, 2023'], ['/ai-policy.html', 'AI Policy', 'How we use AI in courses and tools']]],
      ['Terms and complaints', [['/terms-of-service.html', 'Terms', 'Your rights and ours when you use the site'], ['/refund-policy.html', 'Refunds', 'Refunds and cancellations for paid services'], ['/disclaimer.html', 'Disclaimer', 'What our educational content is, and is not'], ['/grievance.html', 'Grievance', 'Raise a complaint or concern']]]]]
  ];
  // One seasonal link, shown as a coloured button after the menu and first in the
  // phone menu. It goes by itself after 30 January 2027 (Indian time), the day How
  // India Lives drops its own. The article stays in the blog.
  var SEASON = { href: '/blog/impactmojo-2026-year-in-review.html', label: '2026 in review', line: 'What ImpactMojo built this year', until: '2027-01-31T00:00:00+05:30' };
  if (!(Date.now() < Date.parse(SEASON.until))) SEASON = null;
  // On a sister site the Data menu also lists the ImpactMojo data sites, so the
  // items along the bar are the same everywhere.
  var FAMILY = null;
  if (GUEST) {
    FAMILY = [
      ['https://policydhara.impactmojo.in/', 'PolicyDhara', 'Indian policy, laws and schemes'],
      ['https://bythenumbers.impactmojo.in/', 'By the Numbers', 'One figure about South Asia at a time'],
      ['https://investigations.impactmojo.in/', 'Investigations', 'Claims checked against the data'],
      ['https://deepdives.impactmojo.in/', 'Deep Dives', 'Reading lists on one question each'],
      ['https://timelines.impactmojo.in/', 'Timelines', 'How laws, rights and ideas changed'],
      ['https://researchtoaction.impactmojo.in/', 'Research to Action', 'Posters on asking better questions'],
      ['https://fieldnotes.impactmojo.in/', 'Field Notes', 'A notebook of observations from fieldwork'],
      ['https://cartoons.impactmojo.in/', 'Marginalia', 'Cartoon essays on development work'],
      ['https://howindialives.impactmojo.in/', 'How India Lives', 'State-level atlas of India'],
      ['https://devindicators.impactmojo.in/', 'Development Indicators', 'World Bank series for India'],
      ['https://climatetrace.impactmojo.in/', 'Climate Emissions', 'Greenhouse gases by sector and plant'],
      ['https://sdgtracker.impactmojo.in/', 'SDG Progress', 'India on the seventeen goals'],
      ['https://industrygroups.impactmojo.in/', 'Industrial Conglomerates', 'Projects of the Adani and Reliance groups'],
      ['https://devdiscourses.impactmojo.in/', 'Development Discourses', 'Research papers and books, sorted by access'],
      ['https://casestudies.impactmojo.in/', 'Dev Case Studies', 'What was tried, and what happened'],
      [SITE + '/impactlex/', 'ImpactLex', 'Plain-language glossary for development work'],
      ['https://devdata.impactmojo.in/', 'DevData Practice', 'Practice datasets with an answer key']
    ];
    SHEET.forEach(function (g) { if (g[0] === 'Data') g[1].push(['Data sites', FAMILY]); });
  }
  function isHere(h) { return GUEST && h.indexOf(location.origin + '/') === 0; }
  function isSection(r) { return Array.isArray(r[1]); }
  // Panes for the sheet: 'root', then one per section, keyed by its path
  // ('0', '0-1'). Descriptions come from MENU where the header has one.
  function sheetPanes() {
    var desc = {};
    MENU.forEach(function (g) { g[1].forEach(function (l) { desc[normHref(l[0])] = l[2]; }); });
    var fresh = freshHrefs(), here = GUEST ? null : normHref(location.pathname);
    var panes = [];
    function names(rows) { return rows.map(function (r) { return isSection(r) ? r[0] : r[1]; }); }
    function hint(rows) {
      var n = names(rows);
      // Up to four names in full; past that, three and a count, never "and 1 more".
      return n.length <= 4 ? n.join(', ') : n.slice(0, 3).join(', ') + ' and ' + (n.length - 3) + ' more';
    }
    // Renders rows; returns {html, here, fresh} so a section row can say it
    // holds the current page or something recently updated.
    function render(rows, path) {
      var anyHere = false, anyFresh = false;
      var html = rows.map(function (r, i) {
        if (isSection(r)) {
          var id = path ? path + '-' + i : String(i);
          var sub = pane(r[0], r[1], id, path || 'root', path ? paneTitle[path] : 'Menu');
          anyHere = anyHere || sub.here; anyFresh = anyFresh || sub.fresh;
          return '<li><button type="button" class="im-sc-row" data-open="' + id + '">' +
            '<span class="im-sc-row-tx"><span class="im-sc-row-t">' + r[0] +
              (sub.here ? '<span class="im-sc-row-here">This page</span>' : '') +
              (sub.fresh ? '<span class="im-sc-dot" title="Recently updated" aria-label="Recently updated"></span>' : '') +
            '</span><span class="im-sc-row-h">' + hint(r[1]) + '</span></span>' + I.next + '</button></li>';
        }
        var href = url(r[0]);
        var n = normHref(r[0]), isFresh = fresh.indexOf(n) !== -1;
        var cur = isHere(r[0]) || (n && n !== '/' && here === normHref(r[0].split('#')[0]));
        anyHere = anyHere || cur; anyFresh = anyFresh || isFresh;
        var d = (r[2] || desc[n]) ? '<span class="im-sc-ld">' + (r[2] || desc[n]) + '</span>' : '';
        var dot = isFresh ? '<span class="im-sc-dot" title="Recently updated" aria-label="Recently updated"></span>' : '';
        return '<li><a href="' + href + '"' + (cur ? ' aria-current="page"' : '') + '><span class="im-sc-lt">' + r[1] + dot + '</span>' + d + '</a></li>';
      }).join('');
      return { html: html, here: anyHere, fresh: anyFresh };
    }
    var paneTitle = {};
    function pane(title, rows, id, parent, parentTitle) {
      paneTitle[id] = title;
      var out = render(rows, id);
      var list = rows.some(isSection) ? 'im-sc-rows' : 'im-sc-links';
      panes.push('<div class="im-sc-pane" data-pane="' + id + '" role="group" aria-labelledby="im-sc-pane-h' + id + '" hidden>' +
        '<button type="button" class="im-sc-back" data-back="' + parent + '">' + I.prev + parentTitle + '</button>' +
        '<h3 id="im-sc-pane-h' + id + '">' + title + '</h3><ul class="' + list + '">' + out.html + '</ul></div>');
      return out;
    }
    var root = render(SHEET, '');
    return { rows: '<div class="im-sc-calls">' + shopLink('im-sc-shop im-sc-season-row') + (SEASON ? seasonLink('im-sc-season im-sc-season-row') : '') + '</div>' + '<ul class="im-sc-rows">' + root.html + '</ul>', panes: panes.join('') };
  }
  // The group the current page belongs to, so its heading can say so.
  function currentGroup() {
    if (GUEST) return slot.getAttribute('data-im-group') || 'Data';
    var here = normHref(location.pathname);
    for (var i = 0; i < MENU.length; i++) {
      for (var j = 0; j < MENU[i][1].length; j++) {
        var h = normHref(MENU[i][1][j][0].split('#')[0]);
        if (h && h !== '/' && (here === h || here.indexOf(h + '/') === 0)) return MENU[i][0];
      }
    }
    if (here === '/products' || here.indexOf('/products/') === 0) return 'Products';
    if (isExplorer()) return 'Data';
    return null;
  }
  function seasonLink(cls) {
    return '<a class="' + cls + '" href="' + url(SEASON.href) + '"' + (!GUEST && normHref(location.pathname) === normHref(SEASON.href) ? ' aria-current="page"' : '') + ' aria-label="' + SEASON.label + '">' +
      I.season + '<span>2026<span class="im-sc-season-w"> in review</span></span></a>';
  }
  // Products is the last item in the menu, in a look of its own, with only the
  // seasonal link after it (the owner's rule, 26 December 2026).
  function shopLink(cls) {
    return '<a class="' + cls + '" href="' + SITE + '/products.html"' +
      (currentGroup() === 'Products' ? ' data-current="true" aria-current="page"' : '') + '>' + I.shop + '<span>Products</span></a>';
  }
  function menuHtml() {
    var cur = currentGroup();
    return MENU.map(function (g, i) {
      var id = 'im-sc-dd-' + i;
      var li = function (l) {
        return '<li><a href="' + url(l[0]) + '"' + (isHere(l[0]) ? ' aria-current="page"' : '') + '><b>' + l[1] + '</b><span>' + l[2] + '</span></a></li>';
      };
      var heads = g[1].map(function (l) { return l[3]; }).filter(function (h, k, all) { return h && all.indexOf(h) === k; });
      var items = heads.length ? heads.map(function (h, k) {
        return '<li class="im-sc-dd-col"><span id="' + id + '-h' + k + '">' + h + '</span><ul aria-labelledby="' + id + '-h' + k + '">' +
          g[1].filter(function (l) { return l[3] === h; }).map(li).join('') + '</ul></li>';
      }).join('') : g[1].map(li).join('');
      var sites = FAMILY && g[0] === 'Data'
        ? '<li class="im-sc-dd-sub"><span id="im-sc-fam">ImpactMojo data sites</span><ul aria-labelledby="im-sc-fam">' + FAMILY.map(function (l) {
          return '<li><a href="' + url(l[0]) + '"' + (isHere(l[0]) ? ' aria-current="page"' : '') + '><b>' + l[1] + '</b></a></li>';
        }).join('') + '</ul></li>' : '';
      return '<div class="im-sc-dd">' +
        '<button class="im-sc-dd-btn" type="button" aria-expanded="false" aria-controls="' + id + '"' +
          (cur === g[0] ? ' data-current="true"' : '') + '>' + g[0] + I.chev + '</button>' +
        '<ul class="im-sc-dd-panel' + (heads.length ? ' im-sc-dd-three' : g[1].length > 6 ? ' im-sc-dd-two' : '') + '" id="' + id + '" hidden>' + items + sites + '</ul></div>';
    }).join('') + shopLink('im-sc-shop') + (SEASON ? seasonLink('im-sc-season') : '');
  }

  // ── Styles ─────────────────────────────────────────────────────────
  // Injected on every page (the consent notice and the floating slots need the
  // tokens on the homepage too). Rules for the bar only bite once build() has
  // put body.im-sc-on.
  function css() {
    return [
'.im-sc,.im-sc *{box-sizing:border-box}',
// --sc-ink is the accent as TEXT (hover, links); --sc-sel is the same hue as a
// FILL under --sc-sel-ink. #0EA5E9 (--sc-acc) is a tint for washes and borders
// only: as text on white it is 2.77:1.
'.im-sc{--sc-bg:rgba(255,255,255,.82);--sc-solid:#FFFFFF;--sc-fg:#0F172A;--sc-mut:#475569;--sc-bd:#E7EBF0;--sc-acc:#0EA5E9;--sc-ink:#0369A1;--sc-sel:#0369A1;--sc-sel-ink:#fff;--sc-grad:linear-gradient(135deg,#0369A1,#4F46E5)}',
// Dark --sc-mut is #CBD5E1, not #94A3B8: the bar is 85% opaque, and over a
// light page #94A3B8 fell to 4.41:1 on the Search label (#1281).
'html[data-theme="dark"] .im-sc,html.dark .im-sc{--sc-bg:rgba(11,17,32,.85);--sc-solid:#0B1120;--sc-fg:#F1F5F9;--sc-mut:#CBD5E1;--sc-bd:#25304A;--sc-ink:#7DD3FC;--sc-sel:#38BDF8;--sc-sel-ink:#0B1120;--sc-grad:linear-gradient(135deg,#38BDF8,#A5B4FC)}',
'@media(prefers-color-scheme:dark){html:not([data-theme]) .im-sc{--sc-bg:rgba(11,17,32,.85);--sc-solid:#0B1120;--sc-fg:#F1F5F9;--sc-mut:#CBD5E1;--sc-bd:#25304A;--sc-ink:#7DD3FC;--sc-sel:#38BDF8;--sc-sel-ink:#0B1120;--sc-grad:linear-gradient(135deg,#38BDF8,#A5B4FC)}}',
'.im-sc-bar{position:sticky;top:0;z-index:9999;display:flex;align-items:center;gap:14px;height:46px;padding:0 clamp(16px,3vw,48px);',
 'background:var(--sc-bg);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);border-bottom:1px solid var(--sc-bd);',
 "font-family:'Inter',system-ui,-apple-system,sans-serif;font-size:14px;color:var(--sc-fg)}",
// Home link: the logo and the wordmark are one target, padded out to 44px.
'.im-sc-crumb{display:inline-flex;align-items:center;gap:9px;min-height:44px;min-width:44px;padding:0 6px;margin-left:-6px;border-radius:8px;text-decoration:none;color:var(--sc-fg);flex:none}',
'.im-sc-crumb img{width:24px;height:24px;border-radius:6px;flex:none}',
"html .im-sc-site,html.im-dyslexic .im-sc-site{font-family:'Amaranth','Inter',system-ui,sans-serif;font-weight:700;font-size:19px;letter-spacing:0;color:var(--sc-fg);white-space:nowrap}",
// Header groups: a disclosure button and a panel of links under it.
'.im-sc-nav{display:flex;align-items:center;gap:2px;flex:none}',
'.im-sc-dd{position:relative}',
'.im-sc-dd-btn{display:inline-flex;align-items:center;gap:4px;height:34px;padding:0 10px;border:0;border-radius:8px;background:transparent;color:var(--sc-fg);font-family:inherit;font-size:14px;font-weight:500;line-height:1;cursor:pointer;white-space:nowrap}',
'.im-sc-top{display:inline-flex;align-items:center;height:34px;padding:0 10px;border-radius:8px;color:var(--sc-fg);font-family:inherit;font-size:14px;font-weight:500;line-height:1;text-decoration:none;white-space:nowrap}',
'.im-sc-top:hover{background:color-mix(in srgb,var(--sc-acc) 10%,transparent);color:var(--sc-ink)}',
'.im-sc-top[data-current="true"]{color:var(--sc-ink);box-shadow:inset 0 -2px 0 var(--sc-sel)}',
'.im-sc-top:focus-visible{outline:2px solid var(--sc-sel);outline-offset:2px}',
// Pages colour their own links, some with !important; the bar's links keep the bar's ink.
'html body .im-sc-bar .im-sc-nav a:not(.im-sc-season,.im-sc-shop),html body .im-sc-bar a.im-sc-acct,html body .im-sc-bar a.im-sc-crumb{color:var(--sc-fg)!important;text-decoration:none!important}',
'html body .im-sc-bar .im-sc-nav a:not(.im-sc-season,.im-sc-shop):is(:hover,[data-current="true"]),html body .im-sc-bar a.im-sc-acct:hover{color:var(--sc-ink)!important}',
'html body .im-sc-bar .im-sc-dd-btn:not(:hover):not([aria-expanded="true"]):not([data-current]){color:var(--sc-fg)!important}',
// Ink on its own tint: 6.37:1 in light, 9.62:1 in dark.
'.im-sc-shop{--sc-sh-bg:#E0F2FE;--sc-sh-fg:#075985;--sc-sh-bd:#7CC4EC;display:inline-flex;align-items:center;gap:6px;height:32px;margin-left:8px;padding:0 13px;border:1.5px solid var(--sc-sh-bd);border-radius:999px;font-size:14px;font-weight:600;line-height:1;text-decoration:none;white-space:nowrap}',
'html[data-theme="dark"] .im-sc-shop,html.dark .im-sc-shop{--sc-sh-bg:#12324A;--sc-sh-fg:#BAE6FD;--sc-sh-bd:#2F6E95}',
'@media(prefers-color-scheme:dark){html:not([data-theme]) .im-sc-shop{--sc-sh-bg:#12324A;--sc-sh-fg:#BAE6FD;--sc-sh-bd:#2F6E95}}',
'html body .im-sc a.im-sc-shop,html body .im-sc a.im-sc-shop:hover{background:var(--sc-sh-bg);color:var(--sc-sh-fg)!important;text-decoration:none!important}',
'.im-sc-shop:is(:hover,[data-current="true"]){border-color:currentColor}.im-sc-shop:focus-visible{outline:2px solid var(--sc-sel);outline-offset:2px}.im-sc-shop .im-sc-i{width:16px;height:16px}',
'.im-sc-calls{display:flex;gap:8px;margin:0 0 10px}.im-sc-sheet .im-sc-calls a{flex:1;justify-content:center;margin:0}',
'.im-sc-season{--sc-se-bg:#FEF3C7;--sc-se-fg:#92400E;--sc-se-bd:#F2D48A;display:inline-flex;align-items:center;gap:6px;height:30px;margin-left:8px;padding:0 11px;border:1px solid var(--sc-se-bd);border-radius:999px;font-size:13px;font-weight:600;line-height:1;text-decoration:none;white-space:nowrap}',
'html[data-theme="dark"] .im-sc-season,html.dark .im-sc-season{--sc-se-bg:#3A2A08;--sc-se-fg:#FCD34D;--sc-se-bd:#6B4E12}',
'@media(prefers-color-scheme:dark){html:not([data-theme]) .im-sc-season{--sc-se-bg:#3A2A08;--sc-se-fg:#FCD34D;--sc-se-bd:#6B4E12}}',
'html body .im-sc a.im-sc-season,html body .im-sc a.im-sc-season:hover{background:var(--sc-se-bg);color:var(--sc-se-fg)!important}',
'.im-sc-season:hover{border-color:currentColor}.im-sc-season:focus-visible{outline:2px solid var(--sc-sel);outline-offset:2px}.im-sc-season .im-sc-i{width:14px;height:14px}',
'.im-sc-season-row{display:flex;height:48px;margin:0 0 10px;padding:0 14px;border-radius:12px;font-size:15px}.im-sc-season-row .im-sc-i{width:18px;height:18px}',
'.im-sc-dd-sub{grid-column:1/-1;margin-top:4px;padding-top:8px;border-top:1px solid var(--sc-bd)}.im-sc-dd-sub>span{display:block;padding:0 12px 2px;font-size:12.5px;color:var(--sc-mut)}',
'.im-sc-dd-sub ul{display:grid;grid-template-columns:1fr 1fr;margin:0;padding:0;list-style:none}.im-sc-dd-sub a{padding:7px 12px}',
'.im-sc-dd-btn:hover,.im-sc-dd-btn[aria-expanded="true"]{background:color-mix(in srgb,var(--sc-acc) 10%,transparent);color:var(--sc-ink)}',
'.im-sc-dd-btn[data-current="true"]{color:var(--sc-ink);box-shadow:inset 0 -2px 0 var(--sc-sel)}',
'.im-sc-dd-btn .im-sc-i{width:13px;height:13px;transition:transform .15s}',
'.im-sc-dd-btn[aria-expanded="true"] .im-sc-i{transform:rotate(180deg)}',
'.im-sc-dd-panel{position:absolute;top:calc(100% + 6px);left:-6px;min-width:280px;margin:0;padding:6px;list-style:none;background:var(--sc-solid);border:1px solid var(--sc-bd);border-radius:12px;box-shadow:0 12px 32px rgba(15,23,42,.14);z-index:10000}',
'.im-sc-dd-two{display:grid;grid-template-columns:1fr 1fr;width:min(600px,calc(100vw - 40px))}',
'.im-sc-dd-three{display:grid;grid-template-columns:repeat(3,1fr);gap:0 6px;width:min(820px,calc(100vw - 40px));padding:12px 6px 8px}',
'.im-sc-dd-col>span{display:block;margin:0 12px 4px;padding-bottom:7px;border-bottom:1px solid var(--sc-bd);font-size:12.5px;font-weight:600;color:var(--sc-ink)}.im-sc-dd-col ul{margin:0;padding:0;list-style:none}',
'.im-sc-dd-panel[hidden]{display:none}',
'.im-sc-dd-panel a{display:flex;flex-direction:column;gap:2px;padding:9px 12px;border-radius:8px;color:var(--sc-fg);text-decoration:none}',
'.im-sc-dd-panel a b{font-weight:600;font-size:14px}',
'.im-sc-dd-panel a span{font-size:12.5px;color:var(--sc-mut);line-height:1.4}',
'.im-sc-dd-panel a:hover,.im-sc-dd-panel a:focus-visible{background:color-mix(in srgb,var(--sc-acc) 10%,transparent);color:var(--sc-ink)}',
'.im-sc-dd-panel a:hover span{color:var(--sc-mut)}',
'.im-sc-back{font-size:17px;line-height:1;font-weight:700}',
'.im-sc-spacer{flex:1}',
'.im-sc-right{display:flex;align-items:center;gap:6px;flex:none;min-height:38px}',
'.im-sc-btn{display:inline-flex;align-items:center;gap:6px;height:34px;padding:0 11px;border-radius:8px;border:1px solid transparent;',
 'background:transparent;color:var(--sc-fg);font-family:inherit;font-size:14px;font-weight:500;line-height:1;text-decoration:none;cursor:pointer;white-space:nowrap;transition:background .15s,border-color .15s}',
'.im-sc-btn:hover{background:color-mix(in srgb,var(--sc-acc) 10%,transparent);color:var(--sc-ink)}',
'.im-sc-btn:focus-visible,.im-sc-dd-btn:focus-visible,.im-sc-dd-panel a:focus-visible,.im-sc-tbtn:focus-visible,.im-sc-crumb:focus-visible,.im-sc-sheet a:focus-visible,.im-sc-consent button:focus-visible,.im-sc-close:focus-visible{outline:2px solid var(--sc-sel);outline-offset:2px}',
'.im-sc-i{width:16px;height:16px;flex:none;opacity:.85}',
'.im-sc-btn:hover .im-sc-i{opacity:1}',
// Search looks like a field, so it reads as the way in that it is.
'.im-sc-search{min-width:200px;justify-content:flex-start;border-color:var(--sc-bd);background:color-mix(in srgb,var(--sc-fg) 3%,transparent);color:var(--sc-mut)}',
'.im-sc-search .im-sc-label{flex:1;text-align:left}',
'.im-sc-kbd{font:500 11.5px/1 Inter,system-ui,sans-serif!important;border:1px solid var(--sc-bd);border-radius:5px;padding:3px 6px;color:var(--sc-mut);background:var(--sc-solid)}',
'.im-sc-icon{width:36px;height:34px;padding:0;justify-content:center}',
'.im-sc-cycle{border-color:var(--sc-bd)}.im-sc-setbtn{border-color:var(--sc-bd)}.im-sc-aa{font:700 15px/1 Inter,system-ui,sans-serif!important;letter-spacing:-.3px}',
'.im-sc-signup{background:var(--sc-sel);color:var(--sc-sel-ink);font-weight:600}',
'html body .im-sc .im-sc-signup,html body .im-sc .im-sc-signup:visited{background:var(--sc-sel);color:var(--sc-sel-ink)!important}',
'html body .im-sc .im-sc-signup:hover{background:var(--sc-sel);color:var(--sc-sel-ink)!important;opacity:.92}',
'.im-sc-signup[hidden],.im-sc-menu[hidden]{display:none}',
'.im-sc-acct.is-in{border-color:var(--sc-bd)}',
// Display settings: theme and reading font in one small panel.
'.im-sc-setwrap{position:relative}',
'.im-sc-setpanel{position:absolute;top:calc(100% + 6px);right:0;width:260px;padding:14px;background:var(--sc-solid);border:1px solid var(--sc-bd);border-radius:12px;box-shadow:0 12px 32px rgba(15,23,42,.14);z-index:10000}',
'.im-sc-setpanel[hidden]{display:none}',
'.im-sc-setpanel h3{font-size:11px;letter-spacing:1.2px;text-transform:uppercase;color:var(--sc-mut);margin:0 0 8px;font-weight:700}',
'.im-sc-setpanel h3+*{margin-bottom:14px}',
'.im-sc-theme{display:flex;gap:2px;background:color-mix(in srgb,var(--sc-fg) 6%,transparent);border:1px solid var(--sc-bd);border-radius:9px;padding:3px}',
'.im-sc-tbtn{flex:1;height:34px;border:0;border-radius:6px;background:transparent;color:var(--sc-fg);cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:6px;font:500 13px/1 inherit}',
'html body .im-sc-tbtn[aria-pressed="true"]{background:var(--sc-sel);color:var(--sc-sel-ink)!important}',
'.im-sc-tbtn[aria-pressed="true"] .im-sc-i{opacity:1}',
// The bar shows device, light and dark side by side. Where they do not fit,
// one button steps through the three.
'.im-sc-right>.im-sc-theme{flex:none;padding:2px}.im-sc-right>.im-sc-theme .im-sc-tbtn{flex:none;width:32px;height:28px;padding:0}',
'@media(min-width:601px){.im-sc-cycle{display:none}}',
GUEST ? '@media(max-width:600px){.im-sc-cycle{display:none}}@media(max-width:700px){.im-sc-bar .im-sc-right>a.im-sc-icon,.im-sc-bar .im-sc-acct{display:none}}@media(max-width:380px){.im-sc-right>.im-sc-theme{display:none}.im-sc-cycle{display:inline-flex}}' : '@media(max-width:600px){.im-sc-right>.im-sc-theme{display:none}}',
'.im-sc-setpanel .im-sc-btn{width:100%;height:40px;border-color:var(--sc-bd)}',
'.im-sc-setpanel .im-sc-btn[aria-pressed="true"]{border-color:var(--sc-sel);background:color-mix(in srgb,var(--sc-sel) 14%,transparent)}',
'.im-sc-setpanel{width:300px;max-height:calc(100vh - 64px);overflow-y:auto;overscroll-behavior:contain}',
'.im-sc-setpanel .im-sc-a11y-list{display:grid;gap:6px;margin-bottom:14px}',
'.im-sc-setpanel .im-sc-a11y-list .im-sc-btn{justify-content:flex-start;gap:10px;font-weight:500}',
'.im-sc-tick{width:16px;height:16px;flex:none;border:1.5px solid var(--sc-mut);border-radius:4px;display:inline-flex;align-items:center;justify-content:center}',
'.im-sc-btn[aria-pressed="true"] .im-sc-tick{background:var(--sc-sel);border-color:var(--sc-sel)}',
'.im-sc-btn[aria-pressed="true"] .im-sc-tick::after{content:"";width:8px;height:4px;border:solid var(--sc-sel-ink);border-width:0 0 2px 2px;transform:translateY(-1px) rotate(-45deg)}',
'.im-sc-size{display:flex;gap:2px;background:color-mix(in srgb,var(--sc-fg) 6%,transparent);border:1px solid var(--sc-bd);border-radius:9px;padding:3px;margin-bottom:14px}',
'.im-sc-size button{flex:1;height:36px;border:0;border-radius:6px;background:transparent;color:var(--sc-fg);cursor:pointer;font-family:inherit;font-weight:600;line-height:1}',
'html body .im-sc-size button[aria-pressed="true"]{background:var(--sc-sel);color:var(--sc-sel-ink)!important}',
'.im-sc-size button:focus-visible{outline:2px solid var(--sc-sel);outline-offset:2px}',
'.im-sc-reset{width:100%;height:38px;border:0;background:transparent;color:var(--sc-ink);font:600 13.5px/1 inherit;text-decoration:underline;cursor:pointer}',
// The choices themselves, on every page that loads this script.
'html.im-a11y-text-1 body{zoom:1.15}html.im-a11y-text-2 body{zoom:1.3}',
'html.im-a11y-spacing body :is(p,li,dd,dt,td,th,blockquote,figcaption,label,summary){line-height:1.8!important;letter-spacing:.04em!important;word-spacing:.12em!important}',
'html.im-a11y-links body a:not(.im-sc-btn):not(.im-sc-crumb){text-decoration:underline!important;text-underline-offset:2px}',
'html.im-a11y-motion *,html.im-a11y-motion *::before,html.im-a11y-motion *::after{animation-duration:.001ms!important;animation-iteration-count:1!important;transition-duration:.001ms!important;scroll-behavior:auto!important}',
'html.im-a11y-focus :focus-visible{outline:3px solid #B45309!important;outline-offset:3px!important;box-shadow:0 0 0 6px rgba(245,158,11,.45)!important}',

// Narrower screens: the keyboard hint goes, then the search label, then the
// season button and the wordmark, and under 1024px the groups move into the Menu
// sheet. Every page folds at the same width and shows the same items: until 26
// December 2026 a page in a section swapped its menu for a "Section" link.
'@media(max-width:1619px){.im-sc-kbd,.im-sc-search .im-sc-label{display:none}.im-sc-search{min-width:0;padding:0 9px}}',
// A laptop: the items sit closer, Log in is its icon and the season button is short.
'@media(min-width:1261px) and (max-width:1439px){.im-sc-bar{gap:8px}.im-sc-right{gap:4px}.im-sc-dd-btn,.im-sc-top{padding:0 7px}.im-sc-acct .im-sc-label{display:none}.im-sc-acct{padding:0 9px}.im-sc-bar :is(.im-sc-season,.im-sc-shop){margin-left:4px;padding:0 9px}}@media(min-width:1261px) and (max-width:1330px){.im-sc-bar .im-sc-season-w{display:none}}',
'@media(min-width:1024px) and (max-width:1260px){.im-sc-bar{gap:6px}.im-sc-right{gap:3px}.im-sc-dd-btn,.im-sc-top{padding:0 6px;font-size:13.5px}.im-sc-nav{gap:0}.im-sc-bar .im-sc-season{display:none}.im-sc-bar .im-sc-shop{margin-left:4px;padding:0 9px;font-size:13.5px}.im-sc-right>.im-sc-theme{display:none}.im-sc-cycle{display:inline-flex!important}}@media(min-width:1024px) and (max-width:1100px){.im-sc-bar .im-sc-site{display:none}}',
'@media(max-width:1060px){.im-sc-search .im-sc-label,.im-sc-acct .im-sc-label{display:none}.im-sc-search,.im-sc-acct{padding:0 9px}}',
'@media(min-width:1024px){.im-sc-menu{display:none!important}}',
'@media(max-width:1023px){.im-sc-nav{display:none}}@media(max-width:960px){.im-sc-bar .im-sc-site{display:none}}',
'@media(max-width:600px){.im-sc-bar{gap:6px;padding:0 10px}.im-sc-right{gap:2px}.im-sc-btn{padding:0 8px}.im-sc-signup{display:none}.im-sc-menu .im-sc-label{display:none}}',
// Menu sheet
'.im-sc-sheet-wrap{position:fixed;inset:0;z-index:10001}',
'.im-sc-sheet-wrap[hidden]{display:none}',
'.im-sc-scrim{position:absolute;inset:0;background:rgba(15,23,42,.45)}',
'.im-sc-sheet{position:absolute;top:0;right:0;bottom:0;width:min(420px,92vw);overflow-y:auto;overscroll-behavior:contain;background:var(--sc-solid);color:var(--sc-fg);',
 "border-left:1px solid var(--sc-bd);box-shadow:-12px 0 40px rgba(15,23,42,.25);padding:14px 20px 32px;font-family:'Inter',system-ui,-apple-system,sans-serif}",
'.im-sc-sheet-head{display:flex;align-items:center;justify-content:space-between;margin:0 0 6px}',
'.im-sc-sheet-head h2{font-size:15px;font-weight:800;margin:0;color:var(--sc-fg)}',
'.im-sc-close{width:44px;height:44px;border:0;border-radius:10px;background:transparent;color:var(--sc-fg);cursor:pointer;display:inline-flex;align-items:center;justify-content:center}',
'.im-sc-close:hover{background:color-mix(in srgb,var(--sc-acc) 12%,transparent)}',
'.im-sc-close .im-sc-i{width:20px;height:20px}',
// The phone menu is one short list of sections; each opens its own page of
// links with a Back button, so the sheet never scrolls past one screen.
'.im-sc-pane[hidden]{display:none}',
'.im-sc-rows{list-style:none;margin:12px 0 0;padding:0;border-top:1px solid var(--sc-bd)}',
'.im-sc-pane h3+.im-sc-rows{margin-top:4px}',
'.im-sc-rows li{border-bottom:1px solid var(--sc-bd)}',
'.im-sc-row{display:flex;align-items:center;gap:10px;width:100%;min-height:60px;padding:8px 0;border:0;background:none;color:var(--sc-fg);font:inherit;text-align:left;cursor:pointer}',
'.im-sc-row:hover .im-sc-row-t{color:var(--sc-ink)}',
'.im-sc-row:focus-visible,.im-sc-back:focus-visible{outline:2px solid var(--sc-sel);outline-offset:2px;border-radius:6px}',
'.im-sc-row-tx{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}',
'.im-sc-row-t{font-size:15.5px;font-weight:700}',
'.im-sc-row-h{font-size:12.5px;color:var(--sc-mut);line-height:1.35}',
'.im-sc-row-here{font-size:10.5px;font-weight:700;letter-spacing:.6px;text-transform:uppercase;color:var(--sc-ink);margin-left:6px}',
'.im-sc-row .im-sc-chev{width:18px;height:18px;flex:none;color:var(--sc-mut)}',
'.im-sc-back{display:inline-flex;align-items:center;gap:4px;min-height:44px;padding:0 10px 0 2px;border:0;background:none;color:var(--sc-ink);font:inherit;font-size:14px;font-weight:600;cursor:pointer}',
'.im-sc-back .im-sc-chev{width:18px;height:18px}',
'.im-sc-pane h3{font-size:20px;font-weight:800;margin:6px 0 8px;color:var(--sc-fg)}',
'.im-sc-links{list-style:none;margin:0;padding:0}',
'.im-sc-links li{border-bottom:1px solid var(--sc-bd)}',
'.im-sc-links li:last-child{border-bottom:0}',
'.im-sc-sheet :is(.im-sc-links,.im-sc-rows) a{flex-direction:column;align-items:flex-start;justify-content:center;gap:2px;min-height:52px;padding:6px 0}',
'.im-sc-sheet .im-sc-lt{font-size:15px;font-weight:600}',
'.im-sc-sheet .im-sc-ld{font-size:12.5px;color:var(--sc-mut);font-weight:400}',
'.im-sc-sheet :is(.im-sc-links,.im-sc-rows) a,.im-sc-sheet :is(.im-sc-links,.im-sc-rows) a:hover{text-decoration:none}',
'.im-sc-sheet a:hover .im-sc-lt{color:var(--sc-ink);text-decoration:underline}',
'.im-sc-sheet a[aria-current=page] .im-sc-lt{color:var(--sc-ink);font-weight:700}',
'.im-sc-sheet a{display:flex;align-items:center;min-height:40px;color:var(--sc-fg);text-decoration:none;font-size:14px;font-weight:500}',
'.im-sc-sheet a:hover{color:var(--sc-ink);text-decoration:underline}',
'.im-sc-tour-row{margin:10px 0 4px}',
'.im-sc-sheet-acct{display:flex;gap:8px;margin:6px 0 4px}.im-sc-sheet-acct a{flex:1;justify-content:center;border:1px solid var(--sc-bd);border-radius:8px}',
'.im-sc-cookie-set{background:none;border:0;padding:0;color:var(--sc-mut);font:inherit;text-decoration:underline;cursor:pointer}',
'.im-sc-cookie-set:hover{color:var(--sc-ink)}',
'.im-sc-cookie-set:focus-visible{outline:2px solid var(--sc-sel);outline-offset:2px}',
'.im-sc-dot{display:inline-block;width:6px;height:6px;border-radius:50%;background:#D97706;margin-left:6px;vertical-align:middle}',
// footer
'.im-sc-foot{background:var(--sc-bg);border-top:1px solid var(--sc-bd);color:var(--sc-fg);font-family:\'Inter\',system-ui,sans-serif;padding:24px clamp(16px,3vw,48px) 20px;margin-top:48px}',
'html[data-theme="dark"] .im-sc-foot,html.dark .im-sc-foot{--sc-bg:#0B1120}',
// Phone first: the brand, then one closed row per column. From 700px four
// columns, from 1100px the brand on a row of its own above all eight.
// A course's fixed sidebar reaches the bottom of the window, so without this it
// covers the first footer columns. Wide screens only: on a phone the sidebar is a
// drawer that has to open over the footer.
'@media(min-width:1025px){body:has(.sidebar) .im-sc-foot{position:relative;z-index:1002;background:var(--sc-solid)}}',
'.im-sc-foot-in{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 20px}',
'.im-sc-foot-brand,.im-sc-foot-col[open]{grid-column:1/-1}',
'.im-sc-foot-brand{margin-bottom:14px}',
'.im-sc-foot-brand .im-sc-site{font-size:18px}',
'.im-sc-foot-brand p{margin:6px 0 0;color:var(--sc-mut);font-size:13px;line-height:1.55}',
'.im-sc-foot-col h3{font-size:11px;letter-spacing:1.2px;text-transform:uppercase;color:var(--sc-mut);margin:0;font-weight:700}',
'.im-sc-foot-col summary{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:40px;list-style:none;cursor:pointer;border-top:1px solid var(--sc-bd)}',
'.im-sc-foot-col summary::-webkit-details-marker{display:none}',
'.im-sc-foot-col summary::after{content:"";flex:none;width:7px;height:7px;margin-right:4px;border-right:2px solid var(--sc-mut);border-bottom:2px solid var(--sc-mut);transform:rotate(45deg);transition:transform .15s}',
'.im-sc-foot-col[open] summary::after{transform:rotate(-135deg)}',
'.im-sc-foot-col summary:focus-visible{outline:2px solid var(--sc-sel);outline-offset:2px;border-radius:4px}',
'.im-sc-foot-in{border-bottom:1px solid var(--sc-bd)}',
'.im-sc-foot-links{padding:0 0 8px}',
'.im-sc-foot-col a{display:flex;align-items:center;min-height:40px;color:var(--sc-fg);text-decoration:none;font-size:14px;font-weight:500}',
'.im-sc-foot-col a:hover{color:var(--sc-ink);text-decoration:underline}',
'.im-sc-foot-col a:focus-visible{outline:2px solid var(--sc-sel);outline-offset:2px;border-radius:4px}',
'@media(min-width:700px){.im-sc-foot-in{grid-template-columns:repeat(4,minmax(0,1fr));gap:10px 24px;border-bottom:0}.im-sc-foot-brand{margin-bottom:0}',
 '.im-sc-foot-col[open]{grid-column:auto}.im-sc-foot-col summary{justify-content:flex-start;gap:8px;min-height:32px;border-top:0}',
 '.im-sc-foot-col summary:hover h3{color:var(--sc-fg)}.im-sc-foot-links{padding:2px 0 6px}',
 '.im-sc-foot-col a{display:block;min-height:0;font-size:13.5px;line-height:24px}}',
'@media(min-width:700px) and (max-width:768px) and (pointer:coarse){.im-sc-foot-col a{display:flex;min-height:40px}}',
'@media(min-width:1100px){.im-sc-foot-in{grid-template-columns:minmax(0,1.3fr) repeat(7,minmax(0,1fr));gap:16px 16px}.im-sc-foot-col a{font-size:13px}',
 '.im-sc-foot-brand{display:flex;align-items:baseline;gap:8px 16px;flex-wrap:wrap}.im-sc-foot-brand p{margin:0}}',
'@media(prefers-reduced-motion:reduce){.im-sc-foot-col summary::after{transition:none}}',
'.im-sc-foot-contact{margin:18px 0 0;color:var(--sc-mut);font-size:13px;line-height:1.6}',
'.im-sc-foot-contact a{color:var(--sc-ink);text-decoration:underline}',
'.im-sc-foot-contact a:hover{text-decoration-thickness:2px}',
'.im-sc-foot-meta{margin:16px 0 0;padding-top:14px;border-top:1px solid var(--sc-bd);color:var(--sc-mut);',
 'font-size:12px;display:flex;flex-wrap:wrap;gap:8px 18px;justify-content:space-between;align-items:center}',
'@media(max-width:699px){.im-sc-foot-meta{gap:0 18px;margin-top:10px;padding-top:10px}.im-sc-foot-contact{margin-top:14px}}',
// Consent notice: one slim strip along the bottom edge, text and buttons on a
// single line where they fit. It never covers the page with a scrim, and the
// floating buttons are lifted above it.
// Related work: written into the page by scripts/build-related-work.py.
'.im-rel{display:block;box-sizing:border-box;width:min(1100px,calc(100% - 32px));margin:40px auto 24px;padding:18px 20px 16px;background:var(--sc-solid);border:1px solid var(--sc-bd);border-radius:10px;text-align:left}',
'.im-rel:has(+.back){width:auto}',
'html body .im-rel h2{margin:0 0 10px;padding:0;border:0;font:700 18px/1.3 Amaranth,Inter,system-ui,sans-serif;color:var(--sc-fg);text-align:left}',
'html body .im-rel ul{list-style:none;margin:0;padding:0;display:grid;gap:14px 28px;grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr))}',
'html body .im-rel li{margin:0;padding:0;font-size:14px;line-height:1.5;color:var(--sc-mut)}',
'html body .im-rel li::before{content:none}',
'html body .im-rel li a{display:block;font-weight:600;font-size:15px}',
'html body .im-rel li span{display:block;color:var(--sc-mut)}',
'html body .im-rel p{margin:14px 0 0;font-size:14px}',
'html body .im-rel a{color:var(--sc-ink)!important;text-decoration:underline;text-underline-offset:2px}',
'.im-rel a:focus-visible{outline:2px solid var(--sc-sel);outline-offset:2px}',
'.im-sc-consent{position:fixed;left:0;right:0;bottom:0;z-index:9997;background:var(--sc-solid);color:var(--sc-fg);border-top:1px solid var(--sc-bd);',
 "box-shadow:0 -4px 16px rgba(15,23,42,.10);padding:8px 16px;font:400 13px/1.45 'Inter',system-ui,-apple-system,sans-serif;",
 'display:flex;align-items:center;justify-content:center;gap:8px 16px;flex-wrap:wrap}',
'.im-sc-consent p{margin:0;max-width:720px;color:inherit}',
'.im-sc-consent a{color:var(--sc-ink);text-decoration:underline}',
'.im-sc-consent div{display:flex;gap:8px;flex:0 0 auto}',
'.im-sc-consent button{min-height:36px;min-width:88px;padding:0 14px;border-radius:8px;font:600 13px/1 inherit;cursor:pointer;border:1px solid var(--sc-sel)}',
'html body .im-sc-consent button.is-yes{background:var(--sc-sel)!important;color:var(--sc-sel-ink)!important}',
'html body .im-sc-consent button.is-no{background:transparent!important;color:var(--sc-fg)!important}',
'@media(max-width:600px){.im-sc-consent{padding:8px 12px}.im-sc-consent div{flex:1 1 100%}.im-sc-consent button{flex:1;min-height:40px}}',
// Touch targets and form fields on a phone. Footer links were 29px tall and the
// contact and cookie links 16 to 20px, under the 24px minimum and well under the
// 44px that thumbs need; a form field under 16px makes iOS zoom the page on focus.
'@media(max-width:768px){.im-sc-foot-contact a,.im-sc-cookie-set{display:inline-flex;align-items:center;min-height:40px;padding:0 6px}}',
'@media(max-width:768px) and (pointer:coarse){input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=file]):not([type=color]):not([type=hidden]),select,textarea{font-size:16px!important}}',
// The share button waits until the reader has scrolled past the first screen,
// so nothing but the consent strip covers the opening of a page.
'#im-wa-fab.im-wa-wait{display:none!important}',
'#im-wa-fab.im-wa-yield{opacity:0!important;pointer-events:none!important}',
// On a 101 deck the slide controls sit along the bottom edge, so the card goes
// under the top bar instead of covering them.
'.im-sc-consent.is-deck{top:56px;bottom:auto!important;border-top:0;border-bottom:1px solid var(--sc-bd)}',
'@media(prefers-reduced-motion:reduce){.im-sc *{transition:none!important}}',
'.im-sc-inv{filter:invert(.92) hue-rotate(180deg)}',
// reconcile app-like pages (course shells): kill dead reserved padding + offset fixed sidebar/progress below the 46px bar
'body.im-sc-on{padding-top:0!important}',
'body.im-sc-on .sidebar{top:46px!important;height:calc(100dvh - 46px)!important}',
'body.im-sc-on .sidebar-overlay{top:46px!important}',
'body.im-sc-on .reading-progress{top:46px!important}',
// One theme control per page (L1). Once the bar carries its theme group, the
// page's own copies are duplicates: the 101 deck pill (#theme-bar), the Free
// Studio and handout selectors, and the flagship toggles. The bar writes every
// key those controls read (see applyTheme), so hiding them loses nothing.
'body.im-sc-on.im-sc-has-theme #theme-bar,body.im-sc-on.im-sc-has-theme .theme-selector,body.im-sc-on.im-sc-has-theme .im-theme-selector,',
 'body.im-sc-on.im-sc-has-theme .theme-toggle,body.im-sc-on.im-sc-has-theme #theme-toggle,body.im-sc-on.im-sc-has-theme #themeToggle{display:none!important}',
// The chrome hides itself on paper.
//
// It has to be here rather than in each page's own print stylesheet, because
// build() above DELETES the legacy chrome -- .im-topbar, .site-header, .header,
// footer, .im-footer -- and injects its own under .im-sc names. Sixty pages
// still tell the printer to hide the old names, so those rules match nothing
// and the nav bar and footer printed on every lab worksheet, practice pack and
// companion tool: 60 of 60 measured, 22 nav links each (#1080). Any page added
// later inherits this instead of needing its own copy, which is the point --
// sixty copies of a name is how the last rename got lost.
// Page titles and section headings share the homepage's Amaranth, so every
// page reads as one family; h3 and below stay in the running-text Inter.
// build() sets .im-sc-type only on pages that do not carry their own type
// (slide decks, games and the print handouts keep theirs). Skipped for the
// reading font, which must win, and for pages in another language, because
// Amaranth has Latin letters only and would push Indian scripts onto a
// fallback face instead of the page's own Noto.
"html:not(.im-dyslexic):is([lang^=en],:not([lang])) body.im-sc-type :is(h1,h2):not(.im-sc *){font-family:'Amaranth','Inter',system-ui,-apple-system,sans-serif!important}",
'@media print{.im-sc,.im-sc-bar,.im-sc-foot,.im-sc-consent,#im-wa-fab{display:none!important}body.im-sc-on{padding-top:0!important}}'
    ].join('');
  }
  function injectCss() {
    if (document.getElementById('im-sc-style')) return;
    var st = document.createElement('style'); st.id = 'im-sc-style'; st.textContent = css();
    // In a guest page the style travels with the bar: PolicyDhara swaps <head>
    // on every page change and would drop it.
    (GUEST ? slot : document.head).appendChild(st);
  }

  // ── Icons: inline SVG, drawn in currentColor ───────────────────────
  // These used to be Sargam SVGs fetched from jsDelivr with onerror hiding the
  // <img>. With the CDN blocked or slow, Membership, About, Home and the three
  // theme buttons rendered as blank boxes on a phone (M10), and each late or
  // failed load nudged the row (a small layout shift). Every icon is now a few
  // hundred bytes in this file. aria-hidden: the control carries the name.
  function svg(d, cls) {
    return '<svg class="' + (cls || 'im-sc-i') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" '
      + 'stroke-linecap="round" stroke-linejoin="round" width="15" height="15" aria-hidden="true" focusable="false">' + d + '</svg>';
  }
  var I = {
    search: svg('<circle cx="11" cy="11" r="7.5"/><path d="m21 21-4-4"/>'),
    globe: svg('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3Z"/>'),
    star: svg('<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-2.9-5.6 2.9 1.1-6.2L3 9.6l6.2-.9Z"/>'),
    info: svg('<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>'),
    home: svg('<path d="M4 10.5 12 4l8 6.5V20h-5v-6H9v6H4Z"/>'),
    sys: svg('<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>'),
    sun: svg('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>'),
    moon: svg('<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5Z"/>'),
    shop: svg('<path d="M10 11h8m-8 3h4m-4-6h8m2 14H8.4C5.42 22 3 19.58 3 16.6V5m5.4-2h11.2A2.4 2.4 0 0 1 22 5.4v11.2a2.4 2.4 0 0 1-2.4 2.4H8.4A2.4 2.4 0 0 1 6 16.6V5.4A2.4 2.4 0 0 1 8.4 3"/>'), // Sargam, Library_books
    season: svg('<path d="M3 3v18M3 4.927l2.727-.668a9.03 9.03 0 0 1 6.11.657l.107.052a9.03 9.03 0 0 0 5.99.685l3.061-.705L21 15.064l-3.065.705a9.03 9.03 0 0 1-5.991-.684l-.106-.052a9.03 9.03 0 0 0-6.111-.657L3 15.044z"/>'), // Sargam, Flag_alt_4
    menu: svg('<path d="M4 7h16M4 12h16M4 17h16"/>'),
    user: svg('<circle cx="12" cy="8" r="4"/><path d="M4 21c1.2-4 4.3-6 8-6s6.8 2 8 6"/>'),
    close: svg('<path d="M6 6l12 12M18 6 6 18"/>'),
    chev: svg('<path d="m6 9 6 6 6-6"/>'),
    next: svg('<path d="m9 6 6 6-6 6"/>', 'im-sc-i im-sc-chev'),
    prev: svg('<path d="m15 6-6 6 6 6"/>', 'im-sc-i im-sc-chev'),
    a11y: svg('<circle cx="12" cy="12" r="9.5"/><circle cx="12" cy="7.2" r="1.3"/><path d="M7.5 10h9M12 10v4.5M12 14.5l-2.5 4M12 14.5l2.5 4"/>'),
    sliders: svg('<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>')
  };
  var LOGO = GUEST ? BASE + 'logo.png' : '/assets/images/apple-touch-icon.png'; // 7KB vs the 599KB full logo

  // ── Theme (same contract as theme.js) ──────────────────────────────
  // The site has three canonical theme keys depending on the page's age:
  // theme.js reads 'im-theme', the flagship courses and Free Studio read
  // 'impactmojo-theme', and older pages read 'theme'. Writing only one of them
  // meant a reader's choice in this bar was overridden on the next load of any
  // page that reads another, so every key is written, as theme.js does.
  var THEME_KEYS = GUEST ? [slot.getAttribute('data-theme-key') || 'im-theme'] : ['im-theme', 'impactmojo-theme', 'theme', 'imx_theme'];
  function normMode(v) { v = String(v || '').replace(/^ineq-/, ''); return v === 'light' || v === 'dark' || v === 'system' ? v : null; }
  function currentMode() {
    for (var i = 0; i < THEME_KEYS.length; i++) { var v = normMode(store(THEME_KEYS[i])); if (v) return v; }
    return 'system';
  }
  function applyTheme(mode, quiet) {
    if (!quiet) for (var i = 0; i < THEME_KEYS.length; i++) store(THEME_KEYS[i], mode);
    var resolved = mode === 'system'
      ? (window.matchMedia && matchMedia('(prefers-color-scheme:dark)').matches ? 'dark' : 'light')
      : mode;
    // Always the resolved value, as theme.js does: several Free Studio pages are
    // dark by default and only turn light on data-theme="light", so removing
    // the attribute for "system" rendered them dark on a light-mode device.
    root.setAttribute('data-theme', resolved);
    if (GUEST) {
      // The site's own code redraws its charts and maps from this.
      document.dispatchEvent(new CustomEvent('im:theme', { detail: { mode: mode, resolved: resolved } }));
      syncTheme(mode);
      return;
    }
    root.classList.toggle('dark', resolved === 'dark');
    if (document.body) {
      document.body.classList.remove('dark-mode', 'light-mode');
      document.body.classList.add(resolved === 'dark' ? 'dark-mode' : 'light-mode');
    }
    // 101 decks keep their own body classes behind window.setTheme; their
    // "system" resolves to the key written above, so hand it the mode.
    if (document.getElementById('theme-bar') && typeof window.setTheme === 'function') {
      try { window.setTheme(mode); } catch (e) {}
    }
    syncTheme(mode);
    scheduleFloating(30); // a theme can switch a body filter on or off (hostFixed)
  }
  function syncTheme(mode) {
    var btns = document.querySelectorAll('.im-sc-tbtn');
    for (var i = 0; i < btns.length; i++) btns[i].setAttribute('aria-pressed', btns[i].getAttribute('data-m') === mode ? 'true' : 'false');
    // The bar's one-icon switch shows the mode in force and names the next one.
    var c = document.querySelector('[data-im-cycle]');
    if (c) {
      var k = CYCLE.indexOf(mode) < 0 ? 0 : CYCLE.indexOf(mode), next = CYCLE[(k + 1) % 3];
      c.innerHTML = I[CYCLE_ICON[k]];
      c.setAttribute('aria-label', 'Theme: ' + CYCLE_NAME[k] + '. Switch to ' + CYCLE_NAME[(k + 1) % 3].toLowerCase());
      c.title = 'Theme: ' + CYCLE_NAME[k];
      c.setAttribute('data-next', next);
    }
  }
  var CYCLE = ['system', 'light', 'dark'], CYCLE_ICON = ['sys', 'sun', 'moon'], CYCLE_NAME = ['System', 'Light', 'Dark'];
  function themeGroup(withText) {
    function b(m, icon, label) {
      return '<button class="im-sc-tbtn" type="button" data-m="' + m + '" title="' + label + '" aria-label="' + label + ' theme">'
        + icon + (withText ? '<span>' + label + '</span>' : '') + '</button>';
    }
    return '<div class="im-sc-theme" role="group" aria-label="Theme">' + b('system', I.sys, 'System') + b('light', I.sun, 'Light') + b('dark', I.moon, 'Dark') + '</div>';
  }

  // ── Sign-in state, without waiting on the network ──────────────────
  // auth.js (window.ImpactMojoAuth) is on a minority of pages and resolves its
  // session asynchronously. The Supabase client keeps the session in
  // localStorage, so reading it there gives the right answer at first paint;
  // authStateChanged corrects it if auth.js later finds otherwise.
  function hasToken(raw) {
    try { var v = JSON.parse(raw); return !!(v && (v.access_token || (v.currentSession && v.currentSession.access_token))); } catch (e) { return false; }
  }
  function signedIn() {
    try { if (window.ImpactMojoAuth && window.ImpactMojoAuth.user) return true; } catch (e) {}
    try {
      if (hasToken(localStorage.getItem('impactmojo-auth'))) return true;
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (k && k.indexOf('sb-') === 0 && /-auth-token$/.test(k) && hasToken(localStorage.getItem(k))) return true;
      }
    } catch (e) {}
    return false;
  }
  function syncAccount(force) {
    var a = document.querySelector('.im-sc-acct'); if (!a) return;
    var inn = typeof force === 'boolean' ? force : signedIn();
    var label = inn ? 'My account' : 'Log in';
    a.href = SITE + (inn ? '/account.html' : '/login.html');
    a.setAttribute('aria-label', label);
    a.classList.toggle('is-in', inn);
    a.querySelector('.im-sc-label').textContent = label;
    document.querySelectorAll('.im-sc-signup').forEach(function (b) { b.hidden = inn; });
    var sa = document.querySelector('[data-sheet-acct]');
    if (sa) { sa.textContent = label; sa.href = a.href; }
  }

  // ── Accessibility menu ─────────────────────────────────────────────
  function syncA11y() {
    var v = a11yGet(), t = v.text === 1 || v.text === 2 ? v.text : 0;
    document.querySelectorAll('[data-a11y-text]').forEach(function (b) { b.setAttribute('aria-pressed', String(+b.getAttribute('data-a11y-text') === t)); });
    document.querySelectorAll('[data-a11y]').forEach(function (b) { b.setAttribute('aria-pressed', String(!!v[b.getAttribute('data-a11y')])); });
  }
  function a11ySet(v) {
    store(A11Y_KEY, JSON.stringify(v));
    a11yApply(v); syncA11y(); scheduleFloating(60);
  }
  function wireA11y(bar) {
    bar.querySelectorAll('[data-a11y-text]').forEach(function (b) {
      b.addEventListener('click', function () { var v = a11yGet(); v.text = +b.getAttribute('data-a11y-text'); a11ySet(v); });
    });
    bar.querySelectorAll('[data-a11y]').forEach(function (b) {
      b.addEventListener('click', function () { var v = a11yGet(), k = b.getAttribute('data-a11y'); v[k] = !v[k]; a11ySet(v); });
    });
    bar.querySelector('[data-a11y-reset]').addEventListener('click', function () {
      a11ySet({});
      if (root.classList.contains(DYS_CLS)) toggleDys();
      applyTheme('system');
    });
    syncA11y();
  }

  // ── Header groups and the settings panel ───────────────────────────
  // Disclosure buttons: one panel open at a time; a click outside, Escape or
  // moving focus out closes it, and Escape returns focus to its button.
  function wireDropdowns(bar) {
    var btns = [].slice.call(bar.querySelectorAll('.im-sc-dd-btn,.im-sc-setbtn'));
    function panel(b) { return document.getElementById(b.getAttribute('aria-controls')); }
    function closeAll(except) {
      btns.forEach(function (b) {
        if (b === except) return;
        b.setAttribute('aria-expanded', 'false');
        var p = panel(b); if (p) p.hidden = true;
      });
    }
    btns.forEach(function (b) {
      b.addEventListener('click', function (e) {
        e.stopPropagation();
        var open = b.getAttribute('aria-expanded') !== 'true';
        closeAll(b);
        b.setAttribute('aria-expanded', open ? 'true' : 'false');
        var p = panel(b); if (p) p.hidden = !open;
      });
      // With a pointer, moving across the groups opens the next one while
      // another is already open, the way a menu bar behaves.
      if (b.classList.contains('im-sc-dd-btn')) b.addEventListener('mouseenter', function () {
        if (!btns.some(function (o) { return o !== b && o.classList.contains('im-sc-dd-btn') && o.getAttribute('aria-expanded') === 'true'; })) return;
        closeAll(b); b.setAttribute('aria-expanded', 'true'); var p = panel(b); if (p) p.hidden = false;
      });
    });
    document.addEventListener('click', function (e) {
      if (!e.target.closest('.im-sc-dd,.im-sc-setwrap')) closeAll();
    });
    bar.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      var open = btns.filter(function (b) { return b.getAttribute('aria-expanded') === 'true'; })[0];
      if (open) { e.preventDefault(); closeAll(); open.focus(); }
    });
    bar.addEventListener('focusout', function (e) {
      if (!e.relatedTarget || !bar.contains(e.relatedTarget)) closeAll();
    });
  }

  // ── Search, from the bar and from Ctrl/Cmd+K on every page ─────────
  // search.js ships on a minority of pages, so it is loaded on first use.
  // Where it is already on the page it binds Ctrl/Cmd+K itself, and this
  // handler stands aside.
  function openSearch() {
    if (window.ImpactMojoSearch && window.ImpactMojoSearch.open) return window.ImpactMojoSearch.open();
    if (document.getElementById('im-search-loader')) return;
    var s = document.createElement('script');
    s.id = 'im-search-loader';
    s.src = '/js/search.js';
    s.onload = function () {
      if (window.ImpactMojoSearch && window.ImpactMojoSearch.open) window.ImpactMojoSearch.open();
    };
    document.head.appendChild(s);
  }
  function wireSearchKey() {
    document.addEventListener('keydown', function (e) {
      if (!(e.ctrlKey || e.metaKey) || e.altKey || String(e.key).toLowerCase() !== 'k') return;
      if (window.ImpactMojoSearch) return; // search.js handles its own shortcut
      e.preventDefault();
      openSearch();
    });
  }

  // ── Build ──────────────────────────────────────────────────────────
  function build() {
    if (!GUEST) {
    harvestFresh();
    // 1. remove legacy chrome (broad: catches the many header/footer patterns across the site)
    var sel = '.im-topbar,#imTopbar,.top-nav,.site-header,header.header,.navbar,.site-nav,.main-nav,'
            + '.nav-container,.masthead,header.mobile-header,.mobile-header,'
            + 'footer,.footer,.foot,.site-footer,.im-footer';
    var kill = [].slice.call(document.querySelectorAll(sel));
    // also any top-level <header>/<nav> that's a direct child of <body> (the site bar)
    [].slice.call(document.body.children).forEach(function (el) {
      var t = el.tagName; if ((t === 'HEADER' || t === 'NAV') && kill.indexOf(el) === -1) kill.push(el);
    });
    for (var i = 0; i < kill.length; i++) { if (kill[i].closest && kill[i].closest('.im-sc')) continue; kill[i].parentNode && kill[i].parentNode.removeChild(kill[i]); }

    // 2. state classes (styles are already in from boot)
    document.body.classList.add('im-sc-on', 'im-sc-has-theme');
    if (!/^\/(games|handouts)\/|^\/101-courses\/(native\/)?(?!index(\.html)?$)[^/]+$/i.test(location.pathname)) document.body.classList.add('im-sc-type');

    }

    // 3. top bar
    var mac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent || '');
    var bar = document.createElement('div');
    bar.className = 'im-sc im-sc-bar'; bar.setAttribute('role', 'navigation'); bar.setAttribute('aria-label', GUEST ? 'ImpactMojo' : 'Site');
    bar.innerHTML =
      '<a class="im-sc-crumb" href="' + SITE + '/" aria-label="ImpactMojo home">' +
        '<img alt="" width="24" height="24">' +
        '<span class="im-sc-site">ImpactMojo</span>' +
      '</a>' +
      '<div class="im-sc-nav">' + menuHtml() + '</div>' +
      '<span class="im-sc-spacer"></span>' +
      '<div class="im-sc-right">' +
        (GUEST ? '<a class="im-sc-btn im-sc-icon" href="' + SITE + '/catalog.html" aria-label="Search the ImpactMojo catalogue" title="Search the ImpactMojo catalogue">' + I.search + '</a>' :
        '<button class="im-sc-btn im-sc-lang im-sc-icon" type="button" aria-label="Language">' + I.globe + '</button>' +
        '<button class="im-sc-btn im-sc-search" type="button" aria-label="Search ' + (mac ? '&#8984;K' : 'Ctrl K') + '">' + I.search + '<span class="im-sc-label">Search</span> ' +
          '<kbd class="im-sc-kbd" aria-hidden="true">' + (mac ? '&#8984;K' : 'Ctrl K') + '</kbd></button>') +
        themeGroup(false) +
        '<button class="im-sc-btn im-sc-icon im-sc-cycle" type="button" data-im-cycle></button>' +
        '<div class="im-sc-setwrap">' +
          '<button class="im-sc-btn im-sc-icon im-sc-setbtn" type="button" aria-expanded="false" aria-controls="im-sc-setpanel" aria-label="Accessibility and display" title="Accessibility"><span class="im-sc-aa" aria-hidden="true">Aa</span></button>' +
          '<div class="im-sc-setpanel" id="im-sc-setpanel" role="region" aria-label="Accessibility and display" hidden>' +
            '<h3>Theme</h3>' + themeGroup(true) +
            '<h3 id="im-sc-size-h">Text size</h3><div class="im-sc-size" role="group" aria-labelledby="im-sc-size-h">' +
              '<button type="button" data-a11y-text="0" aria-pressed="false" aria-label="Default text size" style="font-size:13px">A</button>' +
              '<button type="button" data-a11y-text="1" aria-pressed="false" aria-label="Larger text" style="font-size:16px">A</button>' +
              '<button type="button" data-a11y-text="2" aria-pressed="false" aria-label="Largest text" style="font-size:19px">A</button></div>' +
            '<h3>Reading</h3><div class="im-sc-a11y-list">' +
              '<button class="im-sc-btn" type="button" data-im-dys aria-pressed="false"><span class="im-sc-tick" aria-hidden="true"></span>Dyslexia-friendly font</button>' +
              '<button class="im-sc-btn" type="button" data-a11y="spacing" aria-pressed="false"><span class="im-sc-tick" aria-hidden="true"></span>Wider line and letter spacing</button>' +
              '<button class="im-sc-btn" type="button" data-a11y="links" aria-pressed="false"><span class="im-sc-tick" aria-hidden="true"></span>Underline every link</button>' +
              '<button class="im-sc-btn" type="button" data-a11y="motion" aria-pressed="false"><span class="im-sc-tick" aria-hidden="true"></span>Reduce motion</button>' +
              '<button class="im-sc-btn" type="button" data-a11y="focus" aria-pressed="false"><span class="im-sc-tick" aria-hidden="true"></span>Stronger focus outline</button>' +
            '</div>' +
            '<button class="im-sc-reset" type="button" data-a11y-reset>Reset all</button>' +
            // A guest has no footer of ours, and its Menu button is hidden on a wide
            // screen, so Cookie settings sits in the panel every width has.
            (GUEST && HAS_GA ? '<button class="im-sc-reset" type="button" data-im-cookies>Cookie settings</button>' : '') +
          '</div>' +
        '</div>' +
        '<a class="im-sc-btn im-sc-acct" href="' + SITE + '/login.html" aria-label="Log in">' + I.user + '<span class="im-sc-label">Log in</span></a>' +
        '<a class="im-sc-btn im-sc-signup" href="' + SITE + '/signup.html">Sign up free</a>' +
        '<button class="im-sc-btn im-sc-menu" type="button" aria-expanded="false" aria-controls="im-sc-sheet" aria-haspopup="dialog" aria-label="Menu">' + I.menu + '<span class="im-sc-label">Menu</span></button>' +
      '</div>';
    // Set as a property: a guest's logo address comes from its script tag.
    bar.querySelector('.im-sc-crumb img').src = LOGO;
    if (GUEST) {
      [].slice.call(slot.children).forEach(function (el) { if (el.id !== 'im-sc-style') slot.removeChild(el); });
      slot.appendChild(bar);
    } else document.body.insertBefore(bar, document.body.firstChild);

    // A 101 deck's stage (#deck) is fixed to the whole window, so on a laptop
    // the bar covered the top of every slide: 46px of it on a 16:9 screen,
    // which is the slide header. Start the stage below the bar; each deck
    // sizes its slide to #deck's height, so a resize event re-fits it. Phones
    // (820px and under) read decks as a scrolling page and are left alone.
    if (isDeck) {
      var fitDeck = function () {
        var d = document.getElementById('deck');
        if (!d) return;
        var wide = window.innerWidth > 820;
        var top = wide ? Math.round(bar.getBoundingClientRect().bottom) + 'px' : '';
        d.style.background = wide ? '#111' : '';
        // The deck's own resize handler ran before this one, so if the stage
        // moved it measured the old height: fire once more.
        if (d.style.top !== top) { d.style.top = top; window.dispatchEvent(new Event('resize')); }
      };
      window.addEventListener('resize', fitDeck);
      fitDeck();
    }

    // 4. footer. Not on a 101 deck (isDeck): a deck fills the screen and has
    // its own footer line, so this one sat behind the slides on a laptop and
    // below them on a phone, where the page scrolled down into it. Cookie
    // settings are on the footer of every other page.
    if (!isDeck && !GUEST) {
    var foot = document.createElement('footer');
    foot.className = 'im-sc im-sc-foot'; foot.setAttribute('role', 'contentinfo');
    foot.innerHTML =
      '<div class="im-sc-foot-in">' +
        '<div class="im-sc-foot-brand"><span class="im-sc-site">ImpactMojo</span>' +
          '<p>Free, open-source development education for South Asia: flagship courses, the 101 Series, Free Studio, games, data and research tools.</p></div>' +
        navCols('im-sc-foot-col') +
      '</div>' +
      (showContact ? '<p class="im-sc-foot-contact">Need help setting out your story, what sets your work apart, the context, the return on investment and the projections? Pinpoint Ventures can help. Write to ' +
        '<a href="mailto:hello@pinpointventures.in?subject=Enquiry%20from%20impactmojo.in">hello@pinpointventures.in</a> or message on ' +
        '<a href="https://wa.me/919871777110?text=Hi%20Pinpoint%20Ventures%2C%20I%20found%20you%20through%20impactmojo.in.%20I%27d%20like%20to%20discuss%20a%20research%20or%20advisory%20engagement." target="_blank" rel="noopener">WhatsApp</a>.</p>' : '') +
      '<div class="im-sc-foot-meta"><span>CC BY-NC-ND 4.0 &middot; Free forever &middot; &copy; ImpactMojo</span>' +
        '<button type="button" class="im-sc-cookie-set" data-im-cookies>Cookie settings</button>' +
        '<span>Made for South Asian development practitioners</span></div>';
    // Closed at every width. On a wide screen one click opens or closes all
    // eight; crossing the breakpoint closes them so the two layouts never mix.
    var footMq = window.matchMedia ? matchMedia(FOOT_WIDE) : null;
    if (footMq) footMq.addEventListener('change', function () { setFootCols(foot, false); });
    foot.addEventListener('click', function (e) {
      var sm = e.target.closest && e.target.closest('.im-sc-foot-col summary');
      if (!sm || !footMq || !footMq.matches) return;
      e.preventDefault();
      setFootCols(foot, !sm.parentNode.open);
    });
    document.body.appendChild(foot);
    // Cookie settings forgets the stored choice and asks again with the strip.
    foot.querySelector('[data-im-cookies]').addEventListener('click', askConsentAgain);
    }

    // 5. menu sheet (H2): the footer's groups as a list of sections, each
    // opening its own pane of links (sheetPanes).
    var sp = sheetPanes();
    var wrap = document.createElement('div');
    wrap.className = 'im-sc im-sc-sheet-wrap'; wrap.hidden = true;
    wrap.innerHTML =
      '<div class="im-sc-scrim" data-close></div>' +
      '<div class="im-sc-sheet" id="im-sc-sheet" role="dialog" aria-modal="true" aria-labelledby="im-sc-sheet-h">' +
        '<div class="im-sc-sheet-head"><h2 id="im-sc-sheet-h">Menu</h2>' +
          '<button class="im-sc-close" type="button" data-close aria-label="Close menu">' + I.close + '</button></div>' +
        '<div class="im-sc-pane" data-pane="root">' +
          '<div class="im-sc-sheet-acct"><a class="im-sc-btn" href="' + SITE + '/login.html" data-sheet-acct>Log in</a><a class="im-sc-btn im-sc-signup" href="' + SITE + '/signup.html">Sign up free</a></div>' +
          (isFront && !GUEST ? '<div class="im-sc-tour-row"><button class="im-sc-btn" type="button" data-im-tour>Take a tour of this page</button></div>' : '') +
          sp.rows +
        '</div>' + sp.panes +
      '</div>';
    (GUEST ? slot : document.body).appendChild(wrap);
    wireSheet(bar.querySelector('.im-sc-menu'), wrap);
    var ck = bar.querySelector('[data-im-cookies]');
    if (ck) ck.addEventListener('click', askConsentAgain);
    bar.querySelector('[data-im-dys]').addEventListener('click', toggleDys);
    wireA11y(bar);
    wireDropdowns(bar);

    // 6. wire theme
    // theme.js always sets data-theme. A page without it (the homepage among
    // them) never applied a saved choice on load, so a reader who chose dark
    // got the light page on every visit. Apply it here in that case only.
    if (!root.hasAttribute('data-theme')) applyTheme(currentMode(), true);
    syncTheme(currentMode());
    document.querySelectorAll('.im-sc-tbtn').forEach(function (b) {
      b.addEventListener('click', function () { applyTheme(b.getAttribute('data-m')); });
    });
    var cyc = document.querySelector('[data-im-cycle]');
    if (cyc) cyc.addEventListener('click', function () { applyTheme(cyc.getAttribute('data-next') || 'light'); });
    if (window.matchMedia) matchMedia('(prefers-color-scheme:dark)').addEventListener('change', function () {
      if (currentMode() === 'system') applyTheme('system', true);
    });

    // The sites' own footers list their sisters from the one list above.
    if (GUEST) document.querySelectorAll('[data-im-family]').forEach(function (box) {
      box.innerHTML = FAMILY.map(function (l) { return '<a href="' + l[0] + '"' + (isHere(l[0]) ? ' aria-current="page"' : '') + '>' + l[1] + '</a>'; }).join('');
    });

    // A guest has no session to read and no search or language of its own.
    if (GUEST) { wireGuest(); return; }

    // 7. account item
    syncAccount();
    bar.querySelector('.im-sc-acct').addEventListener('click', function () {
      // auth.js sends a reader back here after signing in.
      if (!signedIn() && !/\/login\.html$/i.test(location.pathname)) {
        try { sessionStorage.setItem('authRedirect', location.href); } catch (e) {}
      }
    });
    window.addEventListener('authStateChanged', function (e) {
      syncAccount(e && e.detail && typeof e.detail.isLoggedIn === 'boolean' ? e.detail.isLoggedIn : undefined);
    });
    window.addEventListener('storage', function () { syncAccount(); });

    // 7b. full-width bar. On a page whose <body> is a narrow centred column
    // (the 84 handouts, 8.5in) the bar is the body's first child and ran only
    // as wide as the column, so on a desktop its right-hand buttons met the
    // screen edge outside it. Margins are measured and applied in pixels, not
    // as calc(50% - 50vw), which counts the scrollbar and would scroll the page.
    function bleedBar() {
      if (bar.parentNode !== document.body) return;
      bar.style.marginLeft = ''; bar.style.marginRight = '';
      var cs = getComputedStyle(bar), vw = document.documentElement.clientWidth, r = bar.getBoundingClientRect();
      var l = Math.round(r.left), rt = Math.round(vw - r.right);
      if (l > 1 || rt > 1) {
        bar.style.marginLeft = ((parseFloat(cs.marginLeft) || 0) - Math.max(0, l)) + 'px';
        bar.style.marginRight = ((parseFloat(cs.marginRight) || 0) - Math.max(0, rt)) + 'px';
      }
    }
    bleedBar();
    window.addEventListener('load', bleedBar);
    window.addEventListener('resize', bleedBar);

    // 8. search
    bar.querySelector('.im-sc-search').addEventListener('click', openSearch);
    // 9. language: reuse translate-sarvam if present, else ask the page
    bar.querySelector('.im-sc-lang').addEventListener('click', function () {
      if (typeof window.ImpactMojoTranslate === 'function') return window.ImpactMojoTranslate();
      var w = document.querySelector('[data-sarvam-widget],.sarvam-translate,#sarvam-translate,.translate-widget');
      if (w) { w.scrollIntoView({ behavior: 'smooth' }); w.click && w.click(); return; }
      document.dispatchEvent(new CustomEvent('im:open-language'));
    });
  }

  // The site may change the theme itself (PolicyDhara's D key), and Astro's
  // router replaces the attributes of <html>, so the bar follows both.
  function wireGuest() {
    if (window.MutationObserver) new MutationObserver(function () { syncTheme(currentMode()); })
      .observe(root, { attributes: true, attributeFilter: ['data-theme'] });
    document.addEventListener('astro:after-swap', function () {
      a11yApply(a11yGet());
      root.classList.toggle(DYS_CLS, dysOn());
      applyTheme(currentMode(), true); // the router takes <html>'s attributes from the next page
    });
  }

  // ── Menu sheet behaviour ───────────────────────────────────────────
  // A modal dialog: focus moves in, Tab cycles inside it, Escape or the scrim
  // closes it, and focus returns to the Menu button.
  function wireSheet(btn, wrap) {
    var sheet = wrap.querySelector('.im-sc-sheet');
    function focusables() {
      return [].slice.call(sheet.querySelectorAll('a[href],button:not([disabled])')).filter(function (el) { return el.offsetParent !== null; });
    }
    function show(name) {
      [].forEach.call(sheet.querySelectorAll('.im-sc-pane'), function (p) { p.hidden = p.getAttribute('data-pane') !== name; });
      sheet.scrollTop = 0;
    }
    function open() {
      show('root');
      wrap.hidden = false;
      btn.setAttribute('aria-expanded', 'true');
      var f = sheet.querySelector('.im-sc-close'); f && f.focus();
      document.addEventListener('keydown', onKey, true);
    }
    function close() {
      if (wrap.hidden) return;
      wrap.hidden = true;
      btn.setAttribute('aria-expanded', 'false');
      document.removeEventListener('keydown', onKey, true);
      btn.focus();
    }
    function onKey(e) {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); return; }
      if (e.key !== 'Tab') return;
      var f = focusables(); if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (!sheet.contains(document.activeElement)) { e.preventDefault(); first.focus(); }
      else if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
    btn.addEventListener('click', function () { if (wrap.hidden) open(); else close(); });
    wrap.addEventListener('click', function (e) {
      if (e.target.closest('[data-close]')) close();
      var row = e.target.closest('[data-open]');
      if (row) {
        show(row.getAttribute('data-open'));
        var b = sheet.querySelector('.im-sc-pane:not([hidden]) [data-back]'); b && b.focus();
      }
      // Back returns to the parent screen and puts focus on the row that
      // opened this one.
      var back = e.target.closest('[data-back]');
      if (back) {
        var from = back.closest('.im-sc-pane').getAttribute('data-pane');
        show(back.getAttribute('data-back'));
        var r = sheet.querySelector('[data-open="' + from + '"]'); r && r.focus();
      }
      if (e.target.closest('[data-im-tour]')) {
        close();
        if (window.ImpactMojoTour) window.ImpactMojoTour.start('index');
      }
    });
    // A link to a #fragment on this page should not leave the sheet over it.
    sheet.addEventListener('click', function (e) { if (e.target.closest('a[href]')) { wrap.hidden = true; btn.setAttribute('aria-expanded', 'false'); document.removeEventListener('keydown', onKey, true); } });
  }

  function escapeHtml(s) { return String(s).replace(/[&<>"]/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]; }); }

  // ── Reading-font control — every page, homepage included ───────────
  // It rides next to whichever theme control the page has: .im-sc-right on the
  // pages this script builds, .theme-selector on the homepage, which keeps
  // its own chrome and so never reaches build(). Takes the host's own button
  // class so it inherits that bar's styling instead of carrying a second one.
  // A second toggle sits in the Menu sheet for phones; both are [data-im-dys]
  // and stay in step.
  function syncDys() {
    var on = root.classList.contains(DYS_CLS);
    document.querySelectorAll('[data-im-dys]').forEach(function (b) {
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      if (b.id === 'im-dys-btn') b.title = on ? 'Dyslexia-friendly font: on' : 'Dyslexia-friendly font';
    });
  }
  function toggleDys() {
    var on = !root.classList.contains(DYS_CLS);
    root.classList.toggle(DYS_CLS, on);
    store(DYS_KEY, on ? 'opendyslexic' : 'default');
    syncDys();
  }
  function injectReadingFont() {
    if (document.getElementById('im-dys-btn')) return;
    // The built bar carries the switch in its settings panel.
    if (document.querySelector('.im-sc-setpanel')) { syncDys(); return; }
    var host = document.querySelector('.theme-selector');
    if (!host) return;
    var inBar = host.classList.contains('im-sc-right');

    // The "on" state has to be styled here rather than in css(): the homepage
    // styles its own .theme-btn, and this rule has to reach it as well.
    if (!document.getElementById('im-dys-style')) {
      var st = document.createElement('style');
      st.id = 'im-dys-style';
      // "On" is the bar's accent as an outline and a wash of itself, with the
      // label left at the bar's own ink. The obvious version -- copy the theme
      // buttons, fill with --sc-grad and set the text white -- was measured and
      // fails: the gradient starts at #0EA5E9, and imx-main.css says in as many
      // words that white on that is 2.77:1, which is why --accent-solid
      // (#0369A1, 5.93:1) exists at all. An outline avoids the question, and
      // matches how the same control looks on the sibling sites. State is not
      // carried by colour alone: with the switch on, the label renders in
      // OpenDyslexic, and aria-pressed says so for a screen reader.
      var acc = 'var(--sc-acc,var(--accent-solid,#0369A1))';
      st.textContent = '#im-dys-btn{cursor:pointer}'
        + '#im-dys-btn[aria-pressed="true"]{border-color:' + acc + ';'
        + 'background:color-mix(in srgb,' + acc + ' 16%,transparent)}';
      document.head.appendChild(st);
    }

    var b = document.createElement('button');
    b.id = 'im-dys-btn';
    b.type = 'button';
    b.setAttribute('data-im-dys', '');
    b.className = inBar ? 'im-sc-btn im-sc-dys' : 'theme-btn im-sc-dys';
    b.innerHTML = '<span aria-hidden="true" style="font-weight:700;font-size:13px;line-height:1;letter-spacing:.02em">Aa</span>';
    // The label says what it does, not what it is called: "OpenDyslexic" means
    // nothing to a reader who has never been told the name of the typeface.
    b.setAttribute('aria-label', 'Dyslexia-friendly font');

    // Before the theme group in the built bar (reading settings together, and
    // clear of the Home link at the end); appended on the homepage's own group.
    var themeGroupEl = host.querySelector('.im-sc-theme');
    if (themeGroupEl) host.insertBefore(b, themeGroupEl); else host.appendChild(b);
    b.addEventListener('click', toggleDys);
    syncDys();
  }

  // The message names the page being read: its own title, its description and
  // its address, so a learner sharing a course shares that course. It states no
  // counts, which go stale, and carries no emoji or em dashes (house style).
  function waMessage() {
    var url = location.origin + location.pathname;
    var canon = document.querySelector('link[rel="canonical"]');
    if (canon && canon.href) url = canon.href;
    var p = location.pathname.replace(/\/index\.html?$/, '/');
    if (p === '/' || p === '') {
      return 'ImpactMojo has free courses, Studios, datasets and book companions for people working in development in South Asia.\n' + url;
    }
    function m(sel) { var el = document.querySelector(sel); return el ? (el.getAttribute('content') || '').trim() : ''; }
    var title = m('meta[property="og:title"]') || document.title || '';
    // Drop a trailing " | ImpactMojo" or section name (" | Learning Loops").
    title = title.replace(/\s+[|–—]\s+[^|–—]+$/, '').trim();
    var desc = m('meta[property="og:description"]') || m('meta[name="description"]');
    var parts = [title || 'ImpactMojo'];
    if (desc && desc !== title) parts.push(desc);
    parts.push(url);
    return parts.join('\n');
  }

  // ── Shared WhatsApp "share this page" button ──────────────────────
  // Every page except the 101 decks (see isDeck). Guarded against duplicates.
  // Its height above the bottom edge is set by layoutFloating(), not here.
  function injectWhatsApp() {
    if (!document.body || isDeck || document.getElementById('im-wa-fab')) return;
    var a = document.createElement('a');
    a.id = 'im-wa-fab';
    a.className = 'im-wa-wait';
    a.href = 'https://wa.me/?text=' + encodeURIComponent(waMessage());
    a.target = '_blank'; a.rel = 'noopener noreferrer';
    a.setAttribute('aria-label', 'Share this page on WhatsApp');
    a.title = 'Share this page on WhatsApp';
    a.style.cssText = 'position:fixed;right:18px;bottom:18px;z-index:9998;width:52px;height:52px;border-radius:50%;background:#25D366;box-shadow:0 6px 20px rgba(37,211,102,.45);display:flex;align-items:center;justify-content:center;text-decoration:none;transition:transform .15s ease';
    a.addEventListener('mouseenter', function () { a.style.transform = 'scale(1.08)'; });
    a.addEventListener('mouseleave', function () { a.style.transform = 'scale(1)'; });
    a.innerHTML = '<svg viewBox="0 0 24 24" width="28" height="28" fill="#fff" aria-hidden="true"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>';
    var wrap = document.createElement('aside');
    wrap.setAttribute('aria-label', 'Share this page');
    wrap.appendChild(a);
    document.body.appendChild(wrap);
    function reveal() {
      if (window.scrollY < window.innerHeight * 0.6) return;
      a.classList.remove('im-wa-wait');
      window.removeEventListener('scroll', reveal);
      scheduleFloating(30);
    }
    window.addEventListener('scroll', reveal, { passive: true });
    reveal();
    // Step aside while something the reader could tap (a Visit button, a link, a
    // field) sits under the button, so it never covers a control. It comes back
    // as soon as the page has scrolled on. Five points across the button are
    // sampled with its own pointer events off, so it does not find itself.
    var yieldQueued = false;
    function yieldCheck() {
      yieldQueued = false;
      if (a.classList.contains('im-wa-wait')) return;
      var r = a.getBoundingClientRect(); if (!r.width) return;
      var pts = [[.5, .5], [.15, .15], [.85, .15], [.15, .85], [.85, .85]], hit = false;
      a.style.pointerEvents = 'none';
      for (var i = 0; i < pts.length && !hit; i++) {
        var el = document.elementFromPoint(r.left + r.width * pts[i][0], r.top + r.height * pts[i][1]);
        var c = el && el.closest && el.closest('a,button,input,select,textarea,summary,[role="button"],[role="link"],[tabindex="0"]');
        if (c && c !== a && !c.closest('aside[aria-label="Share this page"]') && !c.closest('#im-consent,.im-sc-sheet-wrap')) hit = true;
      }
      a.style.pointerEvents = '';
      a.classList.toggle('im-wa-yield', hit);
    }
    function queueYield() { if (!yieldQueued) { yieldQueued = true; (window.requestAnimationFrame || setTimeout)(yieldCheck); } }
    window.addEventListener('scroll', queueYield, { passive: true });
    window.addEventListener('resize', queueYield);
    a.style.transition += ',opacity .18s ease';
    setTimeout(queueYield, 600);
  }

  // ── Floating-button slots (R4) ─────────────────────────────────────
  // Pages carry up to four floating buttons from different eras (WhatsApp,
  // Mojini, the chatbot, feedback, the cookie and tools speed-dial), each
  // positioned by its own stylesheet and none aware of the others: 13 measured
  // overlaps. This places them once everything has loaded. A button keeps the
  // position its page gave it unless that collides with one already placed,
  // in which case it moves up to clear it. Big things (an open chat panel, an
  // expanded cookie card) and anything anchored by `top` are obstacles that
  // others move around, never moved themselves.
  var FLOAT_SEL = '#im-wa-fab,#mojini-chat-toggle,.chatbot-fab,.mojini-fab,.feedback-fab,.imx-speed-dial,'
                + '#cookieConsent,.cookie-consent,#im-lang-switch.im-lang-floating,#im-consent,.userway_buttons_wrapper';
  var GAP = 10;
  function layoutFloating() {
    if (!document.body) return;
    hostFixed();
    var vh = window.innerHeight;
    var seen = [], items = [];
    [].slice.call(document.querySelectorAll(FLOAT_SEL)).forEach(function (el) {
      if (seen.indexOf(el) !== -1) return; seen.push(el);
      // Each pass starts from where the page itself puts the button (its own
      // media queries included), so undo our last move first. Transitions are
      // off while we measure and move: several buttons animate `bottom`, and a
      // reset-then-move would otherwise play as a jump down and back up.
      if (el.getAttribute('data-im-ib') === null) el.setAttribute('data-im-ib', el.style.getPropertyValue('bottom') || '');
      el.setAttribute('data-im-tr', el.style.transition || '');
      el.style.transition = 'none';
      if (el.hasAttribute('data-im-moved')) {
        var ib = el.getAttribute('data-im-ib');
        if (ib) el.style.setProperty('bottom', ib); else el.style.removeProperty('bottom');
        el.removeAttribute('data-im-moved');
      }
      var cs = getComputedStyle(el);
      if (cs.position !== 'fixed' || cs.display === 'none' || cs.visibility === 'hidden') return;
      var r = el.getBoundingClientRect();
      if (!r.width || !r.height) return;
      // Anything anchored by `top`, anything big (an open chat panel, an
      // expanded cookie card) and the consent card stay put.
      var fixedObstacle = cs.bottom === 'auto' || r.height > 180 || el.id === 'im-consent';
      items.push({ el: el, l: r.left, r: r.right, h: r.height, b: vh - r.bottom, fixed: fixedObstacle,
                   wa: el.id === 'im-wa-fab' });
    });
    // Obstacles first, then the page's own buttons from the bottom up; the
    // WhatsApp button goes last so it is the one that yields.
    items.sort(function (a, b) { return (b.fixed - a.fixed) || (a.wa - b.wa) || (a.b - b.b); });
    var placed = [];
    items.forEach(function (it) {
      var bottom = it.b;
      if (!it.fixed) {
        for (var guard = 0; guard < 12; guard++) {
          var hit = null;
          for (var i = 0; i < placed.length; i++) {
            var p = placed[i];
            var xOverlap = it.l < p.r + 4 && it.r > p.l - 4;
            var yOverlap = bottom < p.b + p.h + GAP && bottom + it.h + GAP > p.b;
            if (xOverlap && yOverlap) { hit = p; break; }
          }
          if (!hit) break;
          bottom = hit.b + hit.h + GAP;
        }
        if (Math.abs(bottom - it.b) > 0.5) {
          it.el.style.setProperty('bottom', Math.round(bottom) + 'px', 'important');
          it.el.setAttribute('data-im-moved', '');
        }
      }
      placed.push({ l: it.l, r: it.r, h: it.h, b: bottom });
    });
    // Commit the positions, then give each button its own transition back.
    if (seen.length) seen[0].getBoundingClientRect();
    seen.forEach(function (el) { el.style.transition = el.getAttribute('data-im-tr') || ''; });
  }

  // ── Pages whose <body> carries a filter ────────────────────────────
  // 83 pages load assets/css/dark-mode-fallback.css, which in dark mode puts
  // `filter: invert()` on <body>. A filter makes <body> the containing block
  // for position:fixed, so the sheet, the consent card and the WhatsApp button
  // would sit at the top or the foot of the whole document instead of the
  // screen. While that filter is on, they are hosted on <html> instead, and
  // the bar and footer (which stay in <body>) get the counter-filter that the
  // fallback stylesheet gives the legacy .im-topbar.
  function hostFixed() {
    var b = document.body; if (!b) return;
    var cs = getComputedStyle(b);
    var filtered = cs.filter !== 'none' || cs.transform !== 'none';
    var host = filtered ? root : b;
    ['.im-sc-sheet-wrap', '#im-consent', '#im-wa-fab'].forEach(function (s) {
      var el = document.querySelector(s); if (!el) return;
      if (s === '#im-wa-fab' && el.parentNode && el.parentNode.tagName === 'ASIDE') el = el.parentNode;
      if (el.parentNode !== host) host.appendChild(el);
    });
    var inv = cs.filter !== 'none';
    document.querySelectorAll('.im-sc-bar,.im-sc-foot').forEach(function (el) { el.classList.toggle('im-sc-inv', inv); });
  }
  var floatTimer;
  function scheduleFloating(ms) { clearTimeout(floatTimer); floatTimer = setTimeout(layoutFloating, ms || 120); }
  function watchFloating() {
    layoutFloating();
    window.addEventListener('load', function () { scheduleFloating(50); setTimeout(layoutFloating, 1500); setTimeout(layoutFloating, 4000); });
    window.addEventListener('resize', function () { scheduleFloating(150); });
    // Assistants (mojini-ai.js and friends) append their buttons to <body>
    // after load; a direct-children observer catches them cheaply.
    if (window.MutationObserver) new MutationObserver(function () { scheduleFloating(200); }).observe(document.body, { childList: true });
    // A click can open or close a chat panel or the cookie card.
    document.addEventListener('click', function () { scheduleFloating(350); }, true);
  }

  // Declining deletes the cookies Google Analytics has already set. They sit on
  // the widest domain that accepts a cookie (.impactmojo.in), so each parent is
  // tried. gtag.js may still be running on this page, so its own off switch is
  // set as well; accepting again clears it.
  function analyticsOff(off) {
    window['ga-disable-G-JRCMEB9TBW'] = off;
    if (!off) return;
    var parts = location.hostname.split('.'), gone = '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/';
    document.cookie.split(';').forEach(function (c) {
      var name = c.split('=')[0].trim();
      if (!/^_(ga|gid|gat)(_|$)/.test(name)) return;
      document.cookie = name + gone;
      for (var i = 0; i < parts.length; i++) document.cookie = name + gone + '; domain=.' + parts.slice(i).join('.');
    });
  }

  function askConsentAgain() {
    try { localStorage.removeItem(CONSENT_KEY); localStorage.removeItem('cookieConsent'); } catch (e) {}
    injectConsent();
    var box = document.getElementById('im-consent');
    if (box) { var first = box.querySelector('button'); if (first) first.focus(); }
  }

  // ── Analytics consent notice (M9) ──────────────────────────────────
  // A reader who has not chosen sees a slim strip with two equal buttons. The
  // choice is stored, and passed to gtag's consent mode when the page has gtag.
  function injectConsent() {
    if (consentChoice() || document.getElementById('im-consent')) return;
    var box = document.createElement('div');
    box.id = 'im-consent';
    box.className = 'im-sc im-sc-consent' + (isDeck ? ' is-deck' : '');
    box.setAttribute('role', 'region');
    box.setAttribute('aria-label', 'Cookie choice');
    box.innerHTML = '<p>We use analytics cookies to see which pages are useful. The site works the same if you decline. '
      + '<a href="' + SITE + '/privacy-policy.html">Privacy policy</a>.</p>'
      + '<div><button type="button" class="is-yes" data-c="granted">Accept</button><button type="button" class="is-no" data-c="denied">Decline</button></div>';
    box.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-c]'); if (!b) return;
      var c = b.getAttribute('data-c');
      store(CONSENT_KEY, c);
      analyticsOff(c === 'denied');
      if (typeof window.gtag === 'function') { try { window.gtag('consent', 'update', { analytics_storage: c }); } catch (err) {} }
      if (c === 'granted' && typeof window.imLoadGA === 'function') window.imLoadGA();
      box.parentNode && box.parentNode.removeChild(box);
      if (!GUEST) scheduleFloating(30);
    });
    document.body.appendChild(box);
  }

  // Register the service worker everywhere the chrome loads. js/pwa.js only
  // ships on ~23 pages; without this, most entry points never get offline
  // support or CDN caching. Guarded so pages that DO load pwa.js don't
  // double-register (register() with the same scope is idempotent anyway).
  function registerSW() {
    if (!('serviceWorker' in navigator) || OWN) return;
    if (location.protocol !== 'https:' && location.hostname !== 'localhost') return;
    try { navigator.serviceWorker.register('/service-worker.js'); } catch (e) { /* non-fatal */ }
  }

  // Small hook for pages that add a floating button of their own later.
  window.ImpactMojoChrome = { layoutFloating: layoutFloating };

  function boot() {
    injectCss();
    if (!isHome) build();
    injectReadingFont();
    // A guest asks only on a page that has analytics to ask about.
    if (GUEST) { if (HAS_GA) injectConsent(); return; }
    injectWhatsApp();
    injectConsent();
    wireSearchKey();
    registerSW();
    watchFloating();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
