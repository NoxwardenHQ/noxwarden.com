{
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // clock + countdown
  // the visitor's session, read from what the browser reports about itself; nothing is sent or stored
  const sess = (() => {
    const nav = navigator, ua = nav.userAgent;
    const tz = (Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC');
    const EU = /^(Europe\/(Vienna|Brussels|Sofia|Zagreb|Prague|Copenhagen|Tallinn|Helsinki|Mariehamn|Paris|Berlin|Busingen|Athens|Budapest|Dublin|Rome|Riga|Vilnius|Luxembourg|Malta|Amsterdam|Warsaw|Lisbon|Bucharest|Bratislava|Ljubljana|Madrid|Stockholm|Nicosia)|Asia\/(Nicosia|Famagusta)|Atlantic\/(Madeira|Azores|Canary)|Africa\/Ceuta|America\/(Guadeloupe|Martinique|Cayenne|St_Martin)|Indian\/(Reunion|Mayotte))$/.test(tz);
    const os = /iPhone|iPod/.test(ua) ? 'IOS' : /iPad/.test(ua) ? 'IPADOS' : /Android/.test(ua) ? 'ANDROID' : /Mac OS X/.test(ua) ? 'MACOS' : /Windows/.test(ua) ? 'WINDOWS' : /CrOS/.test(ua) ? 'CHROMEOS' : /Linux/.test(ua) ? 'LINUX' : 'UNKNOWN OS';
    const m = ua.match(/(Edg|OPR|YaBrowser|Firefox|FxiOS|CriOS|Chrome)\/(\d+)/) || ua.match(/Version\/(\d+).*(Safari)/);
    const names = { Edg: 'EDGE', OPR: 'OPERA', YaBrowser: 'YANDEX', Firefox: 'FIREFOX', FxiOS: 'FIREFOX', CriOS: 'CHROME', Chrome: 'CHROME' };
    const br = !m ? 'BROWSER' : m[2] === 'Safari' ? 'SAFARI ' + m[1] : names[m[1]] + ' ' + m[2];
    const lang = (nav.language || 'en').toUpperCase();
    const dpr = Math.round((devicePixelRatio || 1) * 10) / 10;
    const scr = `${screen.width}×${screen.height}${dpr > 1 ? ' @' + dpr + 'X' : ''}`;
    let via = '';
    try { const r = document.referrer && new URL(document.referrer).hostname.replace(/^www\./, ''); if (r && r !== location.hostname.replace(/^www\./, '')) via = 'VIA ' + r.toUpperCase(); } catch (e) {}
    const sec = location.protocol === 'https:' ? 'TLS ✓' : (isSecureContext ? 'SECURE CONTEXT ✓' : 'NO TLS');
    const cores = nav.hardwareConcurrency ? nav.hardwareConcurrency + ' CORES' : '';
    const mem = nav.deviceMemory ? (nav.deviceMemory >= 8 ? '8+ GB' : nav.deviceMemory + ' GB') : '';
    const time = () => new Date().toLocaleTimeString('en-GB', { hour12: false });
    const ago = d => Math.max(0, Math.ceil((d - new Date()) / 864e5));

    // graphics processor, as WebGL reports it
    let gpu = '';
    try {
      const gl = document.createElement('canvas').getContext('webgl');
      const ext = gl && gl.getExtension('WEBGL_debug_renderer_info');
      let r = gl ? String(gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER)) : '';
      const an = r.match(/^ANGLE \((.*)\)$/);
      if (an) r = an[1].split(', ')[1] || r;
      gpu = r.replace(/ANGLE Metal Renderer: /, '').replace(/\s*\(0x[0-9a-f]+\)/ig, '').replace(/\s*(Direct3D|OpenGL|Vulkan|vs_|ps_).*/i, '').replace(/,.*$/, '').trim().toUpperCase().slice(0, 30);
      if (gl && gl.getExtension('WEBGL_lose_context')) gl.getExtension('WEBGL_lose_context').loseContext();
    } catch (e) {}

    // the fingerprint a tracker could take without cookies: computed here, never sent
    const draw = () => {
      const c = document.createElement('canvas'); c.width = 260; c.height = 64;
      const x = c.getContext('2d'); if (!x) return '';
      x.textBaseline = 'top'; x.font = '17px Arial'; x.fillStyle = '#f60'; x.fillRect(110, 2, 70, 22);
      x.fillStyle = '#069'; x.fillText('Noxwarden ☾ 0.1 Ωβ', 3, 16); x.fillStyle = 'rgba(102,204,0,.7)'; x.fillText('Noxwarden ☾ 0.1 Ωβ', 5, 18);
      x.globalCompositeOperation = 'multiply'; x.fillStyle = 'rgb(255,0,255)'; x.beginPath(); x.arc(40, 30, 24, 0, Math.PI * 2); x.fill();
      return c.toDataURL();
    };
    const sha = async str => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(str)))).map(b => b.toString(16).padStart(2, '0')).join('').toUpperCase();
    const st = { fp: '', resist: false, hash: '', fresh: '' };
    const prep = [];
    if (window.crypto && crypto.subtle) {
      const c1 = draw(), c2 = draw();
      st.resist = !c1 || c1 !== c2 || c1.length < 400;
      prep.push(sha([c1, gpu, ua, nav.language, (nav.languages || []).join(','), tz, screen.width, screen.height, screen.colorDepth, dpr, nav.hardwareConcurrency, nav.deviceMemory, nav.platform, nav.maxTouchPoints].join('|'))
        .then(h => { st.fp = h.slice(0, 4) + '·' + h.slice(4, 8); }));
      // the page's own bytes, as served
      if (location.protocol.startsWith('http')) prep.push(fetch(location.pathname, { cache: 'force-cache' }).then(r => r.text()).then(sha).then(h => { st.hash = h.slice(0, 6) + '…' + h.slice(-6); }).catch(() => {}));
    }
    // how far behind the current stable release this browser is (versions compiled daily into data/browsers.json)
    if (m && location.protocol.startsWith('http')) prep.push(fetch('data/browsers.json', { cache: 'no-cache' }).then(r => r.json()).then(v => {
      const fam = { Edg: 'edge', Firefox: 'firefox', FxiOS: 'firefox', Chrome: 'chrome', CriOS: 'chrome' }[m[1]], mine = +m[2];
      if (!fam || !v[fam]) return;
      const behind = v[fam] - mine;
      st.fresh = fam === 'firefox' && mine === v.firefox_esr ? 'ESR ✓' : behind <= 0 ? 'UP TO DATE ✓' : behind === 1 ? '1 RELEASE BEHIND' : behind + ' RELEASES BEHIND · UPDATE';
    }).catch(() => {}));

    const bot = nav.webdriver || /HeadlessChrome|Headless|bot\b|crawler|spider|GPTBot|ChatGPT|OAI-SearchBot|Claude|anthropic|Perplexity|Bytespider|CCBot|Google-Extended|Applebot|PetalBot|facebookexternalhit|python-requests|curl|wget|Playwright|Puppeteer|Selenium/i.test(ua);
    const firstParty = () => {
      const counted = window.noxCount === 'counted';
      const third = performance.getEntriesByType('resource').filter(e => /^https?:/.test(e.name) && new URL(e.name).origin !== location.origin && !(counted && /goatcounter\.com$/.test(new URL(e.name).hostname))).length + (counted ? 1 : 0);
      const csp = !!document.querySelector('meta[http-equiv="Content-Security-Policy"]');
      return ['THIS PAGE', third + (third === 1 ? ' THIRD-PARTY REQUEST' : ' THIRD-PARTY REQUESTS'), (document.cookie ? document.cookie.split(';').length : 0) + ' COOKIES', csp ? 'CSP ENFORCED' : ''].filter(Boolean).join(' · ');
    };
    const lines = [
      { t: 'NOXWARDEN / WATCH' },
      { t: `YOUR SESSION · ${tz.toUpperCase()} · `, live: time, m: true },
      { t: () => [os, br, st.fresh, lang, scr].filter(Boolean).join(' · ') },
      { t: [gpu, cores, mem].filter(Boolean).join(' · ') },
      { t: () => st.resist ? 'FINGERPRINT RESISTANCE · ON ✓ · YOUR BROWSER BLURS IT' : st.fp ? `YOUR FINGERPRINT · ${st.fp} · TRACKABLE WITHOUT COOKIES` : '' },
      { t: [sec, nav.globalPrivacyControl ? 'GLOBAL PRIVACY CONTROL · HONOURED' : '', via].filter(Boolean).join(' · ') },
      { t: firstParty },
      { t: () => st.hash ? 'PAGE SHA-256 · ' + st.hash : '' },
      { t: 'AI ACT · ' + (EU ? 'APPLIES IN YOUR JURISDICTION' : 'APPLIES IF YOU SERVE THE EU MARKET'), m: true },
      { t: `AI ACT HIGH-RISK · ${ago(new Date(2027, 11, 2))} DAYS · CRA · ${ago(new Date(2027, 11, 11))} DAYS` },
      bot ? { t: 'AUTOMATED AGENT DETECTED · HELLO, MACHINE', m: true, cls: 'machine' } : null,
      { t: () => ({ counted: '1 ANONYMOUS PAGE COUNT · NO COOKIES · NO IP STORED', signal: 'PAGE NOT COUNTED · YOUR PRIVACY SIGNAL IS HONOURED', automated: 'PAGE NOT COUNTED · AUTOMATED BROWSER' })[window.noxCount] || 'PAGE NOT COUNTED' },
      { t: 'THIS PANEL NEVER LEAVES YOUR BROWSER' },
    ].filter(Boolean);
    return { lines, ready: Promise.race([Promise.all(prep), new Promise(r => setTimeout(r, 1400))]) };
  })();
  {
    const box = document.getElementById('sess');
    const els = sess.lines.map(l => { const e = document.createElement('span'); e.className = [l.m ? 'm' : '', l.cls || ''].join(' ').trim(); box.appendChild(e); return e; });
    const text = l => typeof l.t === 'function' ? l.t() : l.t;
    const fill = (e, l, t) => { e.textContent = t; if (l.live) { const b = document.createElement('b'); b.textContent = l.live(); e.appendChild(b); } if (!t) e.remove(); };
    setInterval(() => sess.lines.forEach((l, i) => { if (l.live && els[i].lastChild && els[i].lastChild.tagName === 'B') els[i].lastChild.textContent = l.live(); }), 1000);
    const start = Date.now();
    sess.ready.then(() => {
      const all = sess.lines.map(text);
      if (reduce) return sess.lines.forEach((l, i) => fill(els[i], l, all[i]));
      let li = 0, ci = 0;
      const type = () => {
        const l = sess.lines[li], e = els[li], t = all[li];
        if (!l) return;
        if (!t) { e.remove(); li++; return type(); }
        e.classList.add('cur');
        if (ci < t.length) { e.textContent = t.slice(0, ++ci); setTimeout(type, 7 + Math.random() * 12); }
        else { fill(e, l, t); e.classList.remove('cur'); li++; ci = 0; setTimeout(type, 110); }
      };
      setTimeout(type, Math.max(0, 1500 - (Date.now() - start)));
    });
  }
  const T = new Date(2027, 11, 2), N = new Date(); N.setHours(0, 0, 0, 0);
  document.getElementById('days').textContent = Math.max(0, Math.round((T - N) / 864e5));

  // timeline of the Act and its neighbours
  const ev = [
    ['2024-08-01', 'Entry into force', 'Regulation (EU) 2024/1689 published'],
    ['2025-02-02', 'Prohibitions', 'Article 5 practices banned; AI literacy'],
    ['2025-08-02', 'General-purpose AI', 'Model obligations and penalties'],
    ['2026-08-02', 'Transparency', 'Article 50 duties apply'],
    ['2027-12-02', 'High-risk · Annex III', 'Articles 8–27 in full'],
    ['2028-08-02', 'High-risk · Annex I', 'AI in regulated products'],
  ];
  const t0 = +new Date('2024-06-01'), t1 = +new Date('2029-06-01');
  const pos = d => ((+new Date(d) - t0) / (t1 - t0)) * 100;
  const today = new Date();
  document.getElementById('marks').innerHTML = ev.map((e, i) => {
    const fut = new Date(e[0]) > today;
    const d = new Date(e[0]).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
    return `<div class="mark ${fut ? 'future' : ''} ${i % 2 ? 'alt' : ''}" style="left:${pos(e[0])}%"><b>${e[1]}</b><span>${d}<br>${e[2]}</span></div>`;
  }).join('');
  document.getElementById('actlist').innerHTML = ev.map(e => `<li><span>${new Date(e[0]).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}</span><span><b>${e[1]}</b> — ${e[2]}</span></li>`).join('');
  const nowP = Math.min(100, pos(today));
  document.getElementById('now').style.left = nowP + '%';
  const fill = document.getElementById('fill'); fill.style.width = nowP + '%';

  // threat feed: public sources compiled daily into data/watch.json and served from this site;
  // the simulated feed below is only a fallback (e.g. when the page is opened from disk)
  const kinds = [
    ['BLOCKED', 'Indirect prompt injection in retrieved PDF — procurement-agent', 0],
    ['DENIED', 'Tool call above delegated limit: wire transfer — treasury-copilot', 1],
    ['VERIFIED', 'Weights hash and signature valid — llm-prod-eu-3', 0],
    ['CONTAINED', 'Multi-turn jailbreak (role-play chain, 14 turns) — support-bot', 1],
    ['REDACTED', 'Three IBANs removed from completion before egress', 0],
    ['FLAGGED', 'Label drift 0.4% in fine-tune batch — possible poisoning', 1],
    ['THROTTLED', 'Embedding query pattern consistent with model extraction', 1],
    ['DISCOVERED', 'Unregistered AI assistant in finance — added to inventory', 0],
    ['OPENED', 'Article 73 clock started — draft report generated', 1],
    ['PASSED', 'Release gate: 4,812 adversarial evals — claims-triage v2.4', 0],
  ];
  const feed = document.getElementById('feed');
  const row = (when, kind, warn, text, url, isNew) => {
    const li = document.createElement('li'); if (isNew) li.className = 'new';
    li.innerHTML = `<time></time><span class="k ${warn ? 'w' : ''}"></span><span></span>`;
    li.children[0].textContent = when; li.children[1].textContent = kind;
    if (url) { const a = document.createElement('a'); a.href = url; a.target = '_blank'; a.rel = 'noopener noreferrer'; a.textContent = text; li.children[2].appendChild(a); }
    else li.children[2].textContent = text;
    feed.prepend(li); while (feed.children.length > 14) feed.lastChild.remove();
  };
  const fmt = d => d.toLocaleTimeString('en-GB', { hour12: false });
  const simulated = () => {
    const add = (when, isNew) => { const k = kinds[Math.floor(Math.random() * kinds.length)]; row(fmt(when), k[0], k[2], k[1], '', isNew); };
    for (let i = 12; i > 0; i--) add(new Date(Date.now() - i * 7300), false);
    if (!reduce) { const loop = () => { add(new Date(), true); setTimeout(loop, 1600 + Math.random() * 2600); }; loop(); }
  };
  const real = d => {
    const items = d.items.slice(0, 26);
    const day = s => new Date(s + 'T12:00:00Z').toLocaleDateString('en-GB', { day: '2-digit', month: 'short', timeZone: 'UTC' }).toUpperCase();
    const put = (x, isNew) => row(day(x.d), x.k, x.w, x.t, x.u, isNew);
    document.querySelector('.feed').setAttribute('aria-label', 'Public threat feed');
    document.getElementById('fsrc').textContent = 'LIVE · PUBLIC SOURCES';
    const ff = document.getElementById('ff'), up = new Date(d.updated);
    ff.innerHTML = '<a href="https://www.cisa.gov/known-exploited-vulnerabilities-catalog" target="_blank" rel="noopener noreferrer">CISA KEV</a> · <a href="https://euvd.enisa.europa.eu/" target="_blank" rel="noopener noreferrer">ENISA EUVD</a> · <a href="https://incidentdatabase.ai/" target="_blank" rel="noopener noreferrer">AI INCIDENT DATABASE</a> — UPDATED <span></span>';
    ff.lastElementChild.textContent = up.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' }).toUpperCase() + ' ' + up.toISOString().slice(11, 16) + ' UTC';
    ff.hidden = false;
    // the newest dozen arrive one by one, older ones are already on the board; ends on the latest
    const split = reduce ? 0 : Math.min(12, items.length);
    items.slice(split).reverse().forEach(x => put(x, false));
    let i = split;
    const next = () => { if (--i < 0) return; put(items[i], true); setTimeout(next, 1400 + Math.random() * 1600); };
    if (split) { const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); next(); } }); io.observe(feed); }
  };
  fetch('data/watch.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : Promise.reject()).then(d => { if (!d.items || !d.items.length) throw 0; real(d); }).catch(simulated);

  // small panel visuals
  const hx = document.querySelector('.hexes');
  if (hx) { let s = ''; for (let r = 0; r < 7; r++) for (let c = 0; c < 7; c++) { const x = 22 + c * 26 + (r % 2) * 13, y = 22 + r * 23; s += `<polygon class="st h" points="${[0,1,2,3,4,5].map(k => { const a = Math.PI / 3 * k + Math.PI / 6; return (x + 11 * Math.cos(a)).toFixed(1) + ',' + (y + 11 * Math.sin(a)).toFixed(1); }).join(' ')}"/>`; } hx.innerHTML = s; }
  const br = document.querySelector('.bars');
  if (br) { let s = ''; for (let i = 0; i < 18; i++) { const h = 30 + Math.abs(Math.sin(i * 1.7)) * 120; s += `<rect class="b" x="${10 + i * 10.5}" y="${190 - h}" width="6" height="${h}" fill="${i === 13 ? 'var(--lapis)' : 'rgba(237,239,245,.16)'}"/>`; } br.innerHTML = s; }
  const g = document.querySelector('.grid113');
  if (g) { let s = ''; for (let i = 0; i < 113; i++) { const c = i % 11, r = Math.floor(i / 11); s += `<rect class="cell" x="${8 + c * 17}" y="${8 + r * 17}" width="12" height="12" rx="2" fill="rgba(237,239,245,.1)"/>`; } g.innerHTML = s; }

  if (!reduce && window.gsap) {
    document.documentElement.classList.add('js');
    gsap.registerPlugin(ScrollTrigger, SplitText);
    const lenis = new Lenis({ lerp: .08 });
    window.__lenis = lenis;
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0);
    document.querySelectorAll('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
      const id = a.getAttribute('href'); if (id.length < 2) return; const el = document.querySelector(id); if (!el) return;
      e.preventDefault(); lenis.scrollTo(el, { duration: 1.8 });
    }));

    gsap.from('.hero h1 i', { yPercent: 110, duration: 1.6, ease: 'expo.out', stagger: .12, delay: .9 });
    gsap.from('.hero .side > *, .hud', { opacity: 0, y: 16, duration: 1.2, ease: 'power3.out', stagger: .1, delay: 1.4 });
    gsap.from('header.top .bar > *', { opacity: 0, y: -10, duration: 1, stagger: .08, delay: 1.2 });
    gsap.to('.hero .copy', { yPercent: -30, opacity: 0, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });

    ScrollTrigger.batch('.rv', { start: 'top 88%', onEnter: b => gsap.to(b, { opacity: 1, y: 0, duration: 1.2, ease: 'power3.out', stagger: .1, overwrite: true }) });

    const st = SplitText.create('#mani', { type: 'words', wordsClass: 'w' });
    gsap.to(st.words, { opacity: 1, stagger: .1, ease: 'none', scrollTrigger: { trigger: '#mani', start: 'top 75%', end: 'bottom 40%', scrub: true } });

    const mm = gsap.matchMedia();
    mm.add('(min-width: 861px)', () => {
      const track = document.getElementById('track');
      const dist = () => track.scrollWidth - innerWidth;
      gsap.to(track, { x: () => -dist(), ease: 'none', scrollTrigger: { trigger: '.domains', start: 'top top', end: () => '+=' + dist(), pin: true, scrub: 1, invalidateOnRefresh: true, anticipatePin: 1 } });
    });

    gsap.to('.sweep', { rotation: 360, svgOrigin: '100 100', duration: 6, ease: 'none', repeat: -1 });
    gsap.to('.blip', { opacity: .15, duration: .9, yoyo: true, repeat: -1, stagger: .5 });
    gsap.to('.h', { stroke: 'rgba(75,102,242,.9)', duration: .6, stagger: { each: .05, from: 'random', repeat: -1, yoyo: true, repeatDelay: 2 } });
    gsap.from('.b', { scaleY: 0, transformOrigin: '50% 100%', duration: 1.2, stagger: .04, ease: 'power3.out', scrollTrigger: { trigger: '.bars', start: 'top 90%', containerAnimation: null } });
    gsap.to('.cell', { fill: 'rgba(75,102,242,.85)', duration: .3, stagger: { each: .025 }, scrollTrigger: { trigger: '.grid113', start: 'top 85%' } });
    const ring = document.querySelector('.ring'), pct = document.querySelector('.pct'), o = { v: 0 };
    gsap.to(o, { v: 92, duration: 2.4, ease: 'power2.out', scrollTrigger: { trigger: '.ring', start: 'top 90%' }, onUpdate: () => { ring.style.strokeDashoffset = 502.6 * (1 - o.v / 100); pct.textContent = Math.round(o.v) + '%'; } });

    gsap.from('#fill', { scaleX: 0, duration: 2.2, ease: 'power3.inOut', scrollTrigger: { trigger: '#line', start: 'top 80%' } });
    gsap.from('.mark', { opacity: 0, y: 14, duration: 1, stagger: .12, ease: 'power3.out', scrollTrigger: { trigger: '#line', start: 'top 80%' } });
    gsap.from('.close .mk', { opacity: 0, scale: .95, duration: 2, scrollTrigger: { trigger: '.close', start: 'top 70%' } });
  }
}
