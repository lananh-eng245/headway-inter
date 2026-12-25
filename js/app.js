// Screens and progress. Routes: #home, #u3-sb, #u3-wb, #u3-ws
const App = (() => {
  const { h, esc, SPK } = UI, pic = (n, c = '') => `<img class="${c}" src="img/ic/${n}.svg" alt="">`;
  const root = document.getElementById('app'), LS = 'hwi.progress2';
  let data, prog = {};
  try { prog = JSON.parse(Vault.store.get(LS)) || {}; } catch {}
  const saved = k => prog[k];
  function save(k, o) {
    const was = isDone(k);
    prog[k] = { ...prog[k], ...o };
    if (o.s != null) prog[k].b = Math.max(prog[k].b || 0, o.s / o.n);
    Vault.store.set(LS, JSON.stringify(prog));
    if (!was && isDone(k)) paint();
  }
  const isDone = k => prog[k]?.b >= .6 || !!prog[k]?.done;   // 60% or better counts as finished
  // Progress keys come from the exercise itself, so moving an exercise does not lose its answers
  const hash = s => { let x = 5381; for (const c of s) x = (x * 33 ^ c.charCodeAt(0)) >>> 0; return x.toString(36); };
  const keyOf = (u, bk, b) => b.key ??= `${u.n}${bk}-${hash(JSON.stringify(b))}`;
  const partKeys = (u, bk, p) => p.b.filter(Ex.counts).map(b => keyOf(u, bk, b));
  const keysOf = (u, bk) => u[bk].flatMap(p => partKeys(u, bk, p));
  const BOOK = { sb: 'Student’s Book', wb: 'Workbook', ws: 'Worksheet' }, BOOKS = Object.keys(BOOK), BICON = { sb: 'open-book', wb: 'pencil', ws: 'memo' };
  const ready = d => { d?.units.forEach(u => BOOKS.forEach(bk => u[bk].forEach(p => { if (p.st) p.b = [...p.st.flatMap(s => s.b), ...p.more]; }))); return d; };
  const pct = ks => ks.length ? Math.round(ks.filter(isDone).length / ks.length * 100) : 0;
  const unitPct = u => pct(BOOKS.flatMap(bk => keysOf(u, bk)));
  let repaint = () => {};
  const paint = () => repaint();

  function gate(err) {
    root.innerHTML = `<main class="gate"><div class="gart">${Scene.draw({ bg: 'city', alt: 'Two people talk in the city', it: [['woman-technologist', 240, 200, 180], ['man-student', 430, 205, 175], ['books', 620, 290, 90], ['bicycle', 90, 290, 100]], say: [[232, 125, 'Your story?'], [378, 45, 'It’s long!', '#ffd23f', -1]] })}</div>
      <form><h1>Headway Intermediate</h1><p>Enter the password to open your lessons.</p><label for="pw">Password</label><input id="pw" type="password" autocomplete="current-password" required><label class="rm"><input id="rm" type="checkbox" checked> Remember me on this device</label><button class="btn">Start learning</button><p class="err" role="alert">${err || ''}</p></form></main>`;
    root.querySelector('form').onsubmit = async e => {
      e.preventDefault(); const b = root.querySelector('.btn'), er = root.querySelector('.err'); b.disabled = true; b.textContent = 'Opening…'; er.textContent = '';
      try { data = ready(await Vault.unlock(root.querySelector('#pw').value.trim(), root.querySelector('#rm').checked)); if (data) return route(); er.textContent = 'That password isn’t right. Please try again.'; }
      catch { er.textContent = 'The lessons didn’t load. Check your connection and try again.'; }
      b.disabled = false; b.textContent = 'Start learning';
    };
  }

  const top = () => `<header class="top"><a href="#home" class="brand">${pic('headphone')}Headway Intermediate</a><button class="btn ghost lock">Lock</button></header>`;
  const foot = `<footer class="foot"><p>A personal study site. The exercises are newly written and follow the order of Headway Intermediate 5th edition. Audio, video and book pictures are copyright of Oxford University Press. Icons: Fluent Emoji by Microsoft, MIT licence.</p></footer>`;

  // Unit list drawn like the Student's Book contents: number column, title bar with page, photo
  const PAGE = [9, 19, 29, 39, 49, 59, 69, 79, 89, 99, 109, 119];
  const ARROW = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#fff"/><path d="M5.5 12h11M12 6.5l5.5 5.5-5.5 5.5" fill="none" stroke="var(--g)" stroke-width="3"/></svg>';
  function home() {
    const next = data.units.find(u => unitPct(u) < 100) || data.units[0], started = Object.keys(prog).length > 0;
    root.innerHTML = `${top()}<main><section class="hero" style="--c:#0072b8"><div class="htext"><h1>Tell your story in English</h1><p>12 units. In each unit, start with the Student’s Book, then practise with the Workbook and the Worksheet. Listen, read the script, do the exercises and speak, all on this page.</p><a class="btn big" href="#u${next.n}-sb">${started ? 'Continue' : 'Start'} Unit ${next.n}</a></div><div class="hart">${Scene.draw({ bg: 'city', alt: 'Two people talk in the street', it: [['bus', 600, 250, 150], ['woman-student', 210, 200, 170], ['man-office-worker', 400, 205, 165], ['bicycle', 60, 280, 110]], say: [[110, 110, 'You’re kidding!'], [400, 60, 'It’s a true story.', '#ffd23f', -1]] })}</div></section>
      <section class="wrap"><h2>Contents</h2><div class="units">${data.units.map(u => { const p = unitPct(u); return `<article class="ucard ${u.n % 2 ? 'gr' : 'li'}"><p class="unum">${u.n}</p><h3><a href="#u${u.n}-sb">${esc(u.en)}<span class="upg">${ARROW}p${PAGE[u.n - 1]}</span></a></h3><a class="uart" href="#u${u.n}-sb" tabindex="-1" aria-hidden="true"><img data-pic="t${u.n}" alt=""></a><div class="ubody"><p lang="vi">${esc(u.vi)}</p><div class="bar"><i style="width:${p}%"></i></div><p class="pc">${p ? `${p}% done` : 'Not started'}</p><p class="steps">${BOOKS.map(b => `<a href="#u${u.n}-${b}">${BOOK[b]}</a>`).join('')}</p></div></article>`; }).join('')}</div></section></main>${foot}`;
    showPics();
    repaint = () => {};
  }

  // Pictures are decrypted a little before they scroll into view
  let watch;
  function showPics() {
    watch?.disconnect();
    watch = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; watch.unobserve(e.target); Vault.media(e.target.dataset.pic).then(s => { e.target.src = s; }, () => {}); }), { rootMargin: '900px' });
    root.querySelectorAll('img[data-pic]').forEach(i => watch.observe(i));
  }

  // Workbook: the four steps the book recommends, in its order
  const line = d => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">${d}</svg>`;
  const ICON = {
    acts: line('<path d="M6 2.5v16.2l4.1-3.7 2.6 6 3-1.3-2.6-5.9 5.6-.4z"/>'),
    audio: line('<path d="M3 9v6h4l5 4.5v-15L7 9z"/><path d="M15 8.5a5 5 0 0 1 0 7M17.7 5.8a8.8 8.8 0 0 1 0 12.4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>'),
    video: line('<path d="M6.5 3.5v17l14-8.5z"/>'),
    words: line('<circle cx="4.5" cy="6" r="2"/><circle cx="4.5" cy="12" r="2"/><circle cx="4.5" cy="18" r="2"/><path d="M9.5 6H21M9.5 12H21M9.5 18H21" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>'),
  };
  const tracks = (u, k) => BOOKS.filter(bk => k !== 'audio' || bk === 'wb').flatMap(bk => u[bk].flatMap(p => p.b.filter(b => b.k === k).map(b => [bk, b])));
  const have = (u, k, t) => { const l = tracks(u, k), n = l.filter(x => Vault.has(x[1].id)).length; return n ? `${n} ${t}` : l.length ? 'Not added yet' : 'None'; };
  const path = u => [['acts', 'Activities', 'Workbook exercises'], ['audio', 'Audio', have(u, 'audio', 'tracks')], ['video', 'Video', have(u, 'video', 'video')], ['words', 'Wordlist', `${u.words.reduce((n, g) => n + g[1].length, 0)} new words`]];
  const KEEP = '<p class="keep">Your progress is saved only in this browser on this device.</p>';
  const steps = u => `<section class="wrap path" aria-label="Steps"><h2>Your path through the Workbook</h2><ol>${path(u).map(([k, t, d]) => `<li><button data-go="${k}" ${k === 'audio' || k === 'video' ? 'aria-expanded="false"' : ''}><span class="pi">${ICON[k]}</span><b>${t}</b><small>${d}</small></button></li>`).join('')}</ol><div class="tracks" hidden></div>${KEEP}</section>`;
  // Student's Book: the unit's row in the contents of the book, read from left to right
  const contents = u => `<section class="wrap map" aria-label="Contents"><h2>In this unit</h2><ol>${u.map.filter(c => c[1].length).map(([c, l]) => `<li><h3>${esc(c)}</h3>${l.map(([t, p, i]) => `<button data-i="${i}"><span>${esc(t)}</span><small>p${p}</small></button>`).join('')}</li>`).join('')}</ol>${KEEP}</section>`;
  const goTo = id => document.getElementById(id)?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
  let target;   // where to scroll once the other book has been drawn
  const visit = (u, bk, id, now) => { if (bk === now) return goTo(id); target = id; location.hash = `#u${u.n}-${bk}`; };
  const voices = u => Object.fromEntries([...Object.entries(u.voice || {}).map(([t, at]) => [t, ['n' + u.n, at]]), ...Object.entries(u.lines || {}).map(([t, at]) => [t, ['m' + u.n, at]])]);
  const wordlist = u => `<section class="wrap words" id="words"><header><h2>New words</h2><p>New words in Unit ${u.n}, part by part. Tap a word with a speaker to hear a real voice from the course audio. Then copy the words into your notebook.</p></header>${u.words.map(([i, l]) => `<div class="wg"><h3>${esc(u.sb[i].t)}<small>page ${esc(u.sb[i].p)}</small></h3><ul>${l.map(([en, vi]) => `<li>${u.voice?.[en] ? `<button><b lang="en">${esc(en)}</b><span lang="vi">${esc(vi)}</span>${SPK}</button>` : `<div><b lang="en">${esc(en)}</b><span lang="vi">${esc(vi)}</span></div>`}</li>`).join('')}</ul></div>`).join('')}</section>`;

  function book(u, bk) {
    const parts = u[bk], at = BOOKS.indexOf(bk);
    const prev = at ? [`#u${u.n}-${BOOKS[at - 1]}`, BOOK[BOOKS[at - 1]]] : u.n > 1 ? [`#u${u.n - 1}-ws`, `Unit ${u.n - 1} Worksheet`] : null;
    const nxt = BOOKS[at + 1] ? [`#u${u.n}-${BOOKS[at + 1]}`, `Go to ${BOOK[BOOKS[at + 1]]}`] : data.units[u.n] ? [`#u${u.n + 1}-sb`, `Go to Unit ${u.n + 1}`] : ['#home', 'Back to contents'];
    root.innerHTML = `${top()}<main class="${u.n % 2 ? 'gr' : 'li'}"><section class="uhero"><div class="wrap"><div><p class="uno">Unit ${u.n}</p><h1>${esc(u.en)}</h1><p class="uvi" lang="vi">${esc(u.vi)}</p><ul class="goals">${u.goals.map(g => `<li>${esc(g)}</li>`).join('')}</ul></div><div class="hart">${Ex.pic(u.hero, 'uphoto')}</div></div></section>
      <nav class="tabs" aria-label="Books"><div class="wrap">${BOOKS.map(b => `<a href="#u${u.n}-${b}" ${b === bk ? 'aria-current="page"' : ''}>${pic(BICON[b])}${BOOK[b]}<small></small></a>`).join('')}</div></nav>
      ${bk === 'sb' ? contents(u) : bk === 'wb' ? steps(u) : ''}
      <div class="wrap jump">${parts.map((p, i) => `<button data-i="${i}">${pic(p.i[0])}${esc(p.t)}</button>`).join('')}</div>
      <div class="wrap parts"></div>${bk === 'sb' ? wordlist(u) : ''}<nav class="wrap pn">${prev ? `<a class="btn ghost" href="${prev[0]}">${prev[1]}</a>` : '<span></span>'}<a class="btn big" href="${nxt[0]}">${nxt[1]}</a></nav></main>${foot}`;
    const box = root.querySelector('.parts'); Media.use(voices(u));
    parts.forEach((p, i) => {
      const el = h(`<article class="part p${i % 4}" id="part${i}"><header><div><p class="tag">${esc(p.s)} · ${BOOK[bk]}${p.p ? ` page ${esc(p.p)}` : ''}</p><h2>${esc(p.t)}</h2>${p.d ? `<p>${Ex.md(p.d)}</p>` : ''}</div><div class="stick">${p.i.map(n => pic(n)).join('')}</div></header><div class="pbody"></div></article>`);
      const add = (to, b) => { const x = Ex.build(b, keyOf(u, bk, b)); if (b.id) x.id = 'm-' + b.id; to.append(x); };
      if (p.st) {
        p.st.forEach(s => { const x = h(`<section class="step"><h3>${s.n ? `<i>${esc(s.n)}</i>` : ''}<span>${Ex.md(s.t)}</span></h3></section>`); s.b.forEach(b => add(x, b)); el.lastElementChild.append(x); });
        if (p.more.length) { const x = h(`<section class="extra"><h3>${pic('flexed-biceps')}<span>More practice</span></h3></section>`); p.more.forEach(b => add(x, b)); el.lastElementChild.append(x); }
      } else p.b.forEach(b => add(el.lastElementChild, b));
      box.append(el);
    });
    root.querySelectorAll('.jump button').forEach(b => b.onclick = () => goTo('part' + b.dataset.i));
    root.querySelectorAll('.words button').forEach(b => b.onclick = () => {
      const at = u.voice[b.querySelector('b').textContent];
      b.classList.add('on'); Media.clip('n' + u.n, at, () => b.classList.remove('on'));
    });
    root.querySelectorAll('.map button').forEach(b => b.onclick = () => goTo('part' + b.dataset.i));
    const list = root.querySelector('.tracks');
    root.querySelectorAll('.path button').forEach(b => b.onclick = () => {
      const k = b.dataset.go, open = list.dataset.k === k && !list.hidden;
      root.querySelectorAll('.path [aria-expanded]').forEach(x => x.setAttribute('aria-expanded', x === b && !open));
      list.hidden = true;
      if (k === 'acts') return goTo('part0');
      if (k === 'words') return visit(u, 'sb', 'words', bk);
      if (open) return;
      list.dataset.k = k; list.hidden = false;
      list.innerHTML = tracks(u, k).map(([b2, x]) => `<button data-b="${b2}" data-id="m-${x.id}">${esc(x.c)}<small>${BOOK[b2]}</small></button>`).join('');
      list.querySelectorAll('button').forEach(x => x.onclick = () => visit(u, x.dataset.b, x.dataset.id, bk));
    });
    showPics();
    repaint = () => {
      root.querySelectorAll('.tabs a').forEach((a, i) => { a.lastElementChild.textContent = pct(keysOf(u, BOOKS[i])) + '%'; });
      parts.forEach((p, i) => { const ks = partKeys(u, bk, p), d = ks.length && ks.every(isDone); root.querySelector(`.jump [data-i="${i}"]`).classList.toggle('done', !!d); });
    };
    repaint();
  }

  function route() {
    if (!data) return;
    Media.stop();
    const m = /^#u(\d+)-(sb|wb|ws)$/.exec(location.hash), u = m && data.units[m[1] - 1];
    u ? book(u, m[2]) : home();
    document.title = u ? `Unit ${u.n} ${u.en}, ${BOOK[m[2]]}` : 'Headway Intermediate';
    root.querySelector('.lock').onclick = Vault.lock;
    scrollTo(0, 0);
    if (target) { document.getElementById(target)?.scrollIntoView(); target = null; }
  }
  addEventListener('hashchange', route);
  Vault.resume().then(d => { data = ready(d); d ? route() : gate(); });
  return { saved, save };
})();
