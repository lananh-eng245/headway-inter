// Audio and video players. A track is fetched and decrypted when it scrolls into view.
const Media = (() => {
  const { h, esc } = window.UI = {
    esc: s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])),
    h(html) { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; },
  };
  let live = null;
  const stopOthers = m => { if (live && live !== m) live.pause(); live = m; };
  const seen = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { seen.unobserve(e.target); e.target._load?.(); } }), { rootMargin: '300px' });
  const mmss = t => isFinite(t) ? `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}` : '0:00';
  const RATES = [1, .85, .7, 1.2];

  function audio(id, cap) {
    const book = id[0] === 's' ? 'Student’s Book' : 'Workbook', no = id.slice(1).replace('-0', '.').replace('-', '.');
    if (!Vault.has(id)) return waiting(book, `Audio ${no}`, cap, id);
    const el = h(`<div class="player"><button class="pp" aria-label="Phát ${book} ${no}"><img src="img/ic/play-button.svg" alt=""></button>
      <div class="pinfo"><b>${esc(cap || 'Nghe')}</b><small>Audio ${no}</small><input type="range" min="0" max="1000" value="0" aria-label="Vị trí"><span class="time">0:00</span></div>
      <button class="mini back">−3s</button><button class="mini rate">1×</button><button class="mini loop" aria-pressed="false">Lặp</button></div>`);
    const a = new Audio(), pp = el.querySelector('.pp'), im = pp.firstElementChild, r = el.querySelector('input'), tm = el.querySelector('.time');
    a.preload = 'auto';
    const load = () => Vault.media(id).then(u => { if (!a.src) a.src = u; }, () => { tm.textContent = 'Không tải được, bấm để thử lại'; throw 0; });
    el._load = () => load().catch(() => {});
    seen.observe(el);
    pp.onclick = async () => {
      if (!a.paused) return a.pause();
      stopOthers(a);
      if (!a.src) { el.classList.add('busy'); try { await load(); } catch { return; } finally { el.classList.remove('busy'); } }
      a.play().catch(() => { tm.textContent = 'Bấm lần nữa để nghe'; });
    };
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

  // The recording has not been supplied yet; its script can still be read
  function waiting(book, name, cap, id) {
    const box = h(`<div class="track"><div class="player wait"><span class="pw"><img src="img/ic/hourglass-done.svg" alt=""></span><div class="pinfo"><b>${esc(cap || 'Nghe')}</b><small>${name}, ${book}. File nghe sẽ được thêm sau.</small></div></div></div>`), sc = script(id);
    if (sc) box.append(sc);
    return box;
  }

  // Script lines are [speaker, text, start]. With a recording, a line plays from its start and is marked while heard.
  function script(id, a, play) {
    const ls = Vault.script(id); if (!ls) return null;
    const el = h(`<div class="script"><button type="button" class="btn ghost sbtn" aria-expanded="false"><img src="img/ic/open-book.svg" alt=""><span>Xem script</span></button><div class="slines" lang="en" hidden></div></div>`), [b, box] = el.children;
    b.onclick = () => {
      if (!box.childElementCount) ls.forEach(([w, t, at]) => {
        const timed = a && at != null, x = h(`<${timed ? 'button type="button"' : 'p'} class="sl">${w ? `<b>${esc(w)}</b>` : ''}<span>${esc(t)}</span></${timed ? 'button' : 'p'}>`);
        if (timed) x.onclick = () => { a.currentTime = at; play(); };
        box.append(x);
      });
      box.hidden = !box.hidden; b.setAttribute('aria-expanded', !box.hidden); b.lastElementChild.textContent = box.hidden ? 'Xem script' : 'Ẩn script';
    };
    a?.addEventListener('timeupdate', () => {
      if (box.hidden) return;
      let k = -1; ls.forEach((l, i) => { if (l[2] != null && l[2] <= a.currentTime + .1) k = i; });
      [...box.children].forEach((x, i) => x.classList.toggle('now', i === k));
    });
    return el;
  }

  function video(id, cap) {
    if (!Vault.has(id)) return waiting('Student’s Book', 'Video', cap, id);
    const el = h(`<figure class="video"><button class="vgo"><img src="img/ic/clapper-board.svg" alt=""><b>${esc(cap)}</b><span>Bấm để mở video</span></button></figure>`);
    el.firstElementChild.onclick = async e => {
      const b = e.currentTarget; b.querySelector('span').textContent = 'Đang mở video…'; b.disabled = true;
      try {
        const v = h('<video controls playsinline></video>');
        v.src = await Vault.media(id); v.onplay = () => stopOthers(v);
        b.replaceWith(v); v.play().catch(() => {});
      } catch { b.disabled = false; b.querySelector('span').textContent = 'Không mở được, bấm để thử lại'; }
    };
    return el;
  }

  // A word cut from the course recordings: [track, start, end]
  const clipper = new Audio(); let ends = 0;
  clipper.ontimeupdate = () => { if (clipper.currentTime >= ends) clipper.pause(); };
  async function clip(w) {
    const c = Vault.clip(w); if (!c) return;
    stopOthers(clipper);
    const u = await Vault.media(c[0]); if (clipper.src !== u) clipper.src = u;
    clipper.currentTime = c[1]; ends = c[2]; clipper.play().catch(() => {});
  }

  function recorder() {
    const el = h('<div class="rec"><button class="btn ghost"><img src="img/ic/studio-microphone.svg" alt="">Ghi âm giọng của mình</button><audio controls hidden></audio></div>');
    const b = el.firstElementChild, au = el.lastElementChild; let mr;
    const label = t => { b.lastChild.textContent = t; };
    b.onclick = async () => {
      if (mr?.state === 'recording') return mr.stop();
      try {
        const st = await navigator.mediaDevices.getUserMedia({ audio: true }), parts = [];
        stopOthers(null);
        mr = new MediaRecorder(st); mr.ondataavailable = e => parts.push(e.data);
        mr.onstop = () => { st.getTracks().forEach(t => t.stop()); au.src = URL.createObjectURL(new Blob(parts, { type: mr.mimeType })); au.hidden = false; b.classList.remove('live'); label('Ghi âm lại'); };
        mr.start(); b.classList.add('live'); label('Đang ghi, bấm để dừng');
      } catch { label('Chưa mở được micro, bạn cứ nói to nhé'); }
    };
    return el;
  }
  const stop = () => { live?.pause(); live = null; };
  return { audio, video, clip, recorder, stop };
})();
