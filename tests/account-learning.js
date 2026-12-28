/**
 * Browser smoke test of account.html's returning-learner shortcuts.
 * Uses the real account page, AuthGate, state manager and learner tools.
 * Authentication and certificate responses are mocked; no outside requests
 * (including Supabase) are permitted. No real account is needed.
 *
 * Run after npm install: node tests/account-learning.js
 * Set PUPPETEER_EXECUTABLE_PATH if using a system Chromium executable.
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const puppeteer = require('puppeteer');

const ROOT = path.resolve(__dirname, '..');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json',
  '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.png': 'image/png' };
const AUTH_MOCK = `
  (function(){
    var release;
    var ready = new Promise(function(resolve){ release = resolve; });
    window.ImpactMojoAuth = {
      isAuthReady:false, user:null, profile:null, unavailable:false,
      init:function(){return Promise.resolve();},
      waitForAuthReady:function(){return ready;},
      isLoggedIn:function(){return Boolean(this.user);},
      getUser:function(){return this.user;},
      getProfile:function(){return this.profile;},
      isPremium:function(){return false;},
      isAdmin:function(){return false;},
      getSubscriptionTier:function(){return 'explorer';},
      getSession:function(){return Promise.resolve(this.user ? {user:this.user} : null);},
      fetchProfile:function(){return Promise.resolve(this.profile);},
      updateUI:function(){},
      queueSync:function(){},
      getLastSyncDisplay:function(){return 'Mock sync';}
    };
    // A chainable in-memory response to existing certificate/profile reads.
    window.supabaseClient = {from:function(){
      var chain = {};
      ['select','eq','order','limit','in','is','single','maybeSingle','update'].forEach(function(m){
        chain[m]=function(){return chain;};
      });
      chain.then = function(resolve){resolve({data:[],error:null});};
      return chain;
    }};
    window.__learnerTestSignIn = function(){
      var auth=window.ImpactMojoAuth;
      auth.user={id:'mock-user',email:'mock@example.invalid'};
      auth.profile={id:'mock-user',full_name:'Mock Learner',subscription_tier:'explorer'};
      auth.isAuthReady=true;
      release();
      window.dispatchEvent(new CustomEvent('authStateChanged',{detail:{isLoggedIn:true}}));
    };
    window.__learnerTestSignOut = function(){
      window.ImpactMojoAuth.user=null;
      window.dispatchEvent(new CustomEvent('authStateChanged',{detail:{isLoggedIn:false}}));
    };
  })();
`;

const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (url.pathname === '/js/auth.js') {
    res.writeHead(200, { 'Content-Type': MIME['.js'] }).end(AUTH_MOCK);
    return;
  }
  // These network-facing integrations have no part in the learner shortcuts.
  if (['/js/ga-load.js', '/js/pwa.js', '/js/push-notifications.js', '/js/turnstile.js',
       '/js/translate-sarvam.js', '/js/auto-refresh.js'].includes(url.pathname)) {
    res.writeHead(200, { 'Content-Type': MIME['.js'] }).end('');
    return;
  }
  let file = path.resolve(ROOT, '.' + decodeURIComponent(url.pathname));
  if (!file.startsWith(ROOT + path.sep)) { res.writeHead(404).end(); return; }
  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
  if (!fs.existsSync(file) || !fs.statSync(file).isFile()) { res.writeHead(404).end(); return; }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});

async function main() {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const origin = 'http://127.0.0.1:' + server.address().port;
  const options = { headless:true, args:['--no-sandbox','--disable-dev-shm-usage'] };
  if (process.env.PUPPETEER_EXECUTABLE_PATH) options.executablePath = process.env.PUPPETEER_EXECUTABLE_PATH;
  let browser;
  try {
    browser = await puppeteer.launch(options);
    const page = await browser.newPage();
    await page.setRequestInterception(true);
    page.on('request', req => req.url().startsWith(origin + '/') || req.url().startsWith('data:') ||
      req.url().startsWith('blob:') ? req.continue() : req.abort());
    await page.evaluateOnNewDocument(() => {
      const put = (id, completed, total, at) => localStorage.setItem('impactmojo_course_progress_' + id,
        JSON.stringify({courseId:id, completed, totalModules:total,
          percentage:Math.round(completed.length / total * 100),updatedAt:at}));
      put('mel',['module1','module3'],14,'2026-12-25T09:00:00Z');
      put('livelihoods',['module1'],17,'2026-12-24T09:00:00Z');
      put('powerBI',['module1'],8,'2026-12-23T09:00:00Z');
      put('SEL',['module1'],13,'2026-12-22T09:00:00Z');
      // Historical total differs: no precise next-module pointer or fraction.
      put('causal',['module2'],7,'2026-12-21T09:00:00Z');
      put('dataviz',Array.from({length:12},(_,i)=>'module'+(i+1)),12,'2026-12-26T09:00:00Z');
      localStorage.setItem('impactmojo_bookmarks',JSON.stringify([
        {id:'s1',name:'Sampling Design Studio',type:'Lab',url:'/Labs/sampling-design-lab.html',addedAt:'2026-12-21T00:00:00Z'},
        {id:'s2',name:'Fieldwork Planner Studio',type:'Lab',url:'/Labs/fieldwork-planner-lab.html',addedAt:'2026-12-25T00:00:00Z'},
        {id:'s3',name:'<img src=x onerror=alert(1)>',type:'Reading',url:'https://example.invalid/read',addedAt:'2026-12-24T00:00:00Z'},
        {id:'s4',name:'Unsafe link',url:'javascript:alert(1)',addedAt:'2026-12-26T00:00:00Z'}
      ]));
      localStorage.setItem('im-theme','light');
    });
    await page.setViewport({width:1280,height:900});
    await page.goto(origin + '/account.html', {waitUntil:'domcontentloaded'});
    await page.waitForFunction(() => window.AuthGate && AuthGate._protected && window.__learnerTestSignIn);
    assert.equal(await page.$eval('#learningReturn',el=>el.hidden),true,'hidden before authentication');
    await page.evaluate(() => window.__learnerTestSignIn());
    await page.waitForSelector('#learningReturn', {visible:true});
    const read = () => page.$eval('#learningResume',el=>({
      first:el.querySelector('h3').textContent,
      text:el.textContent,
      links:Array.from(el.querySelectorAll('a'),a=>a.getAttribute('href'))
    }));
    const r = await read();
    assert.match(r.first,/The Evidence Question/);
    assert.match(r.text,/Next unfinished module: Theory of Change/);
    assert.match(r.text,/2 of 14 modules marked complete on this browser/);
    assert.equal(r.links[0],'/courses/mel/#module2');
    assert.ok(r.links.includes('/courses/livelihoods/#rural-1'),'real nonstandard section ID');
    assert.ok(r.links.includes('/courses/powerBI/powerbi.html#module2'));
    assert.ok(r.links.includes('/courses/sel/#module2'),'legacy uppercase course ID');
    assert.ok(r.links.includes('/courses/causal/'),'uncertain history links only to overview');
    assert.ok(!r.links.some(h=>h.startsWith('/courses/causal/#')));
    assert.ok(!r.links.some(h=>h.startsWith('/courses/dataviz/')),'complete course omitted');
    assert.equal(await page.$eval('#learningResume progress',el=>el.value),2);
    const saved = await page.$$eval('#learningSaved .lr-resource',els=>els.map(e=>e.textContent));
    assert.deepEqual(saved,['Fieldwork Planner Studio','<img src=x onerror=alert(1)>','Sampling Design Studio']);
    assert.equal(await page.$$eval('#learningSaved img',els=>els.length),0,'bookmark names are text, not HTML');
    assert.equal(await page.$$eval('#learningSaved a[href^="javascript:"]',els=>els.length),0);
    // Existing bookmark manager remains accessible through its own tab.
    await page.evaluate(() => document.getElementById('lt-tab-notes').click());
    await page.click('#learningSaved a[href="#my-tools"]');
    assert.equal(await page.$eval('#lt-tab-bookmarks',el=>el.getAttribute('aria-selected')),'true');
    // Cross-tab tracker update and bookmark sync use existing state/event flow.
    await page.evaluate(() => {
      IMState.courseProgress.setOne('mel',{courseId:'mel',completed:['module1','module2','module3'],
        totalModules:14,percentage:21,updatedAt:'2026-12-27T00:00:00Z'});
      window.dispatchEvent(new StorageEvent('storage',{key:IMState.KEYS.COURSE_PROGRESS_PREFIX+'mel'}));
      IMState.bookmarks.set([{id:'new',name:'MEL Studio',type:'Lab',url:'/Labs/mel-lab.html',addedAt:'2026-12-27T00:00:00Z'}]);
      window.dispatchEvent(new CustomEvent('dataSynced'));
    });
    assert.equal((await read()).links[0],'/courses/mel/#module4');
    assert.deepEqual(await page.$$eval('#learningSaved .lr-resource',els=>els.map(e=>e.textContent)),['MEL Studio']);

    // The new panel uses its own responsive grid, not a second site layout.
    for (const theme of ['light','dark']) {
      await page.setViewport({width:390,height:844});
      await page.evaluate(t=>{
        document.documentElement.dataset.theme=t;
        document.body.classList.toggle('dark-mode',t==='dark');
        document.body.classList.toggle('light-mode',t==='light');
      },theme);
      assert.ok(await page.$eval('#learningReturn',el=>{
        const b=el.getBoundingClientRect();
        return b.left>=-1 && b.right<=window.innerWidth+1 && el.scrollWidth<=el.clientWidth+1;
      }),theme+' mobile panel overflow');
    }
    await page.evaluate(() => {
      ['mel','livelihoods','powerBI','SEL','causal','dataviz'].forEach(id=>IMState.courseProgress.clearOne(id));
      IMState.bookmarks.clear();
      window.dispatchEvent(new StorageEvent('storage',{key:IMState.KEYS.COURSE_PROGRESS_PREFIX+'mel'}));
    });
    assert.match(await page.$eval('#learningResume',el=>el.textContent),/No unfinished course progress/);
    assert.match(await page.$eval('#learningSaved',el=>el.textContent),/Bookmark a course/);
    await page.evaluate(()=>window.__learnerTestSignOut());
    assert.equal(await page.$eval('#learningReturn',el=>el.hidden),true,'hidden after logout');
    assert.equal(await page.$eval('#learningSaved',el=>el.textContent),'');
    // Confirm the signed-in-only panel did not remove existing sections.
    for (const id of ['profileForm','certificatesCard','my-tools','gamifStreak','bookmarkCount']) {
      assert.ok(await page.$('#'+id),id+' retained');
    }
    console.log('PASS: account auth gate, exact resume links, ambiguous history, synced bookmarks, tools tab, mobile light/dark, empty history, logout');
  } finally {
    if (browser) await browser.close();
    server.close();
  }
}
main().catch(e=>{console.error(e);process.exitCode=1;});
