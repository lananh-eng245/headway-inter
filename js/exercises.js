// Turns lesson blocks into interactive exercises. Checked exercises report {score,total} to App.
const Ex = (() => {
  const { h, esc, SPK } = UI;
  const md = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\n/g, '<br>');
  // '@10.5' is a picture cut from the book; it is decrypted when it comes near the screen
  const photo = (r, c = '') => { const id = 'i' + r.slice(1).replace(/\W/g, '_'), [w, h] = Vault.size(id) || [4, 3]; return `<img class="ph ${c}" data-pic="${id}" width="${w}" height="${h}" alt="Picture from the ${{ w: 'Workbook', t: 'worksheets' }[r[1]] || 'Student’s Book'}, page ${/\d+/.exec(r)[0]}">`; };
  const pic = (n, c = '') => n[0] === '@' ? photo(n, c) : `<img class="${c}" src="img/ic/${n}.svg" alt="" loading="lazy">`;
  const norm = s => String(s).toLowerCase().replace(/[’‘`]/g, "'").replace(/[.,!?;:"“”]/g, '').replace(/\s+/g, ' ').trim();
  const LONG = [["i'm", 'i am'], ["he's", 'he is'], ["she's", 'she is'], ["it's", 'it is'], ["you're", 'you are'], ["we're", 'we are'], ["they're", 'they are'], ["isn't", 'is not'], ["aren't", 'are not'], ["don't", 'do not'], ["doesn't", 'does not'], ["didn't", 'did not'], ["can't", 'cannot'], ["wasn't", 'was not'], ["weren't", 'were not'], ["i'd", 'i would'], ["what's", 'what is'], ["where's", 'where is'], ["who's", 'who is'], ["there's", 'there is']];
  const long = s => LONG.reduce((t, [a, b]) => t.replace(new RegExp(`(^| )${a}(?= |$)`, 'g'), '$1' + b), norm(s));
  const same = (v, ans) => ans.split('|').some(a => long(a) === long(v));
  // Stable shuffle, so an exercise keeps its order between visits.
  const mix = (arr, seed) => { let x = [...seed].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7); const o = [...arr]; for (let i = o.length - 1; i > 0; i--) { x = (x * 1664525 + 1013904223) >>> 0; const j = x % (i + 1); [o[i], o[j]] = [o[j], o[i]]; } return o; };

  // "3: text" keeps the number used in the recording
  const numbered = (li, t) => { const g = /^(@\S+) /.exec(t); if (g) { li.classList.add('hasph'); li.insertAdjacentHTML('afterbegin', photo(g[1])); t = t.slice(g[0].length); } const m = /^(\d+)[:.] /.exec(t); if (!m) return t; li.value = +m[1]; return t.slice(m[0].length); };

  // Drags a word chip inside its question (mouse, finger or pen). A short press stays a tap.
  function grab(e, chip, li, drop, cancel) {
    if (e.button) return;
    const [ln, po] = li.children, x0 = e.clientX, y0 = e.clientY, id = e.pointerId, box = chip.getBoundingClientRect(), stop = new AbortController();
    let fly, gap;
    const on = (t, f) => addEventListener(t, ev => { if (ev.pointerId === id) f(ev); }, { signal: stop.signal });
    const end = ok => { stop.abort(); if (!fly) return; fly.remove(); ok ? drop() : cancel(); };
    on('pointermove', ev => {
      const x = ev.clientX, y = ev.clientY;
      if (!fly) {
        if (Math.hypot(x - x0, y - y0) < 6) return;
        fly = chip.cloneNode(true); fly.classList.add('fly'); fly.style.width = box.width + 'px'; document.body.append(fly);
        gap = chip.cloneNode(true); gap.classList.add('gap'); chip.after(gap); chip.classList.add('gone'); li.setPointerCapture(id);
      }
      fly.style.transform = `translate(${box.left + x - x0}px,${box.top + y - y0}px)`;
      const a = ln.getBoundingClientRect(), b = po.getBoundingClientRect();
      if (y > (po.childElementCount ? (a.bottom + b.top) / 2 : a.bottom + 14)) return gap.parentNode !== po && po.append(gap);
      const next = [...ln.children].find(c => { if (c === gap || c === chip) return; const q = c.getBoundingClientRect(); return y < q.top || (y <= q.bottom && x < q.left + q.width / 2); });
      if (gap.parentNode !== ln || (next ? next.previousElementSibling !== gap : ln.lastElementChild !== gap)) ln.insertBefore(gap, next || null);
    });
    on('pointerup', () => end(true)); on('pointercancel', () => end(false));
  }

  // Each builder gets (data, key, saved) and returns {body, read, mark(show), clear}
  const kinds = {
    gap({ items, bank, talk }, key, sv) {
      const fields = [];
      const body = h('<div></div>');
      if (bank) body.append(h(`<p class="bank">${mix(bank, key).map(w => `<button type="button" class="chip">${esc(w)}</button>`).join('')}</p>`));
      let ol = h(talk ? '<ul class="lines"></ul>' : '<ol class="items"></ol>'), who = '', names = [];
      const wrap = talk && h(`<div class="convs${items.filter(t => t[0] === '#').length > 1 ? ' many' : ''}"></div>`); (wrap || body).append(ol); if (wrap) body.append(wrap);
      items.forEach(t => {
        const li = h('<li></li>');
        // A conversation: '# heading', '~ what happens', 'Name: line'
        if (talk && t[0] === '#') { const g = /^# (?:(@\S+) )?(.*)$/.exec(t), c = h(`<section>${g[1] ? photo(g[1]) : ''}<h5>${esc(g[2])}</h5><ul class="lines"></ul></section>`); if (!ol.children.length) ol.remove(); wrap.append(c); ol = c.querySelector('ul'); who = ''; names = []; return; }
        if (talk && t[0] === '~') { li.className = 'say'; li.innerHTML = md(t.slice(2)); ol.append(li); who = ''; return; }
        if (talk) { const m = /^([^[]{1,30}?): /.exec(t); if (m) { if (!names.includes(m[1])) names.push(m[1]); li.innerHTML = `<b class="w${names.indexOf(m[1]) % 3}">${m[1] === who ? '' : esc(m[1])}</b>`; who = m[1]; t = t.slice(m[0].length); const sp = h('<span></span>'); li.append(sp); li.line = sp; } }
        else t = numbered(li, t);
        const to = li.line || li;
        t.split(/(\[[^\]]+\])/).forEach(p => {
          if (p[0] !== '[') return to.insertAdjacentHTML('beforeend', md(p));
          const ans = p.slice(1, -1), i = h(`<input type="text" autocapitalize="off" autocomplete="off" spellcheck="false" aria-label="Gap">`);
          i.style.width = Math.max(4.5, Math.max(...ans.split('|').map(a => a.length)) * .72 + 2) + 'em';
          i.value = sv?.[fields.length] ?? ''; fields.push({ i, ans }); to.append(i, h('<em class="fix"></em>'));
        });
        ol.append(li);
      });
      let last = fields[0]?.i;
      body.addEventListener('focusin', e => { if (e.target.matches('input')) last = e.target; });
      body.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('input')) { const n = fields.findIndex(f => f.i === e.target) + 1; fields[n] ? fields[n].i.focus() : body.closest('.ex').querySelector('.check').click(); } });
      body.querySelectorAll('.chip').forEach(c => c.onclick = () => {
        const t = last && !last.value ? last : fields.find(f => !f.i.value)?.i; if (!t) return;
        t.value = c.textContent; t.dispatchEvent(new Event('input', { bubbles: true })); last = fields.find(f => !f.i.value)?.i;
      });
      return {
        body, n: fields.length, read: () => fields.map(f => f.i.value), empty: () => fields.every(f => !f.i.value.trim()),
        mark: show => fields.reduce((s, { i, ans }) => { const ok = same(i.value, ans); i.className = ok ? 'ok' : 'no'; i.nextSibling.textContent = show && !ok ? ans.split('|')[0] : ''; return s + ok; }, 0),
        clear: () => fields.forEach(({ i }) => { i.value = ''; i.className = ''; i.nextSibling.textContent = ''; }),
      };
    },
    pic({ items }, key, sv) {
      const body = h('<div class="pics"></div>'), f = [];
      items.forEach(([ic, ans, n], k) => {
        const c = h(`<label class="pcard"><span class="pstack">${pic(ic).repeat(n || 1)}</span><input type="text" autocapitalize="off" autocomplete="off" spellcheck="false" aria-label="Picture ${k + 1}"><em class="fix"></em></label>`);
        const i = c.querySelector('input'); i.value = sv?.[k] ?? ''; f.push({ i, ans }); body.append(c);
      });
      return {
        body, n: f.length, read: () => f.map(x => x.i.value), empty: () => f.every(x => !x.i.value.trim()),
        mark: show => f.reduce((s, { i, ans }) => { const ok = same(i.value, ans); i.className = ok ? 'ok' : 'no'; i.nextElementSibling.textContent = show && !ok ? ans.split('|')[0] : ''; return s + ok; }, 0),
        clear: () => f.forEach(({ i }) => { i.value = ''; i.className = ''; i.nextElementSibling.textContent = ''; }),
      };
    },
    quiz({ items }, key, sv) {   // the first option in the data is the right one
      const body = h('<ol class="items quiz"></ol>'), v = items.map((_, k) => sv?.[k] ?? null), rows = [];
      items.forEach(([q, ...op], k) => {
        const li = h(`<li><p></p><div class="opts"></div></li>`);
        li.querySelector('p').innerHTML = md(numbered(li, q));
        const list = op.length === 2 && op.includes('True') ? ['True', 'False'] : mix(op, key + k);
        list.forEach(o => { const b = h(`<button type="button" class="opt" aria-pressed="${v[k] === o}">${esc(o)}</button>`); b.onclick = () => { v[k] = o; [...li.querySelectorAll('.opt')].forEach(x => { x.setAttribute('aria-pressed', x === b); x.classList.remove('ok', 'no'); }); body.dispatchEvent(new Event('input', { bubbles: true })); }; li.querySelector('.opts').append(b); });
        rows.push({ li, a: op[0] }); body.append(li);
      });
      const btns = r => [...r.li.querySelectorAll('.opt')];
      return {
        body, n: items.length, read: () => v, empty: () => v.every(x => x == null),
        mark: show => rows.reduce((s, r, k) => { btns(r).forEach(b => { b.classList.toggle('ok', b.textContent === r.a && (show || v[k] === r.a)); b.classList.toggle('no', v[k] === b.textContent && v[k] !== r.a); }); return s + (v[k] === r.a); }, 0),
        clear: () => { v.fill(null); rows.forEach(r => btns(r).forEach(b => { b.classList.remove('ok', 'no'); b.setAttribute('aria-pressed', false); })); },
      };
    },
    match({ items }, key, sv) {  // tap left, then tap right
      const body = h('<div class="match"><div></div><div></div></div>'), [L, R] = body.children, v = items.map((_, k) => sv?.[k] ?? null);
      let cur = null;
      const right = mix(items.map(i => i[1]), key), side = t => /^(:|@.)/.test(t) ? pic(t.replace(/^:/, ''), 'mic') : esc(t) + (Media.has(t) ? SPK : ''), hear = t => { if (Media.has(t)) Media.say(t); };
      const lb = items.map(([a], k) => { const b = h(`<button type="button"><i></i><span>${side(a)}</span></button>`); b.onclick = () => { hear(a); cur = cur === k ? null : k; draw(); }; L.append(b); return b; });
      const rb = right.map(t => { const b = h(`<button type="button"><i></i><span>${side(t)}</span></button>`); b.onclick = () => { hear(t); if (cur == null) cur = v.indexOf(t) >= 0 ? v.indexOf(t) : v.indexOf(null); if (cur < 0) return; v.forEach((x, i) => { if (x === t) v[i] = null; }); v[cur] = t; cur = v.indexOf(null); if (cur < 0) cur = null; draw(); body.dispatchEvent(new Event('input', { bubbles: true })); }; R.append(b); return b; });
      function draw() {
        lb.forEach((b, k) => { b.className = (cur === k ? 'cur ' : '') + (v[k] != null ? 'set' : ''); b.firstElementChild.textContent = k + 1; });
        rb.forEach((b, j) => { const k = v.indexOf(right[j]); b.className = k >= 0 ? 'set' : ''; b.firstElementChild.textContent = k >= 0 ? k + 1 : ''; });
      }
      draw();
      return {
        body, n: items.length, read: () => v, empty: () => v.every(x => x == null),
        mark: show => { if (show) { items.forEach((it, k) => { v[k] = it[1]; }); cur = null; } draw(); return items.reduce((s, it, k) => { const ok = v[k] === it[1]; lb[k].classList.add(ok ? 'ok' : 'no'); const j = right.indexOf(v[k]); if (j >= 0) rb[j].classList.add(ok ? 'ok' : 'no'); return s + ok; }, 0); },
        clear: () => { v.fill(null); cur = null; draw(); },
      };
    },
    order({ items }, key, sv) {
      const body = h('<ol class="items order"></ol>'), rows = [];
      items.forEach((t, k) => {
        const ans = t, words = t.split('|')[0].split(' '), ids = mix(words.map((_, i) => i), key + k), pickd = sv?.[k] ? [...sv[k]] : [];
        const li = h('<li><div class="line"></div><div class="pool"></div><em class="fix"></em></li>'), [ln, po, fx] = li.children;
        const draw = () => {
          ln.className = 'line'; fx.textContent = ''; ln.replaceChildren(...pickd.map(i => chip(i, () => pickd.splice(pickd.indexOf(i), 1))));
          po.replaceChildren(...ids.filter(i => !pickd.includes(i)).map(i => chip(i, () => pickd.push(i))));
        };
        const changed = () => { draw(); body.dispatchEvent(new Event('input', { bubbles: true })); };
        const chip = (i, f) => { const b = h(`<button type="button" class="chip" data-i="${i}">${esc(words[i])}</button>`); b.onclick = () => { f(); changed(); }; b.onpointerdown = e => grab(e, b, li, () => { pickd.splice(0, Infinity, ...[...ln.children].filter(c => !c.classList.contains('gone')).map(c => +c.dataset.i)); changed(); }, draw); return b; };
        draw(); rows.push({ ln, fx, ans, pickd, draw, words }); body.append(li);
      });
      return {
        body, n: items.length, read: () => rows.map(r => r.pickd), empty: () => rows.every(r => !r.pickd.length),
        mark: show => rows.reduce((s, r) => { const ok = same(r.pickd.map(i => r.words[i]).join(' '), r.ans); r.ln.className = 'line ' + (ok ? 'ok' : 'no'); r.fx.textContent = show && !ok ? r.ans.split('|')[0] : ''; return s + ok; }, 0),
        clear: () => rows.forEach(r => { r.pickd.length = 0; r.draw(); }),
      };
    },
    sort({ groups }, key, sv) {
      const names = Object.keys(groups), all = mix(names.flatMap(g => groups[g].map(w => [w, g])), key), v = all.map((_, k) => sv?.[k] ?? null);
      const body = h(`<div class="sort"><p class="pool"></p><div class="bins">${names.map(n => `<button type="button" class="bin"><b>${esc(n)}</b><span></span></button>`).join('')}</div></div>`);
      const po = body.firstElementChild, bins = [...body.querySelectorAll('.bin')]; let cur = 0, res = false;
      const draw = () => {
        if (cur == null || v[cur] != null) cur = v.indexOf(null);
        po.replaceChildren(...all.map(([w], k) => [w, k]).filter(([, k]) => v[k] == null).map(([w, k]) => { const b = h(`<button type="button" class="chip${k === cur ? ' cur' : ''}">${esc(w)}</button>`); b.onclick = () => { cur = k; draw(); }; return b; }));
        bins.forEach((b, g) => b.lastElementChild.replaceChildren(...all.map(([w, a], k) => [w, a, k]).filter(([, , k]) => v[k] === names[g]).map(([w, a, k]) => { const c = h(`<span class="chip ${res ? (a === names[g] ? 'ok' : 'no') : ''}">${esc(w)}</span>`); c.onclick = e => { e.stopPropagation(); v[k] = null; cur = k; res = false; draw(); }; return c; })));
      };
      bins.forEach((b, g) => b.onclick = () => { if (cur < 0 || cur == null) return; v[cur] = names[g]; res = false; draw(); body.dispatchEvent(new Event('input', { bubbles: true })); });
      draw();
      return {
        body, n: all.length, read: () => v, empty: () => v.every(x => x == null),
        mark: show => { if (show) all.forEach(([, g], k) => { v[k] = g; }); res = true; draw(); return all.reduce((s, [, g], k) => s + (v[k] === g), 0); },
        clear: () => { v.fill(null); cur = 0; res = false; draw(); },
      };
    },
  };

  function checked(b, key) {
    const sv = App.saved(key), k = kinds[b.k](b, key, sv?.v);
    const el = h(`<section class="ex"><h4>${md(b.t)}</h4><div class="acts"><button class="btn check">Check</button><button class="btn ghost show" hidden>Show answers</button><button class="btn ghost again" hidden>Try again</button><span class="score"></span></div></section>`);
    el.insertBefore(k.body, el.lastElementChild);
    const [c, s, a] = el.querySelectorAll('.btn'), sc = el.querySelector('.score');
    const result = n => { sc.innerHTML = `${pic(n === k.n ? 'star-struck' : n >= k.n / 2 ? 'smiling-face-with-smiling-eyes' : 'flexed-biceps')}<b>${n}/${k.n}</b> ${n === k.n ? 'Excellent!' : n >= k.n / 2 ? 'Nearly there!' : 'Have another look, then try again.'}`; s.hidden = n === k.n; a.hidden = false; };
    c.onclick = () => { if (k.empty()) { sc.textContent = 'Try at least one first.'; return; } const v = JSON.parse(JSON.stringify(k.read())), n = k.mark(false); result(n); App.save(key, { v, s: n, n: k.n }); };
    s.onclick = () => { k.mark(true); s.hidden = true; };
    a.onclick = () => { k.clear(); sc.textContent = ''; s.hidden = a.hidden = true; App.save(key, { v: null }); };
    k.body.addEventListener('input', () => { sc.textContent = ''; App.save(key, { v: JSON.parse(JSON.stringify(k.read())) }); });
    if (sv?.v && sv.s != null && !k.empty()) result(k.mark(false));
    return el;
  }

  const free = {
    note: b => h(`<aside class="note">${pic('light-bulb')}<div><h4>${md(b.t)}</h4>${b.rows.map(r => Array.isArray(r) ? `<p class="nrow">${r.map(c => `<span>${md(c)}</span>`).join('')}</p>` : `<p>${md(r)}</p>`).join('')}</div></aside>`),
    cards(b) {
      const el = h(`<section class="ex"><h4>${md(b.t || 'Tap a card to see the meaning')}</h4><div class="cards">${b.items.map(([w, vi, i]) => `<button type="button" class="card">${pic(i)}<b>${esc(w)}${Media.has(w) ? SPK : ''}</b><span lang="vi">${esc(vi)}</span></button>`).join('')}</div></section>`);
      el.querySelectorAll('.card').forEach((c, k) => c.onclick = () => { c.classList.toggle('flip'); Media.say(b.items[k][0]); });
      return el;
    },
    talk(b, key) {
      const who = [...new Set(b.lines.map(l => l[0]))], some = b.lines.some(l => Media.has(l[1]));
      const el = h(`<section class="ex talk"><h4>${md(b.t)}</h4><p class="roles">Play a part: ${who.map(w => `<button type="button" class="chip" aria-pressed="false">${esc(w)}</button>`).join('')}${some ? '<button type="button" class="btn ghost playall">Practise it all</button>' : ''}</p><p class="tip">${some ? 'Lines with a speaker are real voices from the course audio. Read the other lines aloud yourself.' : 'This conversation isn’t in the course audio. Read each line aloud.'}</p><div class="chat">${b.lines.map(([w, t]) => `<div class="msg m${who.indexOf(w) % 2}" data-w="${esc(w)}"><b>${esc(w)}</b><button type="button"${Media.has(t) ? '' : ' disabled'}><span>${esc(t)}</span>${Media.has(t) ? SPK : ''}</button></div>`).join('')}</div></section>`);
      const ms = [...el.querySelectorAll('.msg')];
      const hide = (m, on, i) => { m.classList.toggle('hide', on); m.lastElementChild.disabled = !on && !Media.has(b.lines[i][1]); };   // a silent line can be tapped only to uncover it
      ms.forEach((m, i) => m.lastElementChild.onclick = () => { hide(m, false, i); Media.say(b.lines[i][1]); });
      el.querySelectorAll('.roles .chip').forEach(c => c.onclick = () => { const on = c.getAttribute('aria-pressed') !== 'true'; el.querySelectorAll('.roles .chip').forEach(x => x.setAttribute('aria-pressed', on && x === c)); ms.forEach((m, i) => hide(m, on && m.dataset.w === c.textContent, i)); App.save(key, { done: 1 }); });
      const all = el.querySelector('.playall');
      if (all) all.onclick = () => {
        if (all.classList.contains('on')) return Media.stop();
        Media.run(b.lines.map(l => l[1]), i => { ms.forEach((m, j) => m.classList.toggle('now', i === j)); all.classList.toggle('on', i >= 0); all.textContent = i < 0 ? 'Practise it all' : 'Stop'; });
        App.save(key, { done: 1 });
      };
      el.append(Media.recorder());
      return el;
    },
    speak(b, key) {
      const el = h(`<section class="ex speak"><h4>${md(b.t)}</h4><ul>${b.items.map(q => `<li>${pic('speech-balloon')}${Media.has(q) ? `<button type="button">${esc(q)}${SPK}</button>` : `<span>${esc(q)}</span>`}</li>`).join('')}</ul>${b.hint ? `<details><summary>Example answer</summary><p>${md(b.hint)}</p></details>` : ''}</section>`);
      el.querySelectorAll('li button').forEach(x => x.onclick = () => Media.say(x.textContent));
      const d = h('<button class="btn">I’ve said it</button>'); const mark = () => { d.textContent = 'Done'; d.classList.add('done'); };
      if (App.saved(key)?.done) mark(); d.onclick = () => { mark(); App.save(key, { done: 1 }); };
      el.append(Media.recorder(), d);
      return el;
    },
    write(b, key) {
      const el = h(`<section class="ex"><h4>${md(b.t)}</h4><textarea rows="6" placeholder="${esc(b.start)}" aria-label="Your writing"></textarea><p class="wc"></p><details><summary>See an example</summary><p>${md(b.model)}</p></details></section>`);
      const t = el.querySelector('textarea'), w = el.querySelector('.wc'), n = () => { const c = t.value.trim().split(/\s+/).filter(Boolean).length; w.textContent = c ? `${c} ${c === 1 ? 'word' : 'words'}, saved` : ''; return c; };
      t.value = App.saved(key)?.v || ''; n(); t.oninput = () => App.save(key, { v: t.value, done: n() >= 8 ? 1 : 0 });
      return el;
    },
    read: b => {
      const el = h(`<article class="read"><h4>${md(b.t)}</h4>${b.text.split('\n').filter(x => x.trim()).map(x => `<p>${x.split(/(?=\{[\d.]*\})/).map(s => { const m = /^\{([\d.]*)\}/.exec(s); if (!m) return md(s); s = s.slice(m[0].length); return m[1] ? `<span class="kara" data-t="${m[1]}">${md(s.trimEnd())}</span>${/\s$/.test(s) ? ' ' : ''}` : md(s); }).join('')}</p>`).join('')}</article>`);
      if (b.track) Media.follow(b.track, el);
      return el;
    },
    figs: b => h(`<div class="figs n${b.ids.length}">${b.ids.map(i => photo(i)).join('')}</div>`),
    audio: b => Media.audio(b.id, b.c),
    video: b => Media.video(b.id, b.c, b.e4),
  };
  const counts = b => b.k in kinds || ['talk', 'speak', 'write'].includes(b.k);
  const build = (b, key) => (free[b.k] || checked)(b, key);
  return { build, counts, md, pic };
})();
