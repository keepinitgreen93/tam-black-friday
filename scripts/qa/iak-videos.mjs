// Real-Chrome QA for the Instant Authority Kit page videos (KitVideo.tsx).
// Usage: node scripts/qa/iak-videos.mjs <baseUrl> <outDir> <width> [mobile] [pages=sales,upsell,downsell,thankyou,accelerator,accelerator_downsell]
// Drives real Chrome over CDP: muted autoplay, the sound overlay, captions, mini player (sales), layout order
// (video under the headline and above the button), console errors, media requests, screenshots.
// It NEVER clicks a buy or Yes button and blocks the Meta pixel. The upsell page needs an order in the tab, so it
// puts a placeholder session in sessionStorage (the same key the checkout writes); no request pays anything.
import fs from 'node:fs';
import { launch, sleep, click } from './cdp.mjs';

const [BASE, OUT, WIDTH = '1440', MOBILE = '', PAGES = 'sales,upsell,downsell,thankyou'] = process.argv.slice(2);
const mobile = MOBILE === 'mobile';
const W = Number(WIDTH);
const H = mobile ? 844 : 900;
fs.mkdirSync(OUT, { recursive: true });

const DEFS = {
  sales: { path: '/', slug: 'iak-sales-vsl-v3', mini: true, session: false },
  upsell: { path: '/digital-cgo', slug: 'iak-upsell-academy', mini: false, session: true },
  downsell: { path: '/digital-cgo', slug: 'iak-downsell-academy', mini: false, session: true, toDownsell: true },
  thankyou: { path: '/website-funnel-kit/thank-you', slug: 'iak-thank-you', mini: false, session: false },
  // Growth Accelerator (2026-12-15): the $997 offer, and the split pay downsell after its "No thanks".
  accelerator: { path: '/growth-accelerator', slug: 'iak-upsell-accelerator', mini: false, session: true },
  accelerator_downsell: { path: '/growth-accelerator', slug: 'iak-downsell-accelerator', mini: false, session: true, toDownsell: true, downSel: '[data-ga-downsell] .bfp' },
};

