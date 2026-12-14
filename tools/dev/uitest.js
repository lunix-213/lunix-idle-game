/* Playwright UI test of the whole interface in headless Chromium: title screen, HUD, menu and every
   screen at 1280x720 and 375x667, twice — a brand-new game (A) and a progressed save (B, built by
   scripts/mksave.js). For each view it reports page/console errors, clipped or overflowing elements,
   unresolved text ({n}, undefined, NaN), empty buttons and broken images, and clicks the buttons.
   Usage: node scripts/uitest.js [quick]   (quick = no screenshots) */
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs'), url = require('url');
const ROOT = path.join(__dirname, '..', '..');
const WORK = path.join(__dirname, '.work');
const SHOTS = path.join(WORK, 'ui');
const INDEX = url.pathToFileURL(path.join(ROOT, 'index.html')).href;
const KEY = 'lunix_isekai_world_save';
const VPS = [{ width: 1280, height: 720 }, { width: 375, height: 667 }];
const QUICK = !!process.argv[2];
const SAVE = fs.readFileSync(path.join(WORK, 'save_prog.json'), 'utf8');
const TILES = ['heroes', 'gacha', 'fortress', 'equipment', 'missions', 'login', 'explore', 'tower', 'boss', 'codex', 'achievements', 'profile', 'settings'];
const errors = [], fails = [];
let shots = 0, label = '';

