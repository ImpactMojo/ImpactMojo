/**
 * ImpactMojo Live Case Challenges
 * Loads challenges from data/challenges.json, lists the case files with filters,
 * opens one with its message, papers, worked answer and scoring guide, and takes a submission.
 * Submissions stored in localStorage with optional Supabase sync.
 */
(function () {
    'use strict';

    var SUPABASE_URL = window.ImpactMojoConfig.SUPABASE_URL;
    var SUPABASE_ANON_KEY = window.ImpactMojoConfig.SUPABASE_ANON_KEY;
    var STORAGE_KEY = 'impactmojo_challenge_submissions';
    var DRAFT_KEY = 'impactmojo_challenge_drafts';
    var SELF_ASSESS_KEY = 'impactmojo_challenge_selfassess';

    var challenges = [];
    var submissions = {};
    var drafts = {};
    var filters = { level: '', subject: '', country: '' };
    var opener = null;
    var supabaseClient = null;
    var currentUser = null;

    var TIER_HIERARCHY = { explorer: 0, practitioner: 1, professional: 2, organization: 3 };

    // ---- Supabase (optional) ----
    function getSupabase() {
        if (supabaseClient) return supabaseClient;
        // Reuse the shared client created by auth.js to avoid multiple
        // GoTrueClient instances racing on token refresh
        if (window.supabaseClient) {
            supabaseClient = window.supabaseClient;
            return supabaseClient;
        }
        // Fallback: create our own only if auth.js hasn't loaded yet
        if (window.supabase && window.supabase.createClient) {
            supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
                auth: { persistSession: true, storageKey: 'impactmojo-auth', storage: window.localStorage }
            });
        }
        return supabaseClient;
    }

    async function getUser() {
        if (currentUser) return currentUser;
        var sb = getSupabase();
        if (!sb) return null;
        try {
            var result = await sb.auth.getUser();
            currentUser = result.data.user;
            return currentUser;
        } catch (e) { return null; }
    }

    async function getUserTier() {
        var sb = getSupabase();
        var user = await getUser();
        if (!sb || !user) return null;
        try {
            var result = await sb.from('profiles').select('subscription_tier').eq('id', user.id).single();
            return result.data ? result.data.subscription_tier : 'explorer';
        } catch (e) { return 'explorer'; }
    }

    function hasTierAccess(requiredTier, userTier) {
        if (!requiredTier || requiredTier === 'explorer') return true;
        if (!userTier) return false;
        return (TIER_HIERARCHY[userTier] || 0) >= (TIER_HIERARCHY[requiredTier] || 0);
    }

    // ---- Local Storage ----
    function loadLocal() {
        try {
            submissions = JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
            drafts = JSON.parse(localStorage.getItem(DRAFT_KEY)) || {};
        } catch (e) {
            submissions = {};
            drafts = {};
        }
    }

    var selfAssessments = {};
    try { selfAssessments = JSON.parse(localStorage.getItem(SELF_ASSESS_KEY)) || {}; } catch (e) { selfAssessments = {}; }
    function saveSelfAssessments() {
        try { localStorage.setItem(SELF_ASSESS_KEY, JSON.stringify(selfAssessments)); } catch (e) { /* quota */ }
    }

    function saveSubmissions() {
        try { localStorage.setItem(STORAGE_KEY, JSON.stringify(submissions)); } catch (e) { /* quota */ }
    }

    function saveDrafts() {
        try { localStorage.setItem(DRAFT_KEY, JSON.stringify(drafts)); } catch (e) { /* quota */ }
    }

    // ---- Load Challenges ----
    function loadChallenges() {
        var controller = window.AbortController ? new AbortController() : null;
        var timeoutId = controller ? setTimeout(function () { controller.abort(); }, 10000) : null;

        fetch('data/challenges.json', controller ? { signal: controller.signal } : {})
            .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
            .then(function (data) {
                challenges = data;
                renderDesk(nextForDesk());
                renderGrid();
                setupFilters();
                openFromHash();
            })
            .catch(function (e) {
                showDesk();
                var grid = document.getElementById('challengeGrid');
                if (grid) {
                    var st = document.getElementById('challengeCount');
                    if (st) st.textContent = 'The cases could not be loaded. Please refresh the page.';
                }
            })
            .finally(function () { if (timeoutId) clearTimeout(timeoutId); });
    }

    // ---- The list of case files ----
    function tierLabelOf() {
        return 'Free';
    }

    function levelOf(ch) {
        return ch.difficulty.charAt(0).toUpperCase() + ch.difficulty.slice(1);
    }

    function hasOwnDraft(ch) {
        var d = drafts[ch.id];
        return !!d && d.trim() !== (ch.submissionTemplate || '').trim();
    }

    function renderGrid() {
        var grid = document.getElementById('challengeGrid');
        if (!grid) return;

        var filtered = challenges.filter(function (ch) {
            return (!filters.level || filters.level === ch.difficulty) &&
                (!filters.subject || filters.subject === ch.track) &&
                (!filters.country || filters.country === ch.country);
        });

        var count = document.getElementById('challengeCount');
        if (count) count.textContent = filtered.length === 1 ? '1 case' : filtered.length + ' cases';

        if (filtered.length === 0) {
            grid.innerHTML = '<p class="none">No case matches all three choices. Set one of them back to all.</p>';
            return;
        }

        var countries = [];
        filtered.forEach(function (ch) { if (countries.indexOf(ch.country) === -1) countries.push(ch.country); });
        countries.sort();
        grid.innerHTML = countries.map(function (name) {
            return '<section class="land"><h3>' + escapeHTML(name) + '</h3><ul>' +
                filtered.filter(function (ch) { return ch.country === name; }).map(renderCard).join('') + '</ul></section>';
        }).join('');

        grid.querySelectorAll('.cf').forEach(function (btn) {
            btn.addEventListener('click', function () { openDetail(btn.getAttribute('data-id')); });
        });
    }

    function renderCard(ch) {
        var state = submissions[ch.id] ? 'Submitted' : (hasOwnDraft(ch) ? 'Draft saved' : '');
        return '<li><button type="button" class="cf" data-id="' + escapeHTML(ch.id) + '">' +
            '<span><b>' + escapeHTML(ch.title) + '</b>' + escapeHTML(ch.description) + '</span>' +
            '<span class="m"><i>' + levelOf(ch) + ', ' + ch.durationMinutes + ' minutes</i><i>' + tierLabelOf(ch) + '</i>' +
            (state ? '<i class="st">' + state + '</i>' : '') + '</span></button></li>';
    }

    // ---- Filters ----
    function setupFilters() {
        var box = document.getElementById('challengeFilters');
        if (!box) return;
        box.hidden = false;
        box.querySelectorAll('select').forEach(function (sel) {
            filters[sel.name] = sel.value;
            sel.addEventListener('change', function () {
                filters[sel.name] = sel.value;
                renderGrid();
            });
        });
        renderGrid();
    }

    // ---- Case text ----
    function renderBlocks(blocks, label) {
        return '<div class="bl">' + (blocks || []).map(function (b) {
            if (b.p) return '<p>' + escapeHTML(b.p) + '</p>';
            if (b.list) return '<ul>' + b.list.map(function (i) { return '<li>' + escapeHTML(i) + '</li>'; }).join('') + '</ul>';
            if (b.table) {
                return '<div><div class="tw" tabindex="0" role="region" aria-label="' + escapeHTML('Table: ' + label) + '"><table><thead><tr>' +
                    b.table.head.map(function (h) { return h ? '<th scope="col">' + escapeHTML(h) + '</th>' : '<td></td>'; }).join('') +
                    '</tr></thead><tbody>' + b.table.rows.map(function (r) {
                        return '<tr>' + r.map(function (c, i) {
                            return i ? '<td>' + escapeHTML(c) + '</td>' : '<th scope="row">' + escapeHTML(c) + '</th>';
                        }).join('') + '</tr>';
                    }).join('') + '</tbody></table></div>' +
                    (b.table.note ? '<p class="tn">' + escapeHTML(b.table.note) + '</p>' : '') + '</div>';
            }
            return '';
        }).join('') + '</div>';
    }

    function paras(text) {
        return String(text || '').split(/\n{2,}/).map(function (p) {
            return '<p>' + escapeHTML(p).replace(/\n/g, '<br>') + '</p>';
        }).join('');
    }

    function guideTable(ch) {
        var guide = ch.scoringGuide || [];
        return '<div class="tw" tabindex="0" role="region" aria-label="Scoring guide"><table><thead><tr><th scope="col">What is scored</th><th scope="col">Points</th>' +
            '<th scope="col">Full points</th><th scope="col">About half</th></tr></thead><tbody>' +
            ch.rubric.map(function (r, i) {
                var g = guide[i] || {};
                return '<tr><th scope="row">' + escapeHTML(r.criterion) + '</th><td>' + r.weight + '</td><td>' + escapeHTML(g.full) + '</td><td>' + escapeHTML(g.part) + '</td></tr>';
            }).join('') + '</tbody></table></div>';
    }

    function scoreList(ch) {
        var sa = selfAssessments[ch.id];
        var guide = ch.scoringGuide || [];
        return '<ol class="sc">' + ch.rubric.map(function (r, i) {
            var g = guide[i] || {};
            var current = sa && sa.levels ? (sa.levels[i] || 0) : 0;
            return '<li><h4>' + escapeHTML(r.criterion) + ', ' + r.weight + ' points</h4>' +
                '<p><b>Full points:</b> ' + escapeHTML(g.full) + '</p><p><b>About half:</b> ' + escapeHTML(g.part) + '</p>' +
                '<select class="ch-sa-select" data-idx="' + i + '" aria-label="Your score for ' + escapeHTML(r.criterion) + '">' +
                ['Not there', 'Partly there', 'Good', 'Full points'].map(function (label, v) {
                    return '<option value="' + v + '"' + (v === current ? ' selected' : '') + '>' + label + '</option>';
                }).join('') + '</select></li>';
        }).join('') + '</ol>';
    }

    // ---- Detail View ----
    function openDetail(challengeId) {
        var ch = challenges.find(function (c) { return c.id === challengeId; });
        if (!ch) return;

        var overlay = document.getElementById('challengeDetail');
        var content = document.getElementById('challengeDetailContent');
        if (!overlay || !content) return;

        var isSubmitted = !!submissions[ch.id];
        var draft = drafts[ch.id] || '';
        var msg = ch.message || { text: [] };

        var documents = (ch.documents || []).map(function (d, i) {
            return '<article class="sheet doc"><h3>' + escapeHTML(d.title) + '</h3><p class="kind">Paper ' + (i + 1) + ' of ' + ch.documents.length + '. ' + escapeHTML(d.kind) + '</p>' +
                renderBlocks(d.blocks, d.title) + '</article>';
        }).join('');

        var links = (ch.resources || []).filter(function (r) { return r.url && r.url !== '#'; });
        var resources = links.length
            ? '<section class="sheet refs"><h3>The papers</h3><p>Read these before you answer. Each opens in a new tab.</p><ul>' + links.map(function (r) {
                return '<li><a href="' + escapeHTML(r.url) + '" target="_blank" rel="noopener noreferrer">' + escapeHTML(r.label) + '</a></li>';
            }).join('') + '</ul></section>'
            : '';

        var right = '';
        if (isSubmitted) {
            var sa = selfAssessments[ch.id];
            right =
                '<section class="sheet"><h3>Your answer is in</h3>' +
                    '<p>You submitted it on ' + escapeHTML(submissions[ch.id].submittedAt) + '. Compare it with the worked answer below, then score it.</p>' +
                    '<p id="chCloudStatus" class="hint"></p>' +
                    '<div class="acts"><button type="button" class="go alt" onclick="window._challengeViewSubmission(\'' + ch.id + '\')">Read my answer</button></div></section>' +
                '<section class="sheet" id="chSelfAssess"><h3>Score your answer</h3>' +
                    scoreList(ch) +
                    (sa && typeof sa.score === 'number'
                        ? '<p id="chSaScore" role="status" class="hint">Your score is <strong>' + sa.score + ' out of 100</strong>, saved on this device.</p>'
                        : '<p id="chSaScore" role="status" class="hint" style="display:none"></p>') +
                    '<div class="acts"><button type="button" class="go" onclick="window._challengeSelfAssess(\'' + ch.id + '\')">Save my score</button></div></section>';
        } else {
            right =
                '<section class="sheet"><h3><label for="challengeResponse" style="margin:0">Your answer</label></h3>' +
                    // Prefill the scaffold as the textarea's value (not placeholder) so learners
                    // can fill it in directly, but only when there is no saved draft to preserve.
                    '<textarea id="challengeResponse" aria-describedby="chCountLine">' + escapeHTML(draft || ch.submissionTemplate || '') + '</textarea>' +
                    '<p class="count" id="chCountLine"><span id="charCount">' + ((draft || ch.submissionTemplate || '').length) + '</span> characters. At least 200 are needed. Your draft is kept in this browser as you type.</p>' +
                    '<label for="challengeEmail">Your email <span>(needed, because feedback is sent to it)</span></label>' +
                    '<input type="email" id="challengeEmail" autocomplete="email" required aria-required="true" value="' + escapeHTML(getSavedEmail()) + '">' +
                    '<label for="challengeFile">Attach your work <span>(optional: PDF, Word, Excel, PowerPoint or an image, up to 8&nbsp;MB)</span></label>' +
                    '<input type="file" id="challengeFile" accept="' + ACCEPT_TYPES + '">' +
                    '<p class="hint" id="challengeFileName" hidden></p>' +
                    '<p class="err" id="challengeError" role="alert" hidden></p>' +
                    '<div class="acts">' +
                        '<button type="button" class="go" id="submitChallengeBtn" onclick="window._challengeSubmit(\'' + ch.id + '\')">Submit my answer</button>' +
                        '<button type="button" class="go alt" onclick="window._challengeSaveDraft(\'' + ch.id + '\')">Save draft</button>' +
                    '</div></section>';
        }

        var worked = ch.workedAnswer
            ? '<details class="sheet co-w"' + (isSubmitted ? ' open' : '') + '><summary>The worked answer and the scoring guide' +
                (isSubmitted ? '' : '<small>Write your own answer first. This one is much more use when you have something to set beside it.</small>') + '</summary><div class="wk">' +
                ch.workedAnswer.map(function (w) { return '<section><h4>' + escapeHTML(w.h) + '</h4>' + renderBlocks(w.blocks, w.h) + '</section>'; }).join('') +
                (isSubmitted ? '' : '<section class="sg"><h4>How it is scored, out of 100</h4>' + guideTable(ch) + '</section>') + '</div></details>'
            : '';

        content.innerHTML =
            '<div class="co-top"><div><h2 id="coTitle" tabindex="-1">' + escapeHTML(ch.title) + '</h2>' +
                '<p>' + escapeHTML(ch.country) + '. ' + levelOf(ch) + '. About ' + ch.durationMinutes + ' minutes. ' + escapeHTML(ch.trackLabel) + '. ' + tierLabelOf(ch) + '.</p></div>' +
                '<button type="button" class="co-x" onclick="window._challengeClose()">Close the file</button></div>' +
            '<div class="co-g"><div class="co-l">' +
                '<section class="sheet memo"><dl class="memo-h"><dt>From</dt><dd>' + escapeHTML(msg.from) + '</dd><dt>To</dt><dd>' + escapeHTML(msg.to) + '</dd><dt>Sent</dt><dd>' + escapeHTML(msg.when) + '</dd></dl>' +
                    '<div class="memo-t">' + msg.text.map(function (t) { return '<p>' + escapeHTML(t) + '</p>'; }).join('') + '</div>' +
                    '<p class="due"><b>Answer needed by</b>' + escapeHTML(ch.deadline) + '</p></section>' +
                '<section class="sheet dec"><h3>What you have to decide</h3><p>' + escapeHTML(ch.decision) + '</p></section>' +
                '<section class="sheet"><h3>Background</h3>' + paras(ch.caseContext) + '</section>' +
                documents + resources +
                '<section class="sheet"><h3>What this case practises</h3><ul>' + ch.learningOutcomes.map(function (o) { return '<li>' + escapeHTML(o) + '</li>'; }).join('') + '</ul></section>' +
            '</div><div class="co-r">' + right + '</div>' + worked + '</div>';

        showOverlay(overlay, content);
        try { history.replaceState(null, '', '#' + ch.id); } catch (e) { /* file: pages */ }

        // Prefill the optional feedback email from the signed-in account
        // (only when the field is empty — never overwrite a typed/saved value)
        if (!isSubmitted) {
            (async function () {
                var input = document.getElementById('challengeEmail');
                if (!input || input.value) return;
                var user = await getUser();
                if (user && user.email && input && !input.value) input.value = user.email;
            })();
        }

        // Cloud read-back: show that the submission is recorded to the account
        if (isSubmitted) {
            (async function () {
                var el = document.getElementById('chCloudStatus');
                if (!el) return;
                var sb = getSupabase();
                if (!sb) return;
                var user = await getUser();
                if (!user) {
                    el.textContent = 'Saved on this device. Sign in to record it to your account.';
                    return;
                }
                try {
                    var res = await sb.from('challenge_submissions')
                        .select('submission_status, submitted_at')
                        .eq('challenge_id', ch.id).eq('user_id', user.id).maybeSingle();
                    if (res && res.data) {
                        var when = res.data.submitted_at ? new Date(res.data.submitted_at).toLocaleDateString('en-IN', { year: 'numeric', month: 'long', day: 'numeric' }) : '';
                        el.textContent = 'Recorded to your account' + (when ? ' on ' + when : '') + ', part of your challenge portfolio.';
                    } else {
                        el.textContent = 'Saved on this device (not yet synced to your account).';
                    }
                } catch (e) { /* status line is best-effort */ }
            })();
        }

        // Bind textarea autosave
        var textarea = document.getElementById('challengeResponse');
        if (textarea) {
            textarea.addEventListener('input', function () {
                var count = document.getElementById('charCount');
                if (count) count.textContent = textarea.value.length;
                // Autosave draft
                drafts[ch.id] = textarea.value;
                saveDrafts();
            });
        }
    }

    function showOverlay(overlay, content) {
        if (!overlay.classList.contains('open')) opener = document.activeElement;
        overlay.classList.add('open');
        overlay.scrollTop = 0;
        document.body.style.overflow = 'hidden';
        var title = document.getElementById('coTitle');
        if (title) title.focus({ preventScroll: true });
    }

    function closeDetail() {
        var overlay = document.getElementById('challengeDetail');
        if (!overlay || !overlay.classList.contains('open')) return;
        overlay.classList.remove('open');
        document.body.style.overflow = '';
        try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* file: pages */ }
        renderGrid();
        // The list is redrawn, so a row that opened the case is found again by its id.
        var id = opener && opener.getAttribute && opener.getAttribute('data-id');
        var back = opener && document.contains(opener) ? opener : (id && document.querySelector('.cf[data-id="' + id + '"]'));
        if (back) back.focus();
        opener = null;
    }

    function openFromHash() {
        var id = decodeURIComponent(location.hash.slice(1));
        if (id && challenges.some(function (c) { return c.id === id; })) openDetail(id);
    }

    // ---- Submit ----
    var NETLIFY_FORM_NAME = 'challenge-submission';
    var EMAIL_STORAGE_KEY = 'im-challenge-email';
    var MAX_FILE_BYTES = 8 * 1024 * 1024;
    var ACCEPT_TYPES = '.pdf,.doc,.docx,.odt,.xls,.xlsx,.ppt,.pptx,.png,.jpg,.jpeg,.webp';
    var ALLOWED_EXT = /\.(pdf|docx?|odt|xlsx?|pptx?|png|jpe?g|webp)$/i;

    function getSavedEmail() {
        try { return localStorage.getItem(EMAIL_STORAGE_KEY) || ''; } catch (e) { return ''; }
    }

    /**
     * Show the chosen filename. Delegated from document rather than bound on
     * render, because the detail view is rebuilt from an HTML string each time
     * it opens, which would discard any listener attached to the input.
     */
    document.addEventListener('change', function (e) {
        if (!e.target || e.target.id !== 'challengeFile') return;
        var out = document.getElementById('challengeFileName');
        if (!out) return;
        var f = e.target.files && e.target.files[0];
        if (!f) { out.hidden = true; out.textContent = ''; return; }
        out.textContent = f.name + ' (' + (f.size / 1048576).toFixed(1) + ' MB)';
        out.hidden = false;
    });

    function showSubmitError(msg) {
        var el = document.getElementById('challengeError');
        if (el) { el.textContent = msg; el.hidden = false; }
        else { alert(msg); }
    }

    function resetSubmitButton() {
        var btn = document.getElementById('submitChallengeBtn');
        if (!btn) return;
        btn.disabled = false;
        btn.textContent = 'Submit my answer';
    }

    function submitChallenge(challengeId) {
        var textarea = document.getElementById('challengeResponse');
        if (!textarea) return;

        var errEl = document.getElementById('challengeError');
        if (errEl) errEl.hidden = true;

        var text = textarea.value.trim();
        if (text.length < 200) {
            showSubmitError('Please write at least 200 characters before submitting.');
            return;
        }
        // The scaffold is prefilled as the textarea value, so it clears the 200
        // character minimum on its own -- both submissions received before this
        // check existed were the untouched template.
        var ch = challenges.find(function (c) { return c.id === challengeId; });
        if (ch && ch.submissionTemplate && text === ch.submissionTemplate.trim()) {
            showSubmitError('This is still the blank template: fill it in with your own response before submitting.');
            return;
        }

        var emailInput = document.getElementById('challengeEmail');
        var email = emailInput ? emailInput.value.trim() : '';
        if (!email) {
            showSubmitError('Please add your email: it is the only way we can send your feedback back.');
            if (emailInput) emailInput.focus();
            return;
        }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            showSubmitError('That email address doesn\'t look right: please check it.');
            if (emailInput) emailInput.focus();
            return;
        }
        try { localStorage.setItem(EMAIL_STORAGE_KEY, email); } catch (e) { /* private mode */ }

        var fileInput = document.getElementById('challengeFile');
        var file = fileInput && fileInput.files && fileInput.files[0] ? fileInput.files[0] : null;
        if (file) {
            if (file.size > MAX_FILE_BYTES) {
                showSubmitError('That file is ' + (file.size / 1048576).toFixed(1) + ' MB: the limit is 8 MB.');
                return;
            }
            if (!ALLOWED_EXT.test(file.name)) {
                showSubmitError('That file type is not accepted. Use a PDF, Word, Excel, PowerPoint or image file.');
                return;
            }
        }

        var btn = document.getElementById('submitChallengeBtn');
        if (btn) {
            btn.disabled = true;
            btn.textContent = 'Submitting';
        }

        var formData = new FormData();
        formData.append('form-name', NETLIFY_FORM_NAME);
        formData.append('challenge_id', challengeId);
        formData.append('challenge_title', ch ? ch.title : '');
        formData.append('challenge_track', ch ? ch.trackLabel : '');
        formData.append('challenge_difficulty', ch ? ch.difficulty : '');
        formData.append('submission_text', text);
        // Netlify sets the notification's Reply-To from a field named "email",
        // so replies from the inbox reach the submitter directly.
        formData.append('email', email);
        formData.append('submitted_at', new Date().toISOString());
        if (file) formData.append('attachment', file, file.name);

        // Two independent paths, because neither alone is sufficient. Netlify
        // Forms sends the notification email but runs submissions through a spam
        // filter that returns 200 on the ones it discards; /api/challenge-submit
        // writes the durable row and is not filtered. The submission counts as
        // delivered if either succeeds.
        var netlify = window.imxSubmitForm
            ? window.imxSubmitForm(formData, { multipart: !!file })
            : Promise.reject(new Error('form-submit helper not loaded'));

        var durable = storeSubmission(challengeId, ch, text, email, file);

        Promise.allSettled([netlify, durable]).then(function (results) {
            var delivered = results.some(function (r) { return r.status === 'fulfilled'; });

            if (!delivered) {
                resetSubmitButton();
                showSubmitError(
                    'We could not save your submission just now. Your text is kept in this browser, ' +
                    'please try again in a moment, or email it to hello@impactmojo.in.'
                );
                return;
            }

            // Only record it locally as submitted once something actually took it.
            submissions[challengeId] = { text: text, submittedAt: new Date().toLocaleString(), status: 'pending' };
            saveSubmissions();
            delete drafts[challengeId];
            saveDrafts();

            closeDetail();
            renderGrid();
            setTimeout(function () { openDetail(challengeId); }, 300);
        });
    }

    /**
     * Durable path: writes the row through the Netlify Function, which holds the
     * service role. challenge_submissions stays anon-denied, so the browser is
     * never given write access to it directly.
     */
    async function storeSubmission(challengeId, ch, text, email, file) {
        var payload = {
            challenge_id: challengeId,
            challenge_title: ch ? ch.title : '',
            submission_text: text,
            email: email,
            attachment_name: file ? file.name : null
        };
        // Resolve the session rather than reading the cached currentUser: it is
        // populated by an async call that may not have run yet, which would file
        // a signed-in learner's work as anonymous and break their upsert.
        // The server reads who you are from the session token, not from the body.
        var headers = { 'Content-Type': 'application/json' };
        try {
            var sb = getSupabase();
            var got = sb && sb.auth ? await sb.auth.getSession() : null;
            var token = got && got.data && got.data.session && got.data.session.access_token;
            if (token) headers.Authorization = 'Bearer ' + token;
        } catch (e) { /* anonymous submission */ }

        return fetch('/api/challenge-submit', {
            method: 'POST',
            headers: headers,
            body: JSON.stringify(payload)
        }).then(function (res) {
            if (!res.ok) throw new Error('challenge-submit returned ' + res.status);
            return res;
        });
    }

    function saveDraft(challengeId) {
        var textarea = document.getElementById('challengeResponse');
        if (!textarea) return;
        drafts[challengeId] = textarea.value;
        saveDrafts();

        var btn = event.target;
        var original = btn.textContent;
        btn.textContent = 'Draft saved';
        setTimeout(function () { btn.textContent = original; }, 1500);
    }

    function viewSubmission(challengeId) {
        var sub = submissions[challengeId];
        if (!sub) return;

        var overlay = document.getElementById('challengeDetail');
        var content = document.getElementById('challengeDetailContent');
        var ch = challenges.find(function (c) { return c.id === challengeId; });
        if (!overlay || !content || !ch) return;

        content.innerHTML =
            '<div class="co-top"><div><h2 id="coTitle" tabindex="-1">My answer: ' + escapeHTML(ch.title) + '</h2>' +
                '<p>Submitted ' + escapeHTML(sub.submittedAt) + '. Status: ' + escapeHTML(sub.status) + '.</p></div>' +
                '<button type="button" class="co-x" onclick="window._challengeClose()">Close the file</button></div>' +
            '<div class="co-g"><div class="sheet co-w"><div class="mine">' + escapeHTML(sub.text) + '</div>' +
                '<div class="acts"><button type="button" class="go alt" id="coBack">Back to the case</button></div></div></div>';
        document.getElementById('coBack').addEventListener('click', function () { openDetail(challengeId); });
        showOverlay(overlay, content);
    }

    // ---- Utilities ----
    function escapeHTML(str) {
        var map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
        return String(str || '').replace(/[&<>"']/g, function (c) { return map[c]; });
    }

    // ---- Global Handlers ----
    window._challengeClose = closeDetail;
    window._challengeSelfAssess = function (challengeId) {
        var ch = challenges.find(function (c) { return c.id === challengeId; });
        if (!ch) return;
        var selects = document.querySelectorAll('#chSelfAssess .ch-sa-select');
        var levels = [];
        selects.forEach(function (s) { levels[parseInt(s.getAttribute('data-idx'), 10)] = parseInt(s.value, 10) || 0; });
        var score = 0;
        ch.rubric.forEach(function (r, i) { score += r.weight * ((levels[i] || 0) / 3); });
        score = Math.round(score);
        selfAssessments[challengeId] = { levels: levels, score: score, at: new Date().toISOString() };
        saveSelfAssessments();
        var el = document.getElementById('chSaScore');
        if (el) {
            el.style.display = '';
            el.innerHTML = 'Your score is <strong>' + score + ' out of 100</strong>, saved on this device.';
        }
    };

    window._challengeSubmit = submitChallenge;
    window._challengeSaveDraft = saveDraft;
    window._challengeViewSubmission = viewSubmission;

    // Close overlay on backdrop click
    document.addEventListener('click', function (e) {
        var overlay = document.getElementById('challengeDetail');
        if (overlay && overlay.classList.contains('open') && e.target === overlay) {
            closeDetail();
        }
    });

    // Close on Escape
    document.addEventListener('keydown', function (e) {
        var overlay = document.getElementById('challengeDetail');
        if (!overlay || !overlay.classList.contains('open')) return;
        if (e.key === 'Escape') { closeDetail(); return; }
        if (e.key !== 'Tab') return;
        var stops = Array.prototype.filter.call(
            overlay.querySelectorAll('button, a[href], input, select, textarea, summary, [tabindex="0"]'),
            function (n) { return !n.disabled && n.offsetParent !== null; });
        if (!stops.length) return;
        var first = stops[0], last = stops[stops.length - 1];
        if (e.shiftKey && (document.activeElement === first || !overlay.contains(document.activeElement) || document.activeElement.id === 'coTitle')) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && (document.activeElement === last || !overlay.contains(document.activeElement))) { e.preventDefault(); first.focus(); }
    });

    // ---- The desk: which case is on it. Only a case with papers can fill it ----
    // Each load takes the next one, and none comes back until all have been shown.
    function nextForDesk() {
        var KEY = 'im-desk-seen';
        var ready = challenges.filter(function (c) { return c.documents && c.documents.length && c.message; });
        var seen = [];
        try { seen = JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { /* storage is off: any case will do */ }
        if (!Array.isArray(seen)) seen = [];
        var last = seen[seen.length - 1];
        var left = ready.filter(function (c) { return seen.indexOf(c.id) === -1; });
        if (!left.length) {
            seen = [];
            left = ready.filter(function (c) { return c.id !== last; });
        }
        var pick = left[Math.floor(Math.random() * left.length)];
        if (pick) {
            try { localStorage.setItem(KEY, JSON.stringify(seen.concat(pick.id))); } catch (e) { /* as above */ }
        }
        return pick;
    }

    function showDesk() {
        document.documentElement.classList.remove('desk-wait');
    }

    function renderDesk(ch) {
        var desk = document.querySelector('.desk');
        if (desk && ch) {
            var m = ch.message;
            desk.querySelector('.tab').textContent = 'On your desk: ' + ch.country + ', ' + ch.durationMinutes + ' minutes, free';
            desk.querySelector('#desk-h').textContent = ch.title;
            desk.querySelector('.papers').innerHTML =
                '<div class="sheet memo"><dl class="memo-h"><dt>From</dt><dd>' + escapeHTML(m.from) + '</dd><dt>To</dt><dd>' + escapeHTML(m.to) + '</dd><dt>Sent</dt><dd>' + escapeHTML(m.when) + '</dd></dl>' +
                    '<div class="memo-t">' + m.text.map(function (t) { return '<p>' + escapeHTML(t) + '</p>'; }).join('') + '</div>' +
                    '<p class="due"><b>Answer needed by</b>' + escapeHTML(ch.deadline) + '</p></div>' +
                '<div class="sheet"><div class="pick" id="deskPick" role="tablist" aria-label="Papers in this file">' +
                    ch.documents.map(function (d, i) {
                        return '<button type="button" role="tab" id="desk-tab-' + i + '" aria-controls="desk-doc-' + i + '" aria-selected="false">' + escapeHTML(d.title.split(',')[0]) + '</button>';
                    }).join('') + '</div>' +
                    ch.documents.map(function (d, i) {
                        return '<div class="doc" id="desk-doc-' + i + '" aria-labelledby="desk-tab-' + i + '"><h3>' + escapeHTML(d.title) + '</h3><p class="kind">' + escapeHTML(d.kind) + '</p>' + renderBlocks(d.blocks, d.title) + '</div>';
                    }).join('') + '</div>';
            desk.querySelector('.decide .q').textContent = ch.decision;
            desk.querySelector('[data-open-case]:not([data-except])').setAttribute('data-open-case', ch.id);
            desk.querySelector('[data-except]').setAttribute('data-except', ch.id);
            setupPapers();
        }
        showDesk();
    }

    // ---- One paper at a time, and the buttons that open a case ----
    function setupPapers() {
        var main = document.getElementById('main-content');
        var pick = document.getElementById('deskPick');
        if (main && pick) {
            main.classList.add('on');
            pick.hidden = false;
            var tabs = Array.prototype.slice.call(pick.querySelectorAll('[role="tab"]'));
            var show = function (tab, focus) {
                tabs.forEach(function (t) {
                    var on = t === tab;
                    t.setAttribute('aria-selected', on ? 'true' : 'false');
                    t.tabIndex = on ? 0 : -1;
                    var panel = document.getElementById(t.getAttribute('aria-controls'));
                    panel.setAttribute('role', 'tabpanel');
                    panel.hidden = !on;
                });
                if (focus) tab.focus();
            };
            tabs.forEach(function (t, i) {
                t.addEventListener('click', function () { show(t); });
                t.addEventListener('keydown', function (e) {
                    var to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
                    if (to === undefined) return;
                    e.preventDefault();
                    show(tabs[(to + tabs.length) % tabs.length], true);
                });
            });
            show(tabs[0]);
        }
    }

    function setupDesk() {
        setupPapers();
        document.querySelectorAll('[data-open-case]').forEach(function (b) {
            b.hidden = false;
            b.addEventListener('click', function () {
                var id = b.getAttribute('data-open-case');
                if (id) { openDetail(id); return; }
                var fresh = challenges.filter(function (c) { return c.id !== b.getAttribute('data-except') && !submissions[c.id] && !hasOwnDraft(c); });
                var pool = fresh.length ? fresh : challenges;
                if (pool.length) openDetail(pool[Math.floor(Math.random() * pool.length)].id);
            });
        });
    }

    // ---- Init ----
    function init() {
        loadLocal();
        setupDesk();
        loadChallenges();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
