// Opens the encrypted lessons and media. Nothing readable is stored in the repository:
// the password unwraps a content key, and every file under d/ is AES-GCM (12-byte IV first).
const Vault = (() => {
  const LS = 'hwi.key';
  let key = null, index = null;
  const b64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const toB64 = u => btoa(String.fromCharCode(...new Uint8Array(u)));
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch {} },
    del(k) { try { localStorage.removeItem(k); } catch {} },
  };
  const importKey = raw => crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['decrypt']);

  async function open(url) {
    const r = await fetch(url);
    if (!r.ok) throw new Error('missing ' + url);
    const u = new Uint8Array(await r.arrayBuffer());
    return crypto.subtle.decrypt({ name: 'AES-GCM', iv: u.subarray(0, 12) }, key, u.subarray(12));
  }
  async function start(raw) {
    key = await importKey(raw);
    index = JSON.parse(new TextDecoder().decode(await open('d/index.bin')));
    return index;
  }
  async function unlock(password, remember) {
    const k = await (await fetch('d/key.json', { cache: 'no-cache' })).json();
    const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveKey']);
    const wrap = await crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: b64(k.salt), iterations: k.iter }, base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
    let raw;
    try { raw = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64(k.iv) }, wrap, b64(k.key)); }
    catch { return null; }
    const out = await start(raw);
    if (remember) store.set(LS, toB64(raw));
    return out;
  }
  async function resume() {
    const s = store.get(LS);
    if (!s) return null;
    try { return await start(b64(s)); } catch { return null; }
  }
  const urls = {};
  // id such as s1-01 (Student's Book), w1-02 (Workbook) or v1 (video)
  function media(id) {
    return urls[id] ??= (async () => {
      const m = index.media[id];
      if (!m) throw new Error('no media ' + id);
      return URL.createObjectURL(new Blob([await open('d/' + m.f)], { type: m.t }));
    })().catch(e => { delete urls[id]; throw e; });
  }
  const lock = () => { store.del(LS); location.hash = ''; location.reload(); };
  return { unlock, resume, media, size: id => index.media[id]?.s, has: id => !!index.media[id], script: id => index.scripts?.[id], clip: w => index.clips?.[w], lock, store };
})();
