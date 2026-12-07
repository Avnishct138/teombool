#!/usr/bin/env node
/**
 * Rendered verification of the Jotform agent (NEXI) and the bottom-right
 * corner it shares with the site's own controls.
 *
 * Checks, on the real pages:
 *   - /teom/agent.css and /teom/agent.js are served,
 *   - the agent bubble, the ⚙ gear and the 🌐 language pill are on screen,
 *   - none of them overlap each other (or the AGNi launcher / the Te'o bool
 *     tab bar),
 *   - the ⚙ panel opens, the switch hides the bubble and "remove" takes it
 *     away, and the choice survives a reload,
 *   - no console errors and no CSP violations.
 *
 * Run with:
 *   NODE_PATH=/usr/local/lib/node_modules node scripts/verify-agent.mjs [origin]
 */
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const ORIGIN = process.argv[2] || process.env.TEOM_ORIGIN || 'https://teom.avnishchandrathapliyal.workers.dev';

const VIEWPORTS = [
  { name: 'phone', width: 390, height: 844 },
  { name: 'desktop', width: 1280, height: 800 },
];

const PAGES = [
  { name: 'home', path: '/' },
  { name: 'agni', path: '/hi/agni' },
  { name: 'en', path: '/en' },
  { name: 'jit', path: '/jit' },
];

const SEL = {
  bubble: '.ai-agent-chat-avatar',
  gear: '#teom-gear',
  lang: '.teom-lang-btn',
  agni: '#agni-assistant-toggle',
  tabbar: '.tabbar',
};

const overlaps = (a, b) => !(a.r <= b.l || b.r <= a.l || a.bt <= b.t || b.bt <= a.t);

const browser = await chromium.launch();
let failures = 0;

function fail(msg) {
  failures++;
  console.log('  ✗ ' + msg);
}
function ok(msg) {
  console.log('  ✓ ' + msg);
}

/* ── the static files ─────────────────────────────────────────────────── */
for (const file of ['/teom/agent.css', '/teom/agent.js']) {
  const res = await fetch(ORIGIN + file);
  if (res.ok) ok(file + ' → ' + res.status);
  else fail(file + ' → ' + res.status);
}

/* ── the pages ────────────────────────────────────────────────────────── */
for (const page of PAGES) {
  for (const vp of VIEWPORTS) {
    const context = await browser.newContext({
      viewport: { width: vp.width, height: vp.height },
      deviceScaleFactor: 2,
    });
    const p = await context.newPage();
    const errors = [];
    p.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text().slice(0, 160));
    });
    p.on('pageerror', (e) => errors.push(String(e).slice(0, 160)));

    console.log('\n' + page.name + ' ' + vp.name + ' ' + ORIGIN + page.path);
    await p.goto(ORIGIN + page.path, { waitUntil: 'load' });
    await p.waitForTimeout(9000);

    const html = await p.content();
    if (html.includes('/teom/agent.js')) ok('agent script injected');
    else fail('agent script missing');

    const rects = await p.evaluate((SEL) => {
      const out = {};
      for (const [key, sel] of Object.entries(SEL)) {
        const el = document.querySelector(sel);
        if (!el) {
          out[key] = null;
          continue;
        }
        const r = el.getBoundingClientRect();
        if (!r.width) {
          out[key] = null;
          continue;
        }
        out[key] = { l: Math.round(r.left), t: Math.round(r.top), r: Math.round(r.right), bt: Math.round(r.bottom) };
      }
      return out;
    }, SEL);

    const keys = Object.keys(rects).filter((k) => rects[k]);
    const clashes = [];
    for (let i = 0; i < keys.length; i++) {
      for (let j = i + 1; j < keys.length; j++) {
        if (overlaps(rects[keys[i]], rects[keys[j]])) clashes.push(keys[i] + '×' + keys[j]);
      }
    }
    if (clashes.length) fail('overlap: ' + clashes.join(', '));
    else ok('no overlap (' + keys.join(', ') + ')');

    if (rects.bubble && rects.gear && rects.lang) ok('bubble, gear and language pill are on screen');
    else fail('one of bubble/gear/language pill is missing');

    if (errors.length) fail('console errors: ' + JSON.stringify(errors.slice(0, 3)));
    else ok('no console errors');

    await context.close();
  }
}

/* ── the ⚙ panel (once, on the home page) ─────────────────────────────── */
{
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  const p = await context.newPage();
  console.log('\nsettings panel ' + ORIGIN + '/');
  await p.goto(ORIGIN + '/', { waitUntil: 'load' });
  await p.waitForTimeout(9000);

  await p.click('#teom-gear');
  await p.waitForTimeout(600);
  const panelOpen = await p.evaluate(() => {
    const el = document.getElementById('teom-gear-panel');
    return !!el && !el.hidden;
  });
  if (panelOpen) ok('⚙ panel opens');
  else fail('⚙ panel did not open');

  await p.click('.teom-gear-sw');
  await p.waitForTimeout(800);
  const off = await p.evaluate(() => ({
    pref: localStorage.getItem('teom.agent.pref'),
    bubbleHidden: !document.querySelector('.ai-agent-chat-avatar') ||
      document.querySelector('.ai-agent-chat-avatar').getBoundingClientRect().width === 0,
  }));
  if (off.pref === 'off' && off.bubbleHidden) ok('switch off hides the bubble');
  else fail('switch off did not hide the bubble: ' + JSON.stringify(off));

  await p.reload({ waitUntil: 'load' });
  await p.waitForTimeout(6000);
  const afterReload = await p.evaluate(() => ({
    pref: localStorage.getItem('teom.agent.pref'),
    root: document.querySelectorAll('[id^="JotformAgent-"]').length,
  }));
  if (afterReload.pref === 'off' && afterReload.root === 0) ok('after a reload the widget is not loaded at all');
  else fail('widget still loaded after switching off: ' + JSON.stringify(afterReload));

  await p.click('#teom-gear');
  await p.waitForTimeout(400);
  await p.click('.teom-gear-remove');
  await p.waitForTimeout(800);
  const removed = await p.evaluate(() => localStorage.getItem('teom.agent.pref'));
  if (removed === 'removed') ok('"remove completely" is remembered');
  else fail('remove did not store the preference: ' + removed);

  await p.click('.teom-gear-remove');
  await p.waitForTimeout(2000);
  const back = await p.evaluate(() => ({
    pref: localStorage.getItem('teom.agent.pref'),
    bubble: !!document.querySelector('.ai-agent-chat-avatar'),
  }));
  if (back.pref === 'on' && back.bubble) ok('"bring it back" works');
  else fail('bring it back failed: ' + JSON.stringify(back));

  await context.close();
}

await browser.close();
console.log('\n' + (failures ? failures + ' check(s) FAILED' : 'all checks passed'));
process.exit(failures ? 1 : 0);