/* geometry + text checks of everything visible inside scopeSel */
const MEASURE = (scopeSel) => {
  const vw = innerWidth, scope = document.querySelector(scopeSel) || document.body, over = [], cut = [], btnOver = [], emptyBtn = [], broken = [];
  const cls = (el) => { const c = el.className, s = c && c.baseVal !== undefined ? c.baseVal : String(c || ''); return '.' + s.trim().split(/\s+/).filter(Boolean).slice(0, 2).join('.'); };
  const name = (el) => el.tagName.toLowerCase() + cls(el);
  const vis = (el) => { const cs = getComputedStyle(el); return cs.display !== 'none' && cs.visibility !== 'hidden'; };
  let n = 0, el, r, cs, p, scrolled;
  for (el of scope.querySelectorAll('*')) {
    if (el.namespaceURI === 'http://www.w3.org/2000/svg' && el.tagName.toLowerCase() !== 'svg') continue;
    if (!vis(el)) continue;
    r = el.getBoundingClientRect();
    if (!r.width || !r.height) continue;
    n++;
    if (r.right > vw + 1 || r.left < -1) {
      for (p = el.parentElement, scrolled = false; p && p !== document.documentElement; p = p.parentElement) {
        cs = getComputedStyle(p); if (/(auto|scroll)/.test(cs.overflowX) && p.scrollWidth > p.clientWidth + 1) { scrolled = true; break; }
      }
      if (!scrolled) over.push(name(el) + '[' + Math.round(r.left) + ',' + Math.round(r.right) + ']');
    }
    cs = getComputedStyle(el);
    if (cs.overflowX === 'hidden' && el.scrollWidth > el.clientWidth + 1 && cs.textOverflow !== 'ellipsis' && !/\bellip\b/.test(cls(el))) cut.push(name(el) + ' ' + el.scrollWidth + '>' + el.clientWidth);
    if (el.tagName === 'BUTTON') {
      if (!el.textContent.trim() && !el.querySelector('svg')) emptyBtn.push(name(el));
      else if (el.scrollWidth > el.clientWidth + 1 && cs.overflowX !== 'visible') btnOver.push(name(el) + ' "' + el.textContent.trim().slice(0, 16) + '" ' + el.scrollWidth + '>' + el.clientWidth);
    }
    if (el.tagName === 'IMG' && el.complete && !el.naturalWidth && !el.classList.contains('img-miss')) broken.push((el.getAttribute('src') || '').slice(-36));
  }
  const bad = (document.body.innerText || '').match(/\{[a-z]+\}|undefined|NaN|\[object Object\]/g) || [];
  return { n, over, cut, btnOver, emptyBtn: emptyBtn.slice(0, 5), broken, bad: bad.slice(0, 6),
    hscroll: document.documentElement.scrollWidth > vw + 1 ? document.documentElement.scrollWidth : 0 };
};
function report(m) {
  const probs = [];
  if (m.hscroll) probs.push('PAGE HSCROLL ' + m.hscroll);
  if (m.over.length) probs.push('outside viewport x' + m.over.length + ': ' + m.over.slice(0, 5).join(' '));
  if (m.cut.length) probs.push('cut x' + m.cut.length + ': ' + m.cut.slice(0, 5).join(' '));
  if (m.btnOver.length) probs.push('button overflow x' + m.btnOver.length + ': ' + m.btnOver.slice(0, 4).join(' '));
  if (m.emptyBtn.length) probs.push('empty buttons: ' + m.emptyBtn.join(' '));
  if (m.broken.length) probs.push('broken images x' + m.broken.length + ': ' + m.broken.slice(0, 3).join(' '));
  if (m.bad.length) probs.push('unresolved text: ' + m.bad.join(' | '));
  console.log(('  ' + label).padEnd(30) + ' el=' + String(m.n).padEnd(5) + (probs.length ? 'PROBLEM ' + probs.join('\n' + ' '.repeat(39)) : 'ok'));
  if (probs.length) fails.push(label + ': ' + probs.join('; '));
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function measure(page, lab, sel) { label = lab; const m = await page.evaluate(MEASURE, sel || '#screen'); report(m); return m; }
async function shot(page, name) { if (QUICK) return; await page.screenshot({ path: path.join(SHOTS, name + '.png') }); shots++; }
async function reset(page, ms) { await page.evaluate(() => { LX.Dom.closeModal(); LX.App.close(); LX.HUD.hidePop(); LX.HUD.hidePick(); }); await sleep(ms || 250); }
async function closeModal(page) { const b = page.locator('#modal [data-close]').first(); if (await b.count()) await b.dispatchEvent('click').catch(() => {}); await sleep(250); await page.evaluate(() => LX.Dom.closeModal()); await sleep(200); }
async function openMenu(page) { await reset(page); await page.locator('.ibtn-menu').first().dispatchEvent('click'); await sleep(350); }
async function openTile(page, s) { await openMenu(page); await page.locator('.menu-tile[data-s="' + s + '"]').first().dispatchEvent('click'); await sleep(400); }
/* click the n-th enabled match; reports a failure only when the element exists and the click throws */
async function clickN(page, sel, nth, wait) {
  const l = page.locator(sel).nth(nth || 0);
  if (!(await l.count())) return false;
  if (await l.isDisabled().catch(() => false)) return false;
  await l.dispatchEvent('click').catch((e) => fails.push(label + ': click failed ' + sel + ' -> ' + e.message.split('\n')[0]));
  await sleep(wait || 350);
  return true;
}
async function run(name, fn) {
  try { await fn(); } catch (e) { fails.push(name + ' ABORTED: ' + e.message.split('\n')[0]); console.log('  !! ' + name + ' aborted: ' + e.message.split('\n')[0]); }
}
async function mode(page, want) { const m = await page.evaluate(() => LX.Game.mode); if (m !== want) fails.push('game mode is ' + m + ', expected ' + want); return m; }

const EXTRA = {
  heroes: async (page, tag) => {
    await clickN(page, '.hero-card', 0, 450); await measure(page, tag + ' hero detail'); await shot(page, tag + '_hero');
    await clickN(page, '[data-act="lv"]', 0, 450); await clickN(page, '[data-act="team"]', 0, 450);
    await clickN(page, '[data-act="tab"]', 1, 350); await measure(page, tag + ' hero tab 2'); await clickN(page, '.s-close', 0, 350); await measure(page, tag + ' heroes back');
  },
  gacha: async (page, tag) => {
    await clickN(page, '[data-act="rates"]', 0, 450); await measure(page, tag + ' gacha rates', '#modal .modal'); await shot(page, tag + '_rates'); await closeModal(page);
    await clickN(page, '[data-act="history"]', 0, 450); await measure(page, tag + ' gacha history', '#modal .modal'); await closeModal(page);
    await clickN(page, '[data-act="pull"][data-n="1"]', 0, 4200); await measure(page, tag + ' gacha summon'); await shot(page, tag + '_summon');
    await clickN(page, '[data-act="skip"]', 0, 900); await measure(page, tag + ' gacha result');
    await clickN(page, '[data-act="close"]', 0, 500); await clickN(page, '[data-act="again"]', 0, 7000); await clickN(page, '[data-act="close"]', 0, 500);
    await clickN(page, '[data-act="banner"]', 1, 400); await measure(page, tag + ' gacha banner 2');
  },
  fortress: async (page, tag) => {
    await clickN(page, '[data-act="up"]:not([disabled])', 0, 500); await measure(page, tag + ' fortress upgraded');
    await clickN(page, '[data-act="tab"]', 1, 350); await measure(page, tag + ' fortress research'); await clickN(page, '[data-act="tech"]:not([disabled])', 0, 500);
  },
  equipment: async (page, tag) => {
    await clickN(page, '.item-card[data-uid]', 0, 450); await measure(page, tag + ' item modal', '#modal .modal'); await shot(page, tag + '_item');
    await clickN(page, '#modal [data-act="lock"]', 0, 300); await clickN(page, '#modal [data-act="enh"]', 0, 450); await clickN(page, '#modal [data-act="equip"]', 0, 500); await closeModal(page);
    await clickN(page, '[data-act="pickHero"]', 1, 350); await measure(page, tag + ' equipment hero 2');
    await clickN(page, '[data-act="forge"]', 0, 600); await clickN(page, '[data-act="junk"]', 0, 400); await measure(page, tag + ' junk confirm', '#modal .modal');
    await clickN(page, '#modal [data-act]', 0, 700);
  },
  missions: async (page, tag) => {
    await clickN(page, '[data-act="claim"]', 0, 700); await closeModal(page); await clickN(page, '[data-act="claimAll"]', 0, 900); await measure(page, tag + ' missions loot', '#modal .modal'); await closeModal(page);
    await clickN(page, '[data-act="tab"]', 1, 350); await measure(page, tag + ' missions weekly');
  },
  login: async (page, tag) => { await clickN(page, '[data-act="claim"]', 0, 900); await measure(page, tag + ' login loot', '#modal .modal'); await closeModal(page); await measure(page, tag + ' login claimed'); },
  explore: async (page, tag) => {
    await clickN(page, '[data-act="claimX"]:not([disabled])', 0, 900); await measure(page, tag + ' explore loot', '#modal .modal'); await closeModal(page);
    await measure(page, tag + ' explore claimed'); await clickN(page, '[data-act="startX"]:not([disabled])', 0, 500); await measure(page, tag + ' explore started');
  },
  tower: async (page, tag) => {
    await clickN(page, '[data-act="start"]', 0, 1600); await mode(page, 'tower'); await measure(page, tag + ' HUD tower', '#hud'); await shot(page, tag + '_tower');
    await clickN(page, '#hud [data-act="return"]', 0, 900); await page.evaluate(() => LX.App.actReturn()); await sleep(600); await mode(page, 'main');
  },
  boss: async (page, tag) => {
    await clickN(page, '[data-act="start"]', 0, 1600); await mode(page, 'boss'); await measure(page, tag + ' HUD boss', '#hud'); await shot(page, tag + '_boss');
    await clickN(page, '#hud [data-act="return"]', 0, 900); await page.evaluate(() => LX.App.actReturn()); await sleep(600); await mode(page, 'main');
  },
  codex: async (page, tag) => {
    await clickN(page, '.codex-card:not(.unseen):not(.boss)', 0, 450); await measure(page, tag + ' codex enemy', '#modal .modal'); await closeModal(page);
    await clickN(page, '.codex-card.boss', 0, 450); await measure(page, tag + ' codex boss', '#modal .modal'); await shot(page, tag + '_codex'); await closeModal(page);
    await clickN(page, '.codex-card.unseen', 0, 450); await measure(page, tag + ' codex unseen', '#modal .modal'); await closeModal(page);
  },
  achievements: async (page, tag) => {
    await clickN(page, '[data-act="cat"]', 5, 350); await measure(page, tag + ' achievements cat 6');
    await clickN(page, '[data-act="claim"]', 0, 600); await clickN(page, '[data-act="claimAll"]', 0, 900); await measure(page, tag + ' achievements loot', '#modal .modal'); await closeModal(page);
  },
  profile: async (page, tag) => {
    await clickN(page, '[data-act="cos"]:not([disabled])', 0, 450); await clickN(page, '[data-act="editName"]', 0, 400);
    await page.fill('#modal input.inpt', 'Komandan Uji').catch(() => {}); await clickN(page, '#modal [data-act="saveName"]', 0, 450);
    await measure(page, tag + ' profile renamed');
    await clickN(page, '[data-act="tab"]', 1, 350); await measure(page, tag + ' profile data'); await clickN(page, '[data-act="saveNow"]', 0, 350);
    await clickN(page, '[data-act="export"]', 0, 450); await measure(page, tag + ' profile export', '#modal .modal'); await clickN(page, '#modal [data-act="copy"]', 0, 300); await closeModal(page);
    await clickN(page, '[data-act="import"]', 0, 400); await page.fill('#modal textarea', 'bukan kode').catch(() => {}); await clickN(page, '#modal [data-act="doImport"]', 0, 350); await measure(page, tag + ' profile bad import'); await closeModal(page);
  },
  settings: async (page, tag) => {
    await clickN(page, '[data-act="graphics"][data-v="low"]', 0, 300); await clickN(page, '[data-act="graphics"][data-v="ultra"]', 0, 300);
    await page.evaluate(() => { const e = document.querySelector('[data-live="particles"]'); e.value = 40; e.dispatchEvent(new Event('input', { bubbles: true })); }); await sleep(200);
    await clickN(page, '[data-act="lang"][data-v="en"]', 0, 450); await measure(page, tag + ' settings EN'); await shot(page, tag + '_settings_en');
    await clickN(page, '[data-act="lang"][data-v="id"]', 0, 450);
    await clickN(page, '[data-act="fps"][data-v="30"]', 0, 250); await clickN(page, '[data-act="fps"][data-v="60"]', 0, 250);
    await clickN(page, '[data-act="damageNumbers"]', 0, 200); await clickN(page, '[data-act="damageNumbers"]', 0, 200);
    await clickN(page, '[data-act="performance"]', 0, 200); await clickN(page, '[data-act="performance"]', 0, 200);
    await clickN(page, '[data-act="soundTest"]', 0, 200); await clickN(page, '[data-act="reset"]', 0, 400); await clickN(page, '#modal [data-act]', 0, 450); await measure(page, tag + ' settings reset');
  }
};
const HUD = async (page, tag) => {
  await measure(page, tag + ' HUD', '#hud'); await shot(page, tag + '_hud');
  await clickN(page, '.cbtn-speed', 0, 200); await clickN(page, '.cbtn-speed', 0, 200); await clickN(page, '.cbtn-speed', 0, 200);
  await clickN(page, '[data-act="nums"]', 0, 200); await clickN(page, '[data-act="nums"]', 0, 200);
  await clickN(page, '[data-act="hero"]', 0, 450); await measure(page, tag + ' HUD hero popup'); await shot(page, tag + '_pop'); await page.evaluate(() => LX.HUD.hidePop()); await sleep(200);
  await clickN(page, '[data-act="more"]', 0, 400); await measure(page, tag + ' HUD more'); await page.evaluate(() => LX.HUD.hidePop()); await sleep(200);
  await clickN(page, '[data-act="profile"]', 0, 450); await measure(page, tag + ' HUD profile chip'); await reset(page);
  await clickN(page, '[data-act="wave"]', 0, 450); await measure(page, tag + ' HUD wave chip'); await reset(page);
  await clickN(page, '.cbtn-pause', 0, 450); await measure(page, tag + ' HUD pause box', '#hud-pausebox');
  await clickN(page, '#hud-pausebox [data-act="settings"]', 0, 400); await measure(page, tag + ' settings from pause'); await reset(page);
  await clickN(page, '.cbtn-pause', 0, 450); await clickN(page, '#hud-pausebox [data-act="resume"]', 0, 400);
};
const QUICK_TILES = ['missions', 'login', 'explore'];
(async () => {
  if (!QUICK) fs.mkdirSync(SHOTS, { recursive: true });
  const browser = await chromium.launch({ args: ['--allow-file-access-from-files'] });
  try {
    for (const vp of VPS) {
      const tag = (process.argv[2] ? 'Q' : '') + vp.width;
      for (const sc of ['A', 'B']) {
        console.log('--- scenario ' + sc + ' ' + vp.width + 'x' + vp.height + ' ---');
        label = 'boot';
        const ctx = await browser.newContext({ viewport: vp });
        if (sc === 'B') await ctx.addInitScript((a) => { if (!sessionStorage.getItem('seeded')) { localStorage.setItem(a.k, a.v); sessionStorage.setItem('seeded', '1'); } }, { k: KEY, v: SAVE });
        const page = await ctx.newPage();
        page.on('pageerror', (e) => errors.push(sc + ' ' + vp.width + ' pageerror: ' + e.message));
        page.on('console', (m) => { if (m.type() === 'error') errors.push(sc + ' ' + vp.width + ' console: ' + m.text().slice(0, 200)); });
        await page.goto(INDEX);
        await sleep(900);
        await measure(page, sc + ' ' + vp.width + ' title'); await shot(page, tag + sc + '_title');
        await run('start', async () => { await page.locator(sc === 'A' ? '[data-act="start"]' : '[data-act="continue"]').first().dispatchEvent('click'); await sleep(1600); });
        if (sc === 'B') { await measure(page, 'B ' + vp.width + ' offline modal', '#modal .modal'); await shot(page, tag + 'B_offline'); await closeModal(page); }
        await run('HUD', () => HUD(page, sc + ' ' + vp.width));
        if (sc === 'A') {
          await openMenu(page); await measure(page, 'A ' + vp.width + ' pause menu'); await shot(page, tag + 'A_menu');
          for (const s of ['explore', 'tower', 'boss']) {
            await openMenu(page); await page.locator('.menu-tile[data-s="' + s + '"]').first().dispatchEvent('click'); await sleep(300);
            const cur = await page.evaluate(() => LX.App.cur);
            if (cur !== 'pause') fails.push('locked tile ' + s + ' opened screen ' + cur);
          }
          await reset(page);
        }
        for (const s of TILES) {
          if (sc === 'A' && QUICK_TILES.indexOf(s) >= 0) { await openTile(page, s); await measure(page, 'A ' + vp.width + ' ' + s); await reset(page); continue; }
          await run(s, async () => { await openTile(page, s); await measure(page, sc + ' ' + vp.width + ' ' + s); await shot(page, tag + sc + '_' + s); await EXTRA[s](page, sc + ' ' + vp.width); await reset(page); });
        }
        if (sc === 'A') {
          await openTile(page, 'settings');
          await run('wipe', async () => {
            await clickN(page, '[data-act="tab"]', 1, 300).catch(async () => { await openTile(page, 'profile'); await clickN(page, '[data-act="tab"]', 1, 300); });
            await measure(page, 'A ' + vp.width + ' profile data'); await clickN(page, '[data-act="wipe"]', 0, 400); await measure(page, 'A ' + vp.width + ' wipe confirm', '#modal .modal'); await shot(page, tag + 'A_wipe');
            await clickN(page, '#modal [data-act]', 0, 600); await sleep(500);
            const onTitle = await page.evaluate(() => LX.App.cur === 'title' && !LX.Save.exists());
            if (!onTitle) fails.push('wipe did not return to an empty title screen'); else console.log('  wipe -> title screen, save removed: ok');
          });
          await run('pick overlay', async () => {
            await page.evaluate(() => { const old = LX.Save.load(); LX.Save.clear(); LX.App.enterGame(true); });
            await sleep(800);
            await page.evaluate(() => { LX.Game.setAuto(false); for (let i = 0; i < 3000 && !LX.Game.sim.pick; i++) LX.Game.tick(0.25); });
            await sleep(300);
            const has = await page.evaluate(() => !!LX.Game.sim.pick);
            if (!has) { console.log('  pick overlay not reached in 3000 ticks'); return; }
            await measure(page, 'A ' + vp.width + ' pick overlay', '#pick'); await shot(page, tag + 'A_pick');
            await clickN(page, '.pick-card', 0, 500);
          });
        }
        await ctx.close();
      }
    }
  } catch (e) { errors.push('TEST ABORTED: ' + e.message); }
  await browser.close();
  console.log('---'); console.log('screenshots: ' + shots + ' | layout/text problems: ' + fails.length + ' | page errors: ' + errors.length);
  fails.slice(0, 80).forEach((f) => console.log('LAYOUT ' + f));
  errors.slice(0, 40).forEach((e) => console.log('ERROR ' + e));
  fs.writeFileSync(path.join(WORK, 'uitest_last.txt'), fails.concat(errors).join('\n') + '\n');
})();
