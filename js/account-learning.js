/**
 * Returning learner shortcuts on account.html.
 *
 * Read existing IMState data only, after the account's AuthGate succeeds.
 * Course progress in localStorage includes the exact completed module IDs.
 * Cloud progress summaries don't contain that information, so never guess a
 * next module from a percentage. Bookmarks use the existing synced state.
 */
(function () {
  'use strict';

  // Generated from the public flagship course pages. Refresh with
  // python3 scripts/build-account-courses.py when a course changes.
  /* account-course-index:start */
  var COURSES = {"causal":["Causal Inference for Development: Designs, Estimators & Judgement","/courses/causal/",[["module1","module1","The Counterfactual Problem"],["module2","module2","Selection Bias"],["module3","module3","Causal Graphs (DAGs)"],["module4","module4","Randomisation & the RCT"],["module5","module5","Matching & Propensity Scores"],["module6","module6","Instrumental Variables"],["module7","module7","Regression Discontinuity"],["module8","module8","Difference-in-Differences"],["module9","module9","Synthetic Control"],["module10","module10","Causal Machine Learning"],["module11","module11","Reading an Evaluation"],["module12","module12","No Counterfactual"],["module13","module13","Capstone Project"]]],"dataviz":["Seeing Data: Visualization for Impact","/courses/dataviz/",[["module1","module1","Why visualize?"],["module2","module2","Data types & quality"],["module3","module3","Visual encoding"],["module4","module4","Colour & accessibility"],["module5","module5","Chart selection"],["module6","module6","Design process"],["module7","module7","Storytelling"],["module8","module8","Tool survey"],["module9","module9","Interactive Viz"],["module10","module10","M&E dashboards"],["module11","module11","Advanced topics"],["module12","module12","Capstone project"]]],"devai":["AI for Impact: Data Monitoring & Evaluation in Development","/courses/devai/",[["module1","module1","AI in M&E: An Overview"],["module2","module2","Needs Assessment"],["module3","module3","AI for Data Collection"],["module4","module4","Computer Vision & Geospatial"],["module5","module5","NLP for Qualitative Data"],["module6","module6","Algorithmic Targeting"],["module7","module7","Real-Time Monitoring"],["module8","module8","Adaptive Programming"],["module9","module9","Limits of AI in Causal Inference"],["module10","module10","Ethics, Bias & Accountability"],["module11","module11","Context Assessment: Case Studies"],["module12","module12","Strategy Building"]]],"devecon":["Understanding Development: An Economics Perspective","/courses/devecon/",[["module1","module1","What is Development?"],["module2","module2","Measuring Development"],["module3","module3","Poverty & Inequality"],["module4","module4","Growth Models"],["module5","module5","Agriculture"],["module6","module6","Industrialization"],["module7","module7","Education"],["module8","module8","Health & Nutrition"],["module9","module9","Credit & Finance"],["module10","module10","Trade & Globalization"],["module11","module11","Institutions"],["module12","module12","RCTs & Policy"],["module13","module13","Capstone Project"]]],"esg":["Sustainability, ESG & Corporate Responsibility for Development Practice","/courses/esg/",[["module1","module1","The Corporation as Actor"],["module2","module2","Reading a Company"],["module3","module3","A Portfolio vs a District"],["module4","module4","Partners & Agreements"],["module5","module5","Measurement & the CFO"],["module6","module6","Impact Assessment"],["module7","module7","The Value Chain"],["module8","module8","Environment"],["module9","module9","The Workforce"],["module10","module10","Governance"],["module11","module11","Reading a BRSR"],["module12","module12","Global Frameworks"],["module13","module13","Three-Year Strategy"]]],"gandhi":["Gandhi's Political Thought: Philosophy for Praxis","/courses/gandhi/",[["module1","module1","What is Politics?"],["module2","module2","Swaraj"],["module3","module3","Satya & Ahimsa"],["module4","module4","Satyagraha"],["module5","module5","Constructive Programme"],["module6","module6","Tapasya & Suffering"],["module7","module7","Swadeshi & Khadi"],["module8","module8","Trusteeship"],["module9","module9","Gram Swaraj"],["module10","module10","The Karyakarta"],["module11","module11","Communal Harmony"],["module12","module12","Contemporary Applications"],["module13","module13","Capstone Project"]]],"gender":["Gender Studies: Feminisms, Power & Social Change","/courses/gender/",[["module1","module1","What is Gender?"],["module2","module2","History of Feminist Thought"],["module3","module3","Intersectionality"],["module4","module4","Political Economy of Gender"],["module5","module5","Care Work & Social Reproduction"],["module6","module6","Gender & Labour Markets"],["module7","module7","Personal Laws & Legal Pluralism"],["module8","module8","Sexual Violence, Law & Justice"],["module9","module9","Women's Political Representation"],["module10","module10","Women's Movements in India"],["module11","module11","Gender & Caste"],["module12","module12","Masculinities & Non-Conforming Identities"],["module13","module13","Gender in Development Practice"],["module14","module14","Gender, Media & Digital Spaces"],["module15","module15","South Asia Comparative"],["module16","module16","Capstone Project"]]],"gender-mel":["Gender-Sensitive Monitoring, Evaluation & Learning","/courses/gender-mel/",[["module1","module1","Disaggregation Is Not Analysis"],["module2","module2","Four Frameworks"],["module3","module3","Intersectionality & Sample Size"],["module4","module4","A Gendered Theory of Change"],["module5","module5","Indicators Beyond the Headcount"],["module6","module6","Measuring Empowerment"],["module7","module7","Time Use & Unpaid Care"],["module8","module8","Measuring Violence, Safely"],["module9","module9","Who Asks, Who Answers"],["module10","module10","Feminist Evaluation"],["module11","module11","Qualitative & Participatory"],["module12","module12","Markers, Budgets & the Gap"],["module13","module13","Design a MEL System"]]],"intervention":["Designing What Works: Development Interventions from Model to Scale","/courses/intervention/",[["module1","module1","The Intervention Mindset"],["module2","module2","Diagnosing the Problem"],["module3","module3","Theory of Change as Design"],["module4","module4","Cash: Transfers & Delivery"],["module5","module5","Bundles: The Graduation Approach"],["module6","module6","Frontline Workers & Last Mile"],["module7","module7","Institutions of the Poor: SHGs"],["module8","module8","Getting the Level Right"],["module9","module9","The Delivery Chain"],["module10","module10","Incentives, Targeting & Cost"],["module11","module11","Why Things Don’t Scale"],["module12","module12","Pathways to Scale"],["module13","module13","Designing for Adaptation"],["module14","module14","Design Studio"]]],"law":["Constitution & Law for Development Practice","/courses/law/",[["module1","module1","Making of the Constitution"],["module2","module2","Fundamental Rights"],["module3","module3","DPSPs & Duties"],["module4","module4","Federal Structure"],["module5","module5","Judiciary & PIL"],["module6","module6","Article 21 & Life"],["module7","module7","Social Justice"],["module8","module8","Rights-Based Laws"],["module9","module9","Criminal Justice"],["module10","module10","Environmental Law"],["module11","module11","Digital Rights"],["module12","module12","Comparative South Asia"],["module13","module13","Capstone"]]],"livelihoods":["Livelihoods in India: Rural, Urban & Skills","/courses/livelihoods/",[["module1","framing","Framing the Field"],["module2","rural-1","Why Rural Still Dominates"],["module3","rural-2","NRLM & SHG Federations"],["module4","rural-3","Agriculture & Diversification"],["module5","rural-4","MGNREGA"],["module6","rural-5","Financial Inclusion"],["module7","urban-1","The Urbanisation Reality"],["module8","urban-2","Informal & Vendor Work"],["module9","urban-3","Gig Economy"],["module10","urban-4","Domestic Workers"],["module11","urban-5","Urban Policy Tools"],["module12","skills-1","Skill India: Promise vs Evidence"],["module13","skills-2","Apprenticeships"],["module14","skills-3","Women's Labour Force"],["module15","skills-4","Job Matching"],["module16","skills-5","Returns to Training"],["module17","synthesis","Synthesis & Tensions"]]],"llms":["Language Models for Development Research","/courses/llms/",[["module1","module1","Text as Data"],["module2","module2","How a Language Model Works"],["module3","module3","From Pretraining to the Assistant"],["module4","module4","Prompting as Measurement"],["module5","module5","Choosing & Evaluating a Model"],["module6","module6","The Model as Coder"],["module7","module7","Fine-Tuning & Small Models"],["module8","module8","From Notebook to Pipeline"],["module9","module9","Extraction & Summarisation"],["module10","module10","Retrieval Over Your Documents"],["module11","module11","Agents & Tool Use"],["module12","module12","Law, Ethics & Disclosure"],["module13","module13","Capstone: A Validated Pipeline"]]],"media":["Media for Development: Communicating Impact","/courses/media/",[["module1","module1","The Cause-Impact Gap"],["module2","module2","Post-Humanitarianism"],["module3","module3","Who Tells the Story?"],["module4","module4","Exploitative Imagery"],["module5","module5","Consent & Power"],["module6","module6","Communicating Failure"],["module7","module7","PARI & Rural Journalism"],["module8","module8","Khabar Lahariya"],["module9","module9","Video Volunteers"],["module10","module10","Data Journalism"],["module11","module11","AI, Deepfakes & Ethics"],["module12","module12","Capstone Strategy"]]],"mel":["The Evidence Question: Monitoring, Evaluation & Learning for Practice","/courses/mel/",[["module1","module1","MEL: History & Variations"],["module2","module2","Theory of Change"],["module3","module3","Indicator Design"],["module4","module4","Baselines & Targets"],["module5","module5","Data Collection"],["module6","module6","Data Quality"],["module7","module7","Quantitative Analysis"],["module8","module8","Qualitative Analysis"],["module9","module9","Evaluation Design"],["module10","module10","Learning Systems"],["module11","module11","MEL Technology"],["module12","module12","MEL Leadership"],["module13","module13","Capstone Project"],["module14","module14","Build Your MEL System"]]],"nothing-about-us":["Nothing About Us Without Us: Disability, Justice & Development","/courses/nothing-about-us/",[["module1","module1","Models & History"],["module2","module2","The Rights Framework"],["module3","module3","Counting Disability"],["module4","module4","Barriers & Accessibility"],["module5","module5","Disability & Development"],["module6","module6","Intersectionality"],["module7","module7","Inclusive Programming & MEL"],["module8","module8","Voice, Movements & Culture"],["module9","module9","Practice, Ethics & Allyship"]]],"nvc-rj":["Nonviolence in Practice","/courses/nvc-rj/",[["module1","module1","The Practice of Nonviolence"],["module2","module2","NVC Foundations"],["module3","module3","The Four Components"],["module4","module4","Empathy & the Uses of Force"],["module5","module5","NVR & New Authority"],["module6","module6","NVR in Action"],["module7","module7","The Restorative Approach"],["module8","module8","Restorative Practices"],["module9","module9","Roots, Power & Critique"],["module10","module10","Choosing & Combining"],["module11","module11","Fieldcraft & Facilitation"],["module12","module12","Capstone Project"]]],"poa":["Politics of Aspiration","/courses/poa/",[["module1","module1","What is Aspiration?"],["module2","module2","Risk & Insurance"],["module3","module3","India 1947-1991"],["module4","module4","Right to Information"],["module5","module5","NREGA"],["module6","module6","Land & Food Security"],["module7","module7","Education & Learning"],["module8","module8","Gender & Caste"],["module9","module9","Migration"],["module10","module10","South Asia Comparative"],["module11","module11","Future Challenges"],["module12","module12","Practitioner Synthesis"],["module13","module13","Capstone Project"]]],"powerBI":["Power BI for Practitioners","/courses/powerBI/powerbi.html",[["module1","module1","Getting Power BI Free"],["module2","module2","Get Data"],["module3","module3","Power Query"],["module4","module4","Data Modelling"],["module5","module5","DAX Foundations"],["module6","module6","Visualisation"],["module7","module7","Report Design"],["module8","module8","Sharing & Limits"]]],"pubchoice":["Public Choice: Decisions, Incentives & Institutions","/courses/pubchoice/",[["module1","module1","The Public Choice Lens"],["module2","module2","Voting Rules & Their Consequences"],["module3","module3","The Logic of Collective Action"],["module4","module4","Rent-Seeking & Capture"],["module5","module5","Bureaucracy & Principal-Agent"],["module6","module6","Distributive Politics"],["module7","module7","Commons & the Ostrom Programme"],["module8","module8","The IAD Framework"],["module9","module9","Constitutional Political Economy"],["module10","module10","Fiscal Federalism"],["module11","module11","Public Goods & Clubs"],["module12","module12","Information & Accountability"],["module13","module13","Public Choice Diagnostic"]]],"pubpol":["Public Policy: Process, Design & Governance in India","/courses/pubpol/",[["module1","module1","What is Policy?"],["module2","module2","The Indian State"],["module3","module3","History of Planning"],["module4","module4","How Policy Gets Made"],["module5","module5","Federalism"],["module6","module6","Bureaucracy"],["module7","module7","Fiscal Federalism"],["module8","module8","Budgeting"],["module9","module9","Taxation"],["module10","module10","Regulatory Governance"],["module11","module11","Social Policy"],["module12","module12","Environment & Land"],["module13","module13","Evidence & Evaluation"],["module14","module14","Political Economy of Reform"],["module15","module15","South Asia Comparative"],["module16","module16","Capstone"]]],"sel":["Social-Emotional Learning for Development Practice","/courses/sel/",[["module1","module1","What is SEL?"],["module2","module2","Self-Awareness"],["module3","module3","Self-Management"],["module4","module4","Social Awareness"],["module5","module5","Relationship Skills"],["module6","module6","Decision-Making"],["module7","module7","NEP 2020 & SEL"],["module8","module8","Facilitation Skills"],["module9","module9","Trauma-Informed Practice"],["module10","module10","Conflict Resolution"],["module11","module11","Wellbeing & Burnout"],["module12","module12","Measuring SEL"],["module13","module13","Capstone Project"]]],"social-movements":["Social Movements & Protests: Theory and South Asian Practice","/courses/social-movements/",[["module1","module1","What Is a Movement?"],["module2","module2","Why Movements Emerge"],["module3","module3","Framing & Identity"],["module4","module4","Repertoires of Contention"],["module5","module5","Nonviolent Resistance"],["module6","module6","Gandhi & Freedom Struggle"],["module7","module7","Environmental & Land"],["module8","module8","Caste, Dalit & Adivasi"],["module9","module9","Farmers' & Workers'"],["module10","module10","Feminist & Gender"],["module11","module11","Digital & Networked"],["module12","module12","Repression & Outcomes"],["module13","module13","South Asia + Capstone"]]],"social-protection":["Social Protection and Welfare Delivery in India","/courses/social-protection/",[["module1","module1","What Social Protection Is, and What India Spends on It"],["module2","module2","Food Security, the NFSA and the Public Distribution System"],["module3","module3","Who Gets Counted: Identification, Targeting and Exclusion"],["module4","module4","Paying People: DBT, Aadhaar and the Last Mile"],["module5","module5","Rural Work Guarantees, from MGNREGA to the 2025 Act"],["module6","module6","Pensions for Old Age, Widowhood and Disability"],["module7","module7","Cash for Farmers and for Women"],["module8","module8","Health Protection and Maternity Benefits"],["module9","module9","Children, Anganwadis and School Meals"],["module10","module10","Informal Workers, the Social Security Code and e-Shram"],["module11","module11","Grievances, Social Audits and the Right to Food Case"],["module12","module12","Measuring Coverage, Adequacy and Leakage"],["module13","module13","Capstone: Redesigning a Scheme for a Real District"]]]};
  /* account-course-index:end */

  function time(value) {
    if (typeof value !== 'string') return 0;
    var t = Date.parse(value);
    return Number.isFinite(t) ? t : 0;
  }

  function rowsFromProgress(state) {
    var rows = [];
    Object.keys(COURSES).forEach(function (id) {
      var course = COURSES[id];
      var record = state.getOne(id);
      // Some earlier SEL records use the uppercase ID.
      if (id === 'sel') {
        var old = state.getOne('SEL');
        if (old && (!record || time(old.updatedAt) > time(record.updatedAt))) record = old;
      }
      if (!record || !Array.isArray(record.completed)) return;
      var total = record.totalModules;
      if (!Number.isInteger(total) || total < 1) return;

      var completed = Array.from(new Set(record.completed));
      var known = course[2];
      var ids = known.map(function (m) { return m[0]; });
      var exactlyKnown = total === ids.length &&
        record.completed.length === completed.length &&
        completed.every(function (m) { return ids.indexOf(m) !== -1; });
      var credibleCount = completed.length === record.completed.length &&
        completed.every(function (m) { return typeof m === 'string' && /^module\d+$/.test(m); }) &&
        completed.length <= total;

      // A course-complete record is not an unfinished course. Zero full
      // modules with an update timestamp still indicates a saved attempt.
      if (credibleCount && completed.length === total) return;
      if (!completed.length && !time(record.updatedAt)) return;
      var next = exactlyKnown ? known.find(function (m) {
        return completed.indexOf(m[0]) === -1;
      }) : null;
      rows.push({
        id: id, title: course[0], url: course[1],
        // Count only complete modules; the tracker has not persisted exact
        // partial question-level progress. Omit counts if the history changed.
        count: exactlyKnown ? completed.length : null,
        total: exactlyKnown ? total : null,
        next: next ? { href: course[1] + '#' + next[1], title: next[2] } : null,
        updatedAt: time(record.updatedAt)
      });
    });
    return rows.sort(function (a, b) {
      return b.updatedAt - a.updatedAt || a.title.localeCompare(b.title);
    });
  }

  function safeUrl(url) {
    if (typeof url !== 'string' || !url.trim()) return null;
    try {
      var parsed = new URL(url, window.location.href);
      return (parsed.protocol === 'https:' || parsed.protocol === 'http:') &&
        !parsed.username && !parsed.password ? parsed.href : null;
    } catch (_) { return null; }
  }

  function savedResources(items) {
    if (!Array.isArray(items)) return [];
    return items.map(function (item, index) {
      if (!item || typeof item !== 'object') return null;
      var url = safeUrl(item.url);
      if (!url) return null;
      return {
        title: typeof item.name === 'string' && item.name.trim() ? item.name.trim() : 'Saved resource',
        type: typeof item.type === 'string' && item.type.trim() ? item.type.trim() : '',
        url: url, at: time(item.addedAt), order: index
      };
    }).filter(Boolean).sort(function (a, b) {
      return b.at - a.at || b.order - a.order;
    }).slice(0, 3);
  }

  function node(tag, cls, text) {
    var el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text !== undefined) el.textContent = text;
    return el;
  }

  function link(text, href, cls) {
    var a = node('a', cls, text);
    a.href = href;
    return a;
  }

  function progressText(row) {
    return row.count === null
      ? 'Saved history does not match the current module list. Open the course to check where to resume.'
      : row.count + ' of ' + row.total + ' modules marked complete on this browser.';
  }

  function courseCard(row, compact) {
    var card = node('div', compact ? 'lr-course lr-course-compact' : 'lr-course');
    card.appendChild(node(compact ? 'h4' : 'h3', 'lr-course-title', row.title));
    if (row.next) card.appendChild(node('p', 'lr-next', 'Next unfinished module: ' + row.next.title));
    card.appendChild(node('p', 'lr-meta', progressText(row)));
    if (!compact && row.count !== null) {
      var bar = node('progress', 'lr-progress');
      bar.max = row.total;
      bar.value = row.count;
      bar.setAttribute('aria-label', row.title + ': completed modules');
      card.appendChild(bar);
    }
    var actions = node('div', 'lr-actions');
    actions.appendChild(link(row.next ? 'Resume module' : 'Open course', row.next ? row.next.href : row.url,
      'lr-link lr-primary'));
    if (row.next) actions.appendChild(link('Course overview', row.url, 'lr-link lr-secondary'));
    card.appendChild(actions);
    return card;
  }

  function render() {
    var section = document.getElementById('learningReturn');
    var coursesBox = document.getElementById('learningResume');
    var bookmarksBox = document.getElementById('learningSaved');
    if (!section || !coursesBox || !bookmarksBox || !window.IMState) return;
    // Preserve focus and expanded state during sync updates when content has
    // not changed; rapid sync events must not collapse a learner's controls.
    var rows = rowsFromProgress(window.IMState.courseProgress);
    var saved = savedResources(window.IMState.bookmarks.get());
    var signature = JSON.stringify([rows, saved]);
    if (section._lrSignature === signature) {
      section.hidden = false;
      return;
    }
    section._lrSignature = signature;
    var wasOpen = Boolean(coursesBox.querySelector('details[open]'));
    coursesBox.textContent = '';
    bookmarksBox.textContent = '';

    if (rows.length) {
      coursesBox.appendChild(courseCard(rows[0], false));
      if (rows.length > 1) {
        var other = node('details', 'lr-other');
        other.open = wasOpen;
        other.appendChild(node('summary', '', 'Other courses in progress (' + (rows.length - 1) + ')'));
        rows.slice(1).forEach(function (r) { other.appendChild(courseCard(r, true)); });
        coursesBox.appendChild(other);
      }
    } else {
      coursesBox.appendChild(node('p', 'lr-empty',
        'No unfinished course progress is saved in this browser yet. Start a flagship course, or open one you studied on another device.'));
      coursesBox.appendChild(link('Browse flagship courses', '/courses/', 'lr-link lr-primary'));
    }

    if (saved.length) {
      var list = node('ul', 'lr-saved-list');
      saved.forEach(function (resource) {
        var item = node('li');
        item.appendChild(link(resource.title, resource.url, 'lr-resource'));
        if (resource.type) item.appendChild(node('p', 'lr-meta', resource.type));
        list.appendChild(item);
      });
      bookmarksBox.appendChild(list);
      var all = link('View all bookmarks', '#my-tools', 'lr-link lr-secondary');
      all.addEventListener('click', function () {
        // Use the existing learner-tools tab instead of another navigation or
        // bookmark implementation. The anchor still works without the tab.
        var tab = document.getElementById('lt-tab-bookmarks');
        if (tab) { tab.click(); tab.focus({ preventScroll: true }); }
      });
      bookmarksBox.appendChild(all);
    } else {
      bookmarksBox.appendChild(node('p', 'lr-empty',
        'Bookmark a course, studio or other resource while browsing to find it here.'));
      bookmarksBox.appendChild(link('Explore the catalogue', '/catalog.html', 'lr-link lr-secondary'));
    }
    section.hidden = false;
  }

  function hide() {
    var section = document.getElementById('learningReturn');
    if (section) {
      section.hidden = true;
      section._lrSignature = null;
      var courses = document.getElementById('learningResume');
      var bookmarks = document.getElementById('learningSaved');
      if (courses) courses.textContent = '';
      if (bookmarks) bookmarks.textContent = '';
    }
  }

  window.IMAccountLearning = {
    render: render,
    hide: hide
  };
})();
