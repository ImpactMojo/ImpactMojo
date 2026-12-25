/* Plans page: the "what do you need to do" marker, the pack deep link, and the
   registration form's small helpers. The page reads and works without it. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var q = new URLSearchParams(location.search);
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function to(el) { if (el) el.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'start' }); }

  var SAY = [
    'The free Learner plan covers this. You do not need to pay.',
    'Practitioner is the first plan that covers this, at ₹399 a month.',
    'Professional is the first plan that covers this, at ₹999 a month.',
    'The Team Plan covers this, at ₹1,499 a month for each person.'
  ];
  var tiers = document.querySelectorAll('.tier'), needs = document.querySelectorAll('[data-need]');
  var ask = $('needAnswer').textContent;
  needs.forEach(function (b) {
    b.addEventListener('click', function () {
      var on = b.getAttribute('aria-pressed') !== 'true', n = on ? +b.getAttribute('data-need') : -1;
      needs.forEach(function (x) { x.setAttribute('aria-pressed', String(on && x === b)); });
      tiers.forEach(function (t, i) { t.classList.toggle('is-pick', i === n); });
      $('needAnswer').textContent = n < 0 ? ask : SAY[n];
    });
  });

  var plan = $('plan'), field = $('packField'), pack = $('practice_pack');
  function sync() {
    var on = /Practice Pack/.test(plan.value);
    field.hidden = !on;
    pack.required = on;
  }
  plan.addEventListener('change', sync);
  document.querySelectorAll('[data-plan]').forEach(function (a) {
    a.addEventListener('click', function () { plan.value = a.getAttribute('data-plan'); sync(); });
  });

  var date = $('payment_date');
  if (date && !date.value) date.valueAsDate = new Date();

  var copy = $('copyUpi');
  copy.addEventListener('click', function () {
    navigator.clipboard.writeText($('upiId').textContent).then(function () {
      copy.textContent = 'Copied';
      setTimeout(function () { copy.textContent = 'Copy'; }, 2000);
    }).catch(function () {
      getSelection().selectAllChildren($('upiId'));
    });
  });

  var done = q.get('success') === 'true';
  if (done) {
    $('registrationForm').hidden = true;
    $('formSuccess').hidden = false;
    to($('payment'));
  }

  /* /premium.html?pack=<slug>, from a Practice Pack that has reached its paid part. */
  var TITLES = {
    'sel-evaluation': 'SEL Evaluation: Design & Instruments',
    'livelihoods-evaluation': 'Livelihoods Evaluation: Design & Instruments',
    'gender-impact': 'Gender Impact Assessment Design',
    'education-evaluation': 'Education Programme Evaluation',
    'health-evaluation': 'Health Intervention Evaluation',
    'climate-evaluation': 'Climate Adaptation Evaluation',
    'policy-evaluation': 'Public Policy Evaluation',
    'media-evaluation': 'Media Campaign Evaluation',
    'governance-evaluation': 'Governance Reform Evaluation',
    'tor-writing': 'Writing a ToR That Gets You Useful Research',
    'survey-instrument': 'Designing a Survey Instrument',
    'logframe-building': 'Building a Logframe That Actually Tracks',
    'programme-costing': 'Costing a Programme from Activities Up',
    'focus-group-discussion': 'Running a Real Focus Group Discussion',
    'critiquing-evidence': 'Reading & Critiquing an Evidence Paper',
    'stakeholder-mapping': 'Stakeholder Mapping for Influence',
    'donor-reporting': 'Donor Reporting That Funders Read',
    'mel-from-scratch': 'Building an MEL System from Scratch'
  };
  var slug = q.get('pack');
  if (slug) {
    plan.value = 'Practice Pack (single) - ₹299';
    pack.value = Object.prototype.hasOwnProperty.call(TITLES, slug) ? TITLES[slug] : slug;
    if (!done) to($('payment'));
  }
  sync();
})();