const out = [];
for (const key of PAGES.split(',')) {
  const d = DEFS[key];
  const b = await launch({ browser: process.env.BROWSER || 'chrome', outDir: `${OUT}/_p`, port: 9600 + Math.floor(Math.random() * 300) });
  const res = { page: key, url: BASE + d.path, width: W, mobile, browser: b.version, checks: {}, consoleErrors: [], failedReqs: [], media: [] };
  const urls = new Map();
  b.on((m) => {
    if (m.method === 'Network.responseReceived') {
      const r = m.params.response;
      if (/iak-/.test(r.url)) res.media.push({ f: r.url.split('/v/')[1] || r.url, s: r.status, type: r.headers['content-type'] || r.headers['Content-Type'] || null, range: (r.requestHeaders || {}).Range || (r.requestHeaders || {}).range || null, cr: r.headers['content-range'] || r.headers['Content-Range'] || null });
    }
    if (m.method === 'Network.requestWillBeSent') urls.set(m.params.requestId, m.params.request.url);
    if (m.method === 'Network.loadingFailed' && m.params.errorText !== 'net::ERR_ABORTED' && !/BLOCKED_BY_CLIENT/.test(m.params.errorText)) res.failedReqs.push(m.params.errorText + ' ' + (m.params.type || '') + ' ' + (urls.get(m.params.requestId) || '').slice(0, 120));
    if (m.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(m.params.type)) res.consoleErrors.push(m.params.type + ': ' + m.params.args.map((a) => a.value ?? a.description).join(' ').slice(0, 300));
    if (m.method === 'Runtime.exceptionThrown') res.consoleErrors.push('EXC: ' + (m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text).slice(0, 300));
    if (m.method === 'Log.entryAdded' && ['error', 'warning'].includes(m.params.entry.level)) res.consoleErrors.push('LOG ' + m.params.entry.level + ': ' + m.params.entry.text.slice(0, 200) + ' ' + (m.params.entry.url || ''));
  });
  for (const x of ['Network', 'Page', 'Runtime', 'Log']) await b.send(x + '.enable');
  await b.send('Network.setBlockedURLs', { urls: ['*facebook.com/tr*', '*connect.facebook.net*', '*googletagmanager.com*', '*google-analytics.com*'] });
  await b.send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: mobile ? 2 : 1, mobile });
  if (mobile) {
    await b.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
    await b.send('Emulation.setUserAgentOverride', { userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Mobile Safari/537.36' });
  }
  if (d.session) await b.send('Page.addScriptToEvaluateOnNewDocument', { source: `try{sessionStorage.setItem('tam.cf.session.v1', JSON.stringify({orderId:'qa-placeholder',session:'qa-placeholder'}))}catch(e){}` });
  const shot = async (n) => { const s = await b.send('Page.captureScreenshot', { format: 'png' }); const f = `${OUT}/${key}-${W}-${n}.png`; fs.writeFileSync(f, Buffer.from(s.result.data, 'base64')); return f; };
  const J = async (e) => { const v = await b.evalJS(e); return typeof v === 'string' && (v[0] === '{' || v[0] === '[') ? JSON.parse(v) : v; };
  const state = () => J(`(()=>{const v=document.querySelector('.bfp__video');const r=document.querySelector('.bfp');if(!v)return JSON.stringify({noPlayer:true});return JSON.stringify({st:r.dataset.state,dock:r.dataset.dock,t:+v.currentTime.toFixed(2),paused:v.paused,muted:v.muted,rs:v.readyState,dur:+v.duration.toFixed(1),vw:v.videoWidth,err:v.error&&v.error.code,tracks:[...v.textTracks].map(t=>t.mode+':'+(t.cues?t.cues.length:0)),src:v.currentSrc.split('/v/')[1]||v.currentSrc,poster:(v.poster||'').split('/v/')[1]||v.poster})})()`);
  const rectOf = (sel) => J(`(()=>{const e=document.querySelector(${JSON.stringify(sel)});if(!e)return 'null';const r=e.getBoundingClientRect();return JSON.stringify({x:r.x,y:r.y,w:r.width,h:r.height})})()`);
  const tap = async (x, y) => {
    if (mobile) { await b.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] }); await sleep(60); await b.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); } else await click(b.send, x, y);
  };
  const tapSel = async (sel) => { const r = await rectOf(sel); if (!r) return false; await tap(r.x + r.w / 2, r.y + r.h / 2); return true; };

  await b.send('Page.navigate', { url: BASE + d.path + (BASE.includes('hire.') ? `?qa=${Date.now()}` : '') });
  for (let i = 0; i < 60; i++) { if (await J(`!!document.querySelector('.bfp')`)) break; await sleep(250); }
  if (d.toDownsell) {
    await sleep(800);
    const ok = await b.evalJS(`(()=>{const x=[...document.querySelectorAll('button.club-no')].find(b=>/no thanks/i.test(b.textContent));if(!x)return false;x.click();return true})()`);
    res.checks.reachedDownsellViaNoThanks = ok;
    for (let i = 0; i < 60; i++) { if (await J(`!!document.querySelector('${d.downSel || '[data-club-downsell] .bfp'}')`)) break; await sleep(250); }
  }
  res.checks.finalPath = await J(`location.pathname`);
  res.checks.playerMounted = await J(`!!document.querySelector('.bfp')`);
  // autoplay, muted, behind the overlay
  let st = null;
  for (let i = 0; i < 60; i++) { st = await state(); if (st.t > 1.5) break; await sleep(250); }
  res.checks.autoplayMuted = { ...st, advancing: st.t > 1.5, soundOverlay: await J(`(()=>{const s=document.querySelector('.bfp__sound');if(!s)return false;const r=s.getBoundingClientRect();return r.width>0&&getComputedStyle(s).visibility!=='hidden'&&getComputedStyle(s).display!=='none'})()`), overlayText: await J(`document.querySelector('.bfp__soundtxt')?.textContent`) };
  res.checks.slug = d.slug;
  res.checks.srcIsExpected = typeof st.src === 'string' && st.src.startsWith(d.slug + '_web.mp4') && String(st.poster).startsWith(d.slug + '_poster.jpg');
  res.checks.captionsShowing = (await state()).tracks;
  res.checks.docOverflowX = await J(`document.documentElement.scrollWidth - window.innerWidth`);
  // layout: video under the headline, above the button
  res.checks.layout = await J(`(()=>{const slot=document.querySelector('[data-kit-vsl]');const h=[...document.querySelectorAll('h1')].find(h=>h.offsetParent&&slot&&(h.compareDocumentPosition(slot)&4));const btn=[...document.querySelectorAll('a.v2-btn, button.v2-btn, [data-club-accept], button')].find(e=>slot&&(slot.compareDocumentPosition(e)&4)&&e.offsetParent&&!slot.contains(e)&&/get my|yes|start|add|log in|buy|\\$/i.test(e.textContent));const s=slot.getBoundingClientRect();const hb=h&&h.getBoundingClientRect();const bb=btn&&btn.getBoundingClientRect();return JSON.stringify({slotTop:Math.round(s.top+scrollY),slotBottom:Math.round(s.bottom+scrollY),w:Math.round(s.width),h:Math.round(s.height),ratio:+(s.width/s.height).toFixed(3),h1Bottom:hb?Math.round(hb.bottom+scrollY):null,h1Text:h?h.textContent.trim().slice(0,60):null,btnTop:bb?Math.round(bb.top+scrollY):null,btnText:btn?btn.textContent.trim().slice(0,50):null,videoUnderHeadline:!!hb&&s.top+scrollY>=hb.bottom+scrollY-2,videoAboveButton:!!bb&&s.bottom+scrollY<=bb.top+scrollY+2})})()`);
  res.screens = { load: await shot('1-load') };
  await b.evalJS(`(()=>{const e=document.querySelector('[data-kit-vsl]');const r=e.getBoundingClientRect();window.scrollTo(0, window.scrollY + r.top - ${mobile ? 90 : 70});})()`);
  await sleep(900);
  res.screens.inview = await shot('1b-player-in-view');

  if (d.mini) {
    // scroll away while it plays muted: mini player with the "Tap for sound" chip
    await b.evalJS(`window.scrollTo(0, 2200)`);
    await sleep(1500);
    const m = await state();
    res.checks.mini = { ...m, dockIsMini: m.dock === 'mini', chip: await J(`document.querySelector('.bfp__msndtxt')?.textContent`), rect: await rectOf('.bfp[data-dock="mini"]') };
    res.screens.mini = await shot('2-mini');
    const t0 = (await state()).t; await sleep(1500);
    res.checks.mini.advancing = (await state()).t > t0 + 0.8;
    await tapSel('.bfp__msnd');
    await sleep(900);
    const mu = await state();
    res.checks.mini.chipUnmutes = mu.muted === false;
    res.checks.mini.keepsPlaceAfterUnmute = mu.t >= m.t;
    res.screens.miniUnmuted = await shot('3-mini-unmuted');
    await b.evalJS(`window.scrollTo(0, 0)`);
    await sleep(1200);
    res.checks.backToMain = (await state()).dock;
    res.screens.back = await shot('4-back-to-top');
  } else {
    const before = await state();
    await tapSel('.bfp__sound');
    await sleep(1200);
    const a1 = await state();
    await sleep(2500);
    const a2 = await state();
    res.checks.soundOverlayClick = { unmuted: a1.muted === false, restartedNearZero: a1.t < 4 && a1.t < before.t + 1.5, advancing: a2.t > a1.t + 1.5, t: [before.t, a1.t, a2.t], st: a2.st };
    res.screens.playing = await shot('2-playing-sound');
  }
  // buttons are still plain navigation (nothing is clicked that could charge)
  res.checks.links = await J(`JSON.stringify([...document.querySelectorAll('main a[href], #main a[href], .v2 a[href]')].filter(a=>a.offsetParent&&/get my|log in|continue|checkout|yes|no thanks/i.test(a.textContent+a.dataset.v2Cta)).slice(0,6).map(a=>[a.textContent.trim().slice(0,40),a.getAttribute('href')]))`);
  res.checks.noThanksButtons = await J(`[...document.querySelectorAll('button.club-no')].map(b=>b.textContent.trim()).join(' | ')`);
  res.consoleErrors = res.consoleErrors.filter((e, i, a) => a.indexOf(e) === i);
  res.media = res.media.slice(0, 12);
  await b.close();
  fs.writeFileSync(`${OUT}/${key}-${W}.json`, JSON.stringify(res, null, 2));
  out.push(res);
  console.log(JSON.stringify({ page: key, width: W, autoplay: res.checks.autoplayMuted, src: res.checks.srcIsExpected, captions: res.checks.captionsShowing, layout: res.checks.layout, overflow: res.checks.docOverflowX, mini: res.checks.mini, sound: res.checks.soundOverlayClick, consoleErrors: res.consoleErrors, failedReqs: res.failedReqs, media: res.media, screens: res.screens }, null, 1));
}
process.exit(0);
