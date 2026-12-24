// Screens and progress. Routes: #home, #u3-sb, #u3-wb
const App = (() => {
  const { h, esc } = UI, pic = (n, c = '') => `<img class="${c}" src="img/ic/${n}.svg" alt="">`;
  const root = document.getElementById('app'), LS = 'hwi.progress';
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
  const ready = d => { d?.units.forEach(u => ['sb', 'wb'].forEach(bk => u[bk].forEach(p => { if (p.st) p.b = [...p.st.flatMap(s => s.b), ...p.more]; }))); return d; };
  const pct = ks => ks.length ? Math.round(ks.filter(isDone).length / ks.length * 100) : 0;
  const unitPct = u => pct([...keysOf(u, 'sb'), ...keysOf(u, 'wb')]);
  const BOOK = { sb: 'Student’s Book', wb: 'Workbook' };
  let repaint = () => {};
  const paint = () => repaint();

  function gate(err) {
    root.innerHTML = `<main class="gate"><div class="gart">${Scene.draw({ bg: 'city', alt: 'Hai người trò chuyện trong thành phố', it: [['woman-technologist', 240, 200, 180], ['man-student', 430, 205, 175], ['books', 620, 290, 90], ['bicycle', 90, 290, 100]], say: [['Your story?', 232, 125], ['It’s long!', 378, 45, '#ffd23f', -1]].map(([t, x, y, c, d]) => [x, y, t, c, d]) })}</div>
      <form><h1>Headway Intermediate</h1><p>Nhập mật khẩu để vào lớp học.</p><label for="pw">Mật khẩu</label><input id="pw" type="password" autocomplete="current-password" required><label class="rm"><input id="rm" type="checkbox" checked> Ghi nhớ trên máy này</label><button class="btn">Vào học</button><p class="err" role="alert">${err || ''}</p></form></main>`;
    root.querySelector('form').onsubmit = async e => {
      e.preventDefault(); const b = root.querySelector('.btn'), er = root.querySelector('.err'); b.disabled = true; b.textContent = 'Đang mở…'; er.textContent = '';
      try { data = ready(await Vault.unlock(root.querySelector('#pw').value.trim(), root.querySelector('#rm').checked)); if (data) return route(); er.textContent = 'Mật khẩu chưa đúng, bạn thử lại nhé.'; }
      catch { er.textContent = 'Chưa tải được bài học. Kiểm tra mạng rồi thử lại nhé.'; }
      b.disabled = false; b.textContent = 'Vào học';
    };
  }

  const top = () => `<header class="top"><a href="#home" class="brand">${pic('headphone')}Headway Intermediate</a><button class="btn ghost lock">Khóa lại</button></header>`;
  const foot = `<footer class="foot"><p>Trang tự học cá nhân. Bài tập được soạn lại theo trình tự Headway Intermediate 5th edition. Audio và video thuộc bản quyền Oxford University Press. Hình minh họa: Fluent Emoji của Microsoft, giấy phép MIT.</p></footer>`;

  // Unit list drawn like the Student's Book contents: number column, title bar with page, photo
  const PAGE = [9, 19, 29, 39, 49, 59, 69, 79, 89, 99, 109, 119];
  const TITLES = ['What’s your story?', 'Language matters', 'Just a job?', 'Tales of the unexpected', 'Rights and wrongs', 'Easier said than done', 'Best years of your life?', 'Future friendly?', 'Caring and sharing', 'Beyond belief!', 'Back in the real world', 'Living the dream'];
  // Units still being written are listed without links
  const soon = n => `<article class="ucard soon ${n % 2 ? 'gr' : 'li'}"><p class="unum">${n}</p><h3><span class="utitle">${esc(TITLES[n - 1])}<span class="upg">p${PAGE[n - 1]}</span></span></h3><div class="uart"><img data-pic="t${n}" alt=""></div><div class="ubody"><p>Đang soạn</p></div></article>`;
  const ARROW = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#fff"/><path d="M5.5 12h11M12 6.5l5.5 5.5-5.5 5.5" fill="none" stroke="var(--g)" stroke-width="3"/></svg>';
  function home() {
    const next = data.units.find(u => unitPct(u) < 100) || data.units[0], started = Object.keys(prog).length > 0;
    root.innerHTML = `${top()}<main><section class="hero" style="--c:#0072b8"><div class="htext"><h1>Kể câu chuyện của bạn bằng tiếng Anh</h1><p>12 unit, mỗi unit học Student’s Book trước rồi luyện Workbook. Nghe, xem script, làm bài và nói ngay trên trang.</p><a class="btn big" href="#u${next.n}-sb">${started ? 'Học tiếp' : 'Bắt đầu'} Unit ${next.n}</a></div><div class="hart">${Scene.draw({ bg: 'city', alt: 'Hai người nói chuyện trên phố', it: [['bus', 600, 250, 150], ['woman-student', 210, 200, 170], ['man-office-worker', 400, 205, 165], ['bicycle', 60, 280, 110]], say: [[110, 110, 'You’re kidding!'], [400, 60, 'It’s a true story.', '#ffd23f', -1]] })}</div></section>
      <section class="wrap"><h2>Lộ trình 12 unit</h2><div class="units">${data.units.map(u => { const p = unitPct(u); return `<article class="ucard ${u.n % 2 ? 'gr' : 'li'}"><p class="unum">${u.n}</p><h3><a href="#u${u.n}-sb">${esc(u.en)}<span class="upg">${ARROW}p${PAGE[u.n - 1]}</span></a></h3><a class="uart" href="#u${u.n}-sb" tabindex="-1" aria-hidden="true"><img data-pic="t${u.n}" alt=""></a><div class="ubody"><p>${esc(u.vi)}</p><div class="bar"><i style="width:${p}%"></i></div><p class="pc">${p ? `Đã xong ${p}%` : 'Chưa học'}</p><p class="steps"><a href="#u${u.n}-sb">Student’s Book</a><a href="#u${u.n}-wb">Workbook</a></p></div></article>`; }).join('')}${TITLES.map((_, i) => i + 1).filter(n => !data.units.some(u => u.n === n)).map(soon).join('')}</div></section></main>${foot}`;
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

  // The four steps the book recommends, in its order
  const line = d => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">${d}</svg>`;
  const ICON = {
    acts: line('<path d="M6 2.5v16.2l4.1-3.7 2.6 6 3-1.3-2.6-5.9 5.6-.4z"/>'),
    audio: line('<path d="M3 9v6h4l5 4.5v-15L7 9z"/><path d="M15 8.5a5 5 0 0 1 0 7M17.7 5.8a8.8 8.8 0 0 1 0 12.4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>'),
    video: line('<path d="M6.5 3.5v17l14-8.5z"/>'),
    words: line('<circle cx="4.5" cy="6" r="2"/><circle cx="4.5" cy="12" r="2"/><circle cx="4.5" cy="18" r="2"/><path d="M9.5 6H21M9.5 12H21M9.5 18H21" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>'),
  };
  const tracks = (u, k) => ['sb', 'wb'].flatMap(bk => u[bk].flatMap(p => p.b.filter(b => b.k === k).map(b => [bk, b])));
  const have = (u, k) => { const t = tracks(u, k), n = t.filter(x => Vault.has(x[1].id)).length; return n ? `${n} ${k === 'audio' ? 'bài nghe' : 'video'}` : t.length ? 'Đang chờ file' : 'Không có'; };
  const path = u => [['acts', 'Activities', 'Làm bài theo sách'], ['audio', 'Audio', have(u, 'audio')], ['video', 'Video', have(u, 'video')], ['words', 'Wordlist', `${u.words.reduce((n, g) => n + g[1].length, 0)} từ mới`]];
  const goTo = id => document.getElementById(id)?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
  let target;   // where to scroll once the other book has been drawn
  const visit = (u, bk, id, now) => { if (bk === now) return goTo(id); target = id; location.hash = `#u${u.n}-${bk}`; };
  const wordlist = u => `<section class="wrap words" id="words"><header><h2>New words</h2><p>Từ mới của Unit ${u.n}, xếp theo từng phần. ${u.words.some(g => g[1].some(w => Vault.clip(w[0]))) ? 'Bấm vào từ để nghe giọng cắt từ bài nghe, rồi' : 'Đọc to từng từ rồi'} chép vào vở của bạn.</p></header>${u.words.map(([i, l]) => `<div class="wg"><h3>${esc(u.sb[i].t)}<small>trang ${esc(u.sb[i].p)}</small></h3><ul>${l.map(([en, vi]) => `<li><${Vault.clip(en) ? 'button' : 'div'}><b lang="en">${esc(en)}</b><span>${esc(vi)}</span></${Vault.clip(en) ? 'button' : 'div'}></li>`).join('')}</ul></div>`).join('')}</section>`;

  function book(u, bk) {
    const parts = u[bk], prev = bk === 'wb' ? [`#u${u.n}-sb`, 'Student’s Book'] : u.n > 1 ? [`#u${u.n - 1}-wb`, `Unit ${u.n - 1} Workbook`] : null;
    const nxt = bk === 'sb' ? [`#u${u.n}-wb`, 'Sang Workbook'] : data.units[u.n] ? [`#u${u.n + 1}-sb`, `Sang Unit ${u.n + 1}`] : ['#home', 'Về trang chính'];
    root.innerHTML = `${top()}<main style="--c:${u.c};--t:${u.t};--d:${u.d}"><section class="uhero"><div class="wrap"><div><p class="uno">Unit ${u.n}</p><h1>${esc(u.en)}</h1><p class="uvi">${esc(u.vi)}</p><ul class="goals">${u.goals.map(g => `<li>${esc(g)}</li>`).join('')}</ul></div><div class="hart">${Ex.pic(u.hero, 'uphoto')}</div></div></section>
      <nav class="tabs" aria-label="Sách"><div class="wrap">${['sb', 'wb'].map(b => `<a href="#u${u.n}-${b}" ${b === bk ? 'aria-current="page"' : ''}>${pic(b === 'sb' ? 'open-book' : 'pencil')}${BOOK[b]}<small></small></a>`).join('')}</div></nav>
      <section class="wrap path" aria-label="Lộ trình"><h2>Lộ trình của unit</h2><ol>${path(u).map(([k, en, vi], i) => `<li><button data-go="${k}" ${k === 'audio' || k === 'video' ? 'aria-expanded="false"' : ''}><span class="pi">${ICON[k]}</span><b>${en}</b><small>${vi}</small></button></li>`).join('')}</ol><div class="tracks" hidden></div><p class="keep">Tiến độ chỉ được lưu trên máy và trình duyệt bạn đang dùng. Đổi máy sẽ bắt đầu lại từ 0%.</p></section>
      <div class="wrap jump">${parts.map((p, i) => `<button data-i="${i}">${pic(p.i[0])}${esc(p.t)}</button>`).join('')}</div>
      <div class="wrap parts"></div>${bk === 'sb' ? wordlist(u) : ''}<nav class="wrap pn">${prev ? `<a class="btn ghost" href="${prev[0]}">${prev[1]}</a>` : '<span></span>'}<a class="btn big" href="${nxt[0]}">${nxt[1]}</a></nav></main>${foot}`;
    const box = root.querySelector('.parts');
    parts.forEach((p, i) => {
      const el = h(`<article class="part p${i % 4}" id="part${i}"><header><div><p class="tag">${esc(p.s)} · ${BOOK[bk]} trang ${esc(p.p)}</p><h2>${esc(p.t)}</h2>${p.d ? `<p>${Ex.md(p.d)}</p>` : ''}</div><div class="stick">${p.i.map(n => pic(n)).join('')}</div></header><div class="pbody"></div></article>`);
      const add = (to, b) => { const x = Ex.build(b, keyOf(u, bk, b)); if (b.id) x.id = 'm-' + b.id; to.append(x); };
      if (p.st) {
        p.st.forEach(s => { const x = h(`<section class="step"><h3>${s.n ? `<i>${esc(s.n)}</i>` : ''}<span>${Ex.md(s.t)}</span></h3></section>`); s.b.forEach(b => add(x, b)); el.lastElementChild.append(x); });
        if (p.more.length) { const x = h(`<section class="extra"><h3>${pic('flexed-biceps')}<span>Luyện thêm</span></h3></section>`); p.more.forEach(b => add(x, b)); el.lastElementChild.append(x); }
      } else p.b.forEach(b => add(el.lastElementChild, b));
      box.append(el);
    });
    root.querySelectorAll('.jump button').forEach(b => b.onclick = () => goTo('part' + b.dataset.i));
    root.querySelectorAll('.words button').forEach(b => b.onclick = () => Media.clip(b.querySelector('b').textContent));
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
      root.querySelectorAll('.tabs a').forEach((a, i) => { a.lastElementChild.textContent = pct(keysOf(u, ['sb', 'wb'][i])) + '%'; });
      parts.forEach((p, i) => { const ks = partKeys(u, bk, p), d = ks.length && ks.every(isDone); root.querySelector(`.jump [data-i="${i}"]`).classList.toggle('done', !!d); });
    };
    repaint();
  }

  function route() {
    if (!data) return;
    Media.stop();
    const m = /^#u(\d+)-(sb|wb)$/.exec(location.hash), u = m && data.units[m[1] - 1];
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
