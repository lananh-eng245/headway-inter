// Illustrated scenes: hand-drawn SVG backdrops with stickers placed on top.
const Scene = (() => {
  const W = 800, H = 420;
  const ic = (n, x, y, s, r = 0, flip) =>
    `<image href="img/ic/${n}.svg" x="${x}" y="${y}" width="${s}" height="${s}" transform="${flip ? `translate(${2 * x + s} 0) scale(-1 1)` : `rotate(${r} ${x + s / 2} ${y + s / 2})`}"/>`;
  const cloud = (x, y, k = 1) => `<g transform="translate(${x} ${y}) scale(${k})" fill="#fff"><ellipse cx="40" cy="30" rx="40" ry="20"/><circle cx="30" cy="20" r="20"/><circle cx="55" cy="16" r="24"/></g>`;
  const sky = (a, b) => `<defs><linearGradient id="sk" x2="0" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="${W}" height="${H}" fill="url(#sk)"/>`;
  const sun = (x, y, r = 42) => `<circle cx="${x}" cy="${y}" r="${r + 18}" fill="#fff3b0" opacity=".7"/><circle cx="${x}" cy="${y}" r="${r}" fill="#ffd23f"/>`;
  const bld = (x, w, h, c, win = '#fff6cf') => {
    let s = `<rect x="${x}" y="${330 - h}" width="${w}" height="${h}" rx="6" fill="${c}"/><rect x="${x + w * .72}" y="${330 - h}" width="${w * .28}" height="${h}" rx="6" fill="#00000014"/>`;
    for (let i = 0; i < Math.floor((h - 24) / 32); i++) for (let j = 0; j < Math.floor((w - 12) / 24); j++) s += `<rect x="${x + 12 + j * 24}" y="${346 - h + i * 32}" width="12" height="16" rx="2" fill="${win}"/>`;
    return s;
  };
  const tree = (x, y, k = 1) => `<g transform="translate(${x} ${y}) scale(${k})"><rect x="-6" y="-30" width="12" height="34" rx="4" fill="#a9713f"/><circle cy="-60" r="36" fill="#5cc27a"/><circle cx="12" cy="-52" r="26" fill="#47ad68"/><circle cx="-12" cy="-72" r="10" fill="#8adf9b"/></g>`;
  const bg = {
    park: () => sky('#a9e4ff', '#eafaff') + sun(690, 80) + cloud(80, 50) + cloud(420, 30, .8) +
      `<path d="M0 290Q180 200 400 280T800 260V420H0Z" fill="#a6e3a1"/><path d="M0 340Q240 280 480 340T800 325V420H0Z" fill="#77cf86"/>` + tree(70, 320) + tree(745, 325, .9),
    city: () => sky('#b9e6ff', '#fff4e0') + sun(110, 90) + cloud(300, 40) + cloud(600, 70, .8) +
      bld(20, 90, 150, '#ffb4a2') + bld(120, 70, 220, '#9ad1d4') + bld(200, 110, 120, '#ffd6a5') + bld(500, 80, 190, '#cdb4db') + bld(590, 100, 130, '#a8dadc') + bld(700, 84, 230, '#ffafcc') +
      `<rect y="330" width="800" height="90" fill="#6d7891"/><path d="M0 376H800" stroke="#fff" stroke-width="6" stroke-dasharray="40 26"/><rect y="322" width="800" height="14" fill="#e6e1d6"/>`,
    world: () => sky('#3d3f8f', '#7b6fd6') + [[60, 60], [140, 200], [250, 50], [560, 60], [700, 180], [640, 330], [90, 330], [740, 50]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4" fill="#fff6bf"/>`).join('') +
      `<circle cx="400" cy="235" r="165" fill="#6cc9f5"/><path d="M290 130q60-45 100-10t-20 60-60 30-20 70-50-40 50-110Z" fill="#7ddb8c"/><path d="M430 200q70-60 115 10t-30 110-60 40-30-60 5-100Z" fill="#7ddb8c"/><path d="M400 70a165 165 0 0 1 0 330 210 210 0 0 0 0-330Z" fill="#1b2a6b" opacity=".14"/>`,
    school: () => `<rect width="800" height="420" fill="#fff0c9"/><rect y="330" width="800" height="90" fill="#e8b87a"/><rect y="322" width="800" height="12" fill="#c98f4e"/><rect x="150" y="50" width="500" height="200" rx="12" fill="#b97a45"/><rect x="164" y="64" width="472" height="172" rx="6" fill="#3f8f6b"/><path d="M164 64h472L300 236H164Z" fill="#fff" opacity=".07"/>`,
    room: () => `<rect width="800" height="420" fill="#ffe3ea"/><g fill="#ffd2de">${[...Array(16)].map((_, i) => `<rect x="${i * 50}" width="24" height="330"/>`).join('')}</g><rect y="325" width="800" height="95" fill="#e9b985"/><rect y="318" width="800" height="12" fill="#fff"/><rect x="70" y="60" width="170" height="150" rx="10" fill="#fff"/><rect x="82" y="72" width="146" height="126" fill="#a9e4ff"/><path d="M82 170q60-40 146 0v28H82Z" fill="#8fdc9a"/><path d="M155 72v126M82 135h146" stroke="#fff" stroke-width="8"/><ellipse cx="400" cy="380" rx="290" ry="26" fill="#ff9eb8"/><ellipse cx="400" cy="378" rx="240" ry="19" fill="#ffc4d4"/>`,
    beach: () => sky('#8fdcff', '#e3f8ff') + sun(660, 85, 48) + cloud(90, 50) + cloud(380, 80, .7) + `<rect y="230" width="800" height="110" fill="#39b8d8"/><path d="M0 262q50-14 100 0t100 0 100 0 100 0 100 0 100 0 100 0 100 0" fill="none" stroke="#bff0fa" stroke-width="6"/><path d="M0 320Q200 285 420 318T800 300V420H0Z" fill="#ffe2a0"/><path d="M0 320Q200 285 420 318T800 300" fill="none" stroke="#fff" stroke-width="10"/>`,
    market: () => sky('#c8f0ff', '#fffbe8') + cloud(60, 30) + cloud(640, 40, .8) + bld(30, 110, 180, '#ffc6a5') + bld(660, 110, 200, '#b8e0d2') + `<rect y="330" width="800" height="90" fill="#efd9b4"/><rect x="170" y="130" width="14" height="210" fill="#a9713f"/><rect x="616" y="130" width="14" height="210" fill="#a9713f"/><rect x="160" y="262" width="480" height="84" rx="8" fill="#c98f4e"/><rect x="160" y="262" width="480" height="16" rx="8" fill="#a9713f"/>${[...Array(10)].map((_, i) => `<path d="M${150 + i * 50} 80h50v56a25 25 0 0 1-50 0Z" fill="${i % 2 ? '#fff' : '#ff6b6b'}"/>`).join('')}`,
    airport: () => sky('#86d3ff', '#f2fbff') + sun(120, 80) + cloud(260, 60) + cloud(600, 110, .9) + `<path d="M0 300q200-40 400 0t400-10v130H0Z" fill="#9be0a0"/><rect y="335" width="800" height="85" fill="#7a859d"/><path d="M0 378H800" stroke="#fff" stroke-width="7" stroke-dasharray="54 34"/><path d="M640 300h26l8-90h-42Z" fill="#fff"/><rect x="616" y="180" width="74" height="36" rx="8" fill="#ff8c69"/><rect x="624" y="188" width="58" height="14" fill="#c9f0ff"/>`,
    old: () => sky('#ffdca8', '#fff6e2') + sun(400, 120, 54) + `<g fill="#d99a63">${bld(20, 120, 170, '#dca273', '#fff1c9')}${bld(160, 100, 220, '#c98a60', '#fff1c9')}${bld(560, 100, 200, '#cf9468', '#fff1c9')}${bld(670, 110, 150, '#dca273', '#fff1c9')}</g><rect y="330" width="800" height="90" fill="#b98a63"/><path d="M0 362H800M0 396H800" stroke="#8d6443" stroke-width="5"/>`,
    party: () => `<rect width="800" height="420" fill="#ffd9ec"/>${[...Array(12)].map((_, i) => `<path d="M${i * 70} ${30 + 22 * Math.sin(i * .9)}h58l-29 50Z" fill="${['#ff6b8b', '#ffd23f', '#4fc3f7', '#7ddb8c'][i % 4]}"/>`).join('')}${[...Array(34)].map((_, i) => `<circle cx="${(i * 137) % 800}" cy="${90 + (i * 89) % 220}" r="${4 + i % 4}" fill="${['#ff8fab', '#ffd23f', '#64c8f2', '#b392f0'][i % 4]}"/>`).join('')}<rect y="330" width="800" height="90" fill="#b392f0"/><ellipse cx="400" cy="372" rx="330" ry="26" fill="#cdb4ff"/>`,
  };
  const bubble = (x, y, t, c = '#fff', tail = 1) => {
    const w = t.length * 15 + 44;
    return `<g transform="translate(${x} ${y})"><path d="M${tail > 0 ? 34 : w - 54} 50l${tail > 0 ? -8 : 28} 30 ${tail > 0 ? 34 : 0} -30Z" fill="${c}"/><rect width="${w}" height="56" rx="28" fill="${c}"/><text x="${w / 2}" y="38" text-anchor="middle" font-family="'Baloo 2',sans-serif" font-weight="700" font-size="28" fill="#33264f">${t}</text></g>`;
  };
  function draw(s) {
    return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMax slice" role="img" aria-label="${s.alt}">${bg[s.bg]()}${s.it.map(a => ic(...a)).join('')}${(s.say || []).map(a => bubble(...a)).join('')}</svg>`;
  }
  return { draw };
})();
