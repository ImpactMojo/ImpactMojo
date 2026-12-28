/**
 * Exercise actual site-search ranking and filters against the checked-in
 * index. No browser, CDN, external package or network needed.
 * Run: node tests/search-ranking.js
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const window = {};
const document = {
  createElement() { return {}; },
  head: { appendChild() {} },
  addEventListener() {},
  readyState: 'loading'
};
vm.runInNewContext(fs.readFileSync(path.join(root, 'js/search.js'), 'utf8'),
  { window, document, console });
const api = window.ImpactMojoSearch;
const rows = JSON.parse(fs.readFileSync(path.join(root, 'data/search-index.json'), 'utf8'));
const query = q => api._rankEntries(rows, q);
const ids = result => Array.from(result.matches, m => m.item.id);
const has = (result, id) => ids(result).includes(id);
const top = (q, id) => assert.equal(query(q).matches[0].item.id, id, q);

// Real users search resource names, shorthand and topic keywords.
top('The Evidence Question', 'mel');
top('Fieldwork Planner Studio', 'fieldwork-planner-lab');
top('Sampling Design Studio', 'sampling-design-lab');
assert(has(query('M&E'), 'mel'), 'M&E synonym should find the flagship');
assert(has(query('monitoring and evaluation'), 'mel'));
assert(has(query('sample size'), 'sampling-design-lab'));
assert(has(query('NFHS'), 'nfhs-district-explorer'));
assert(has(query('NFHS'), 'nfhs-data'));
assert(has(query('theory of change'), 'logframe-builder-lab'));

// The old 15-result cap prevented finding resources further down the index.
// Typos cannot silently turn into unreported zero-result pages.
const survey = query('survey'), typo = query('survye');
assert(survey.matches.length > 15);
assert.equal(typo.corrected, 'survey');
assert.deepEqual(ids(typo), ids(survey));
const ranked = survey.matches.slice(0,15);
assert(ranked.some(r => r.item.id === 'survey-design-lab'));
assert(survey.matches.some(r => r.item.id === 'fieldwork-planner-lab'));
assert(!query('randomgibberishyzq').matches.length);

// Filters apply to the complete result set, not merely the first page.
// Categories and tags provide overlapping subjects.
const tools = survey.matches.filter(r => api._matchesFilters(r.item, 'tools', 'mel'));
assert(tools.some(r => r.item.id === 'fieldwork-planner-lab'));
assert(tools.some(r => r.item.id === 'survey-design-lab'));
assert(tools.every(r => ['lab','tool','bct','game'].includes(r.item.type)));
const genderMel = rows.find(r => r.id === 'COURSE-GENDER-MEL');
assert(api._matchesFilters(genderMel, 'courses', 'gender'));
assert(api._matchesFilters(genderMel, 'courses', 'mel'));
assert(!api._matchesFilters(genderMel, 'tools', 'mel'));

// Accent and punctuation normalisation, including Indic script marks, must
// not accidentally collapse visually different words. Exact title wins.
const sample = [
  { id:'a', title:'Cārvāka in India', type:'course' },
  { id:'b', title:'धर्म और समाज', type:'course' },
  { id:'c', title:'धरम और समाज', type:'course' },
  { id:'d', title:'Survey instrument', type:'product' },
  { id:'e', title:'Survey instrument', type:'lab' }
];
assert.equal(api._rankEntries(sample,'carvaka').matches[0].item.id,'a');
assert.equal(api._rankEntries(sample,'धर्म').matches[0].item.id,'b');
assert.equal(api._rankEntries(sample,'Survey instrument').matches[0].item.id,'e');

console.log('PASS - full-index ranking, typo, synonym, title, filter and Unicode regression checks.');
