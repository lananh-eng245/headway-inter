// Audio and video players. A track is fetched and decrypted when it scrolls into view.
const Media = (() => {
  const { h, esc } = window.UI = {
    SPK: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor"/><path d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    esc: s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])),
    h(html) { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; },
  };
  let live = null;
  const stopOthers = m => { bump(); if (m) halt(true); if (live && live !== m) live.pause(); live = m; };
  const seen = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { seen.unobserve(e.target); e.target._load?.(); } }), { rootMargin: '300px' });
  const mmss = t => isFinite(t) ? `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}` : '0:00';
  const RATES = [1, .85, .7, 1.2];

  // Reading texts change colour with their recording. Tapping a phrase plays from there.
  const texts = new Map();
  function follow(id, el) {
    const ph = [...el.querySelectorAll('.kara')].map(s => ({ s, t: +s.dataset.t })).sort((a, b) => a.t - b.t);
    ph.forEach((p, i) => { p.end = ph[i + 1]?.t ?? Infinity; p.s.onclick = () => { if (getSelection().toString()) return; const q = `.player[data-track="${id}"]`; (el.closest('.step')?.querySelector(q) || document.querySelector(q))?._go(p.t); }; });
    texts.set(id, { el, ph });
  }
  function paint(id, a) {
    const x = texts.get(id); if (!x?.el.isConnected) return;
    const t = a.currentTime, on = t > 0 && !a.ended;
    x.el.classList.toggle('sing', on);
    x.ph.forEach(p => { const end = Math.min(p.end, a.duration || p.t + 4), k = on ? Math.max(0, Math.min(1, (t - p.t) / Math.max(.3, end - p.t - .25))) : 0; p.s.style.setProperty('--k', k * 100 + '%'); p.s.classList.toggle('now', on && t >= p.t && t < end); });
  }

  function audio(id, cap) {
    // x05-06 = 4th edition Workbook, Unit 5 exercise 6, used until the 5th edition recording is available
    const old = /^x(\d+)-(\d+)/.exec(id), book = id[0] === 's' ? 'Student’s Book' : 'Workbook';
    const no = old ? `4th edition, Unit ${+old[1]} exercise ${+old[2]}` : id.slice(1).replace('-0', '.').replace('-', '.');
    if (!Vault.has(id)) return waiting(`${book} audio ${no}`, cap, id);
    const el = h(`<div class="player"><button class="pp" aria-label="Play ${book} ${no}"><img src="img/ic/play-button.svg" alt=""></button>
      <div class="pinfo"><b>${esc(cap || 'Listen')}</b><small>${book === 'Workbook' ? 'Workbook audio' : 'Audio'} ${no}</small><input type="range" min="0" max="1000" value="0" aria-label="Position"><span class="time">0:00</span></div>
      <button class="mini back">−3s</button><button class="mini rate">1×</button><button class="mini loop" aria-pressed="false">Loop</button></div>`);
    const a = new Audio(), pp = el.querySelector('.pp'), im = pp.firstElementChild, r = el.querySelector('input'), tm = el.querySelector('.time');
    a.preload = 'auto';
    const load = () => Vault.media(id).then(u => { if (!a.src) a.src = u; }, () => { tm.textContent = 'Didn’t load. Tap to try again'; throw 0; });
    el._load = () => load().catch(() => {});
    seen.observe(el);
    pp.onclick = async () => {
      if (!a.paused) return a.pause();
      stopOthers(a);
      if (!a.src) { el.classList.add('busy'); try { await load(); } catch { return; } finally { el.classList.remove('busy'); } }
      a.play().catch(() => { tm.textContent = 'Tap again to listen'; });
    };
    const run = () => { paint(id, a); if (!a.paused) requestAnimationFrame(run); };
    a.addEventListener('play', run); a.addEventListener('seeked', () => paint(id, a)); a.addEventListener('ended', () => paint(id, a));
    el.dataset.track = id;
    el._go = s => { const go = () => { a.currentTime = s; if (a.paused) pp.onclick(); }; if (a.readyState) return go(); load().then(() => a.readyState ? go() : a.addEventListener('loadedmetadata', go, { once: true }), () => {}); };
    a.onplay = a.onpause = () => { im.src = `img/ic/${a.paused ? 'play' : 'pause'}-button.svg`; el.classList.toggle('on', !a.paused); };
    a.ontimeupdate = () => { if (a.duration) r.value = a.currentTime / a.duration * 1000; tm.textContent = `${mmss(a.currentTime)} / ${mmss(a.duration)}`; };
    a.onloadedmetadata = a.ontimeupdate;
    r.oninput = () => { if (a.duration) a.currentTime = r.value / 1000 * a.duration; };
    el.querySelector('.back').onclick = () => { a.currentTime = Math.max(0, a.currentTime - 3); };
    let ri = 0;
    el.querySelector('.rate').onclick = e => { ri = (ri + 1) % RATES.length; a.playbackRate = RATES[ri]; e.target.textContent = RATES[ri] + '×'; };
    el.querySelector('.loop').onclick = e => { a.loop = !a.loop; e.target.setAttribute('aria-pressed', a.loop); };
    const sc = script(id, a, () => a.paused && pp.click());
    if (!sc) return el;
    const box = h('<div class="track"></div>'); box.append(el, sc); return box;
  }

  // The recording has not been supplied; its script can still be read
  function waiting(name, cap, id) {
    const box = h(`<div class="track"><div class="player wait"><span class="pw"><img src="img/ic/hourglass-done.svg" alt=""></span><div class="pinfo"><b>${esc(cap || 'Listen')}</b><small>${name}. ${id[0] === 'w' ? 'There is no 5th edition recording yet. Read the script here, then try More listening practice at the end of this page.' : 'This recording hasn’t been added yet.'}</small></div></div></div>`), sc = script(id);
    if (sc) box.append(sc);
    return box;
  }

  // Script lines are [speaker, text, start]. With a recording, a line plays from its start and is marked while heard.
  function script(id, a, play) {
    const ls = Vault.script(id); if (!ls) return null;
    const el = h(`<div class="script"><button type="button" class="btn ghost sbtn" aria-expanded="false"><img src="img/ic/open-book.svg" alt=""><span>View script</span></button><div class="slines" hidden></div></div>`), [b, box] = el.children;
    b.onclick = () => {
      if (!box.childElementCount) ls.forEach(([w, t, at]) => {
        const timed = a && at != null, x = h(`<${timed ? 'button type="button"' : 'p'} class="sl">${w ? `<b>${esc(w)}</b>` : ''}<span>${esc(t)}</span></${timed ? 'button' : 'p'}>`);
        if (timed) x.onclick = () => { a.currentTime = at; play(); };
        box.append(x);
      });
      box.hidden = !box.hidden; b.setAttribute('aria-expanded', !box.hidden); b.lastElementChild.textContent = box.hidden ? 'View script' : 'Hide script';
    };
    a?.addEventListener('timeupdate', () => {
      if (box.hidden) return;
      let k = -1; ls.forEach((l, i) => { if (l[2] != null && l[2] <= a.currentTime + .1) k = i; });
      [...box.children].forEach((x, i) => x.classList.toggle('now', i === k));
    });
    return el;
  }

  function video(id, cap, old) {
    if (!Vault.has(id)) return waiting('Student’s Book video', cap, id);
    const v = h('<video controls playsinline></video>'), box = h('<div class="track"></div>');
    const el = h(`<figure class="video"><button class="vgo"><img src="img/ic/clapper-board.svg" alt=""><b>${esc(cap)}</b><span>Tap to open the video</span></button></figure>`), b = el.firstElementChild;
    v.onplay = () => stopOthers(v);
    const open = async () => {
      if (v.src) return v.play().catch(() => {});
      b.querySelector('span').textContent = 'Opening the video…'; b.disabled = true;
      try { v.src = await Vault.media(id); b.replaceWith(v); await v.play().catch(() => {}); }
      catch { b.disabled = false; b.querySelector('span').textContent = 'Didn’t open. Tap to try again'; }
    };
    b.onclick = open;
    box.append(el);
    if (old) box.append(h('<p class="vold">Video from the 4th edition, used until the 5th edition video arrives.</p>'));
    const sc = script(id, v, open); if (sc) box.append(sc);
    return box;
  }

  // A word read by a speaker: all words of a unit are in one track, at = [start, length] in seconds.
  const tracks = new Map(); let word, timer, book;
  // Ends the running clip. done(true) means it was cut short, so a "play all" does not go on.
  const halt = cut => { clearTimeout(timer); const a = word; word = null; if (!a) return; a.pause(); const d = a.done; a.done = null; d?.(cut); };
  async function clip(id, at, done) {
    if (live) live.pause();
    halt(true);
    if (!tracks.has(id)) { const a = new Audio(); a.preload = 'auto'; tracks.set(id, a); a.ready = Vault.media(id).then(u => new Promise((ok, no) => { a.onloadedmetadata = ok; a.onerror = no; a.src = u; })); a.ready.catch(() => tracks.delete(id)); }
    const a = word = tracks.get(id), mine = a.done = cut => done?.(cut);
    try {
      await a.ready; if (a.done !== mine) return;
      a.currentTime = at[0]; await a.play(); if (a.done === mine) timer = setTimeout(halt, at[1] * 1000 + 60);
    } catch { if (a.done === mine) halt(); }
  }
  // Voices of the open unit: { text: [track, [start, length]] }
  const use = m => { book = m; };
  // Only the course's own recordings are played. A line without one is silent, for the learner to read aloud.
  const has = t => !!book?.[t];
  let turn = 0, ended;
  const bump = () => { const e = ended; ended = null; turn++; e?.(); return turn; };
  const say = t => { bump(); if (has(t)) clip(...book[t]); else halt(true); };
  // Goes through a dialogue: recorded lines are played, the others are lit long enough to be read aloud. mark(-1) = over.
  function run(lines, mark) {
    if (live) live.pause();
    halt(true);
    const n = bump(); ended = () => mark(-1);
    const go = i => {
      if (n !== turn) return;
      if (i >= lines.length) return bump();
      mark(i);
      if (has(lines[i])) clip(...book[lines[i]], cut => { if (n === turn) cut === true ? bump() : go(i + 1); });
      else setTimeout(() => go(i + 1), 900 + 420 * lines[i].split(' ').length);
    };
    go(0);
  }

  function recorder() {
    const el = h('<div class="rec"><button class="btn ghost"><img src="img/ic/studio-microphone.svg" alt="">Record my voice</button><audio controls hidden></audio></div>');
    const b = el.firstElementChild, au = el.lastElementChild; let mr;
    const label = t => { b.lastChild.textContent = t; };
    b.onclick = async () => {
      if (mr?.state === 'recording') return mr.stop();
      try {
        const st = await navigator.mediaDevices.getUserMedia({ audio: true }), parts = [];
        stopOthers(null);
        mr = new MediaRecorder(st); mr.ondataavailable = e => parts.push(e.data);
        mr.onstop = () => { st.getTracks().forEach(t => t.stop()); au.src = URL.createObjectURL(new Blob(parts, { type: mr.mimeType })); au.hidden = false; b.classList.remove('live'); label('Record again'); };
        mr.start(); b.classList.add('live'); label('Recording. Tap to stop');
      } catch { label('No microphone here. Just say it aloud'); }
    };
    return el;
  }
  const stop = () => { bump(); live?.pause(); live = null; halt(true); };
  return { follow, audio, video, say, has, run, clip: (...a) => { bump(); clip(...a); }, use, recorder, stop };
})();
