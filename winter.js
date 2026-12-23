/* =========================================================
   Foodcoin winter dressing: string lights, snowy landscapes, baubles, snow caps.
   Pure SVG/CSS, no dependencies. Fills the [data-lights], [data-scene] and [data-baubles]
   slots in index.html. Remove this file, its <script> and winter.css to undress the site.
   ========================================================= */
(() => {
  'use strict';
  const $$ = s => [...document.querySelectorAll(s)];
  const seeded = seed => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

  /* ---------- snow resting on cards and buttons ---------- */
  $$('.meter-card, .m-card, .ca-card, .ex-frame, .banner-card, .btn-primary').forEach(el => {
    const s = document.createElement('span');
    s.className = 'snowcap'; s.setAttribute('aria-hidden', 'true');
    el.appendChild(s);
  });

  /* ---------- string lights ---------- */
  const BULBS = ['#E42721', '#E9B44C', '#2E6B47', '#FFFFFF'];
  function lights(el) {
    const w = el.clientWidth; if (!w || el._w === w) return;
    el._w = w;
    const n = Math.max(2, Math.round(w / 230)), span = w / n, sag = 22, top = 4;
    let wire = `M0 ${top}`, bulbs = '', k = 0;
    for (let i = 0; i < n; i++) {
      const x0 = i * span;
      wire += ` Q${(x0 + span / 2).toFixed(1)} ${top + sag * 2} ${(x0 + span).toFixed(1)} ${top}`;
      for (let j = 0; j < 5; j++) {
        const t = (j + 0.5) / 5, x = x0 + span * t, y = top + 4 * sag * t * (1 - t);
        const tilt = (t - 0.5) * -34, c = BULBS[k % 4];
        bulbs += `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${tilt.toFixed(0)})">`
          + `<g class="bulb" style="--c:${c};animation-delay:${(-(k * 0.73) % 3.2).toFixed(2)}s"><circle cy="14" r="17" fill="${c}" opacity=".22"/>`
          + `<path d="M-4 5h8c4 5 4 14-4 20c-8-6-8-15-4-20z" fill="${c}"/><path d="M-2 9c-2 3-2 6-1 9" stroke="#fff" stroke-opacity=".7" stroke-width="1.4" fill="none" stroke-linecap="round"/></g>`
          + `<rect x="-3.5" y="-1" width="7" height="7" rx="1.5" fill="#5b3a2a"/></g>`;
        k++;
      }
    }
    el.innerHTML = `<svg width="${w}" height="84" viewBox="0 0 ${w} 84"><path d="${wire}" fill="none" stroke="#5b3a2a" stroke-width="2"/>${bulbs}</svg>`;
  }
  const allLights = () => $$('[data-lights]').forEach(lights);
  allLights();
  addEventListener('resize', allLights);

  /* ---------- baubles: data-baubles="x%,length,size,color; ..." ---------- */
  $$('[data-baubles]').forEach(el => {
    el.innerHTML = el.dataset.baubles.split(';').map((b, i) => {
      const [x, len, size, c] = b.trim().split(',');
      return `<span class="bauble" style="left:${x};--len:${len}px;--s:${size}px;animation-delay:${-i * 1.1}s">
        <svg viewBox="0 0 60 72"><rect x="23" y="0" width="14" height="10" rx="3" fill="#E9B44C"/><circle cx="30" cy="40" r="30" fill="${c}"/>
        <path d="M2 34c9-7 14-7 22 0s14 7 22 0 9-6 12-4" fill="none" stroke="#FFF7E4" stroke-width="4" stroke-linecap="round"/>
        <path d="M3 48c9-7 14-7 22 0s14 7 22 0 7-5 9-4" fill="none" stroke="#FFF7E4" stroke-opacity=".55" stroke-width="3" stroke-linecap="round"/>
        <ellipse cx="19" cy="24" rx="7" ry="4.5" fill="#fff" opacity=".5" transform="rotate(-38 19 24)"/></svg></span>`;
    }).join('');
  });

  /* ---------- landscapes ---------- */
  const pine = (x, y, s, dark) => {
    const g = dark ? '#1F4B33' : '#2E6B47', tier = (ty, w, h) =>
      `<path d="M0 ${ty - h}L${w} ${ty}Q0 ${ty + 9} ${-w} ${ty}Z" fill="${g}"/>`
      + `<path d="M0 ${ty - h}L${w * 0.52} ${ty - h * 0.48}Q${w * 0.3} ${ty - h * 0.3} ${w * 0.16} ${ty - h * 0.46}Q0 ${ty - h * 0.26} ${-w * 0.17} ${ty - h * 0.46}Q${-w * 0.32} ${ty - h * 0.3} ${-w * 0.52} ${ty - h * 0.48}Z" fill="#fff"/>`;
    return `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-5" y="-8" width="10" height="16" fill="#5b3a2a"/>${tier(-4, 38, 46)}${tier(-32, 31, 42)}${tier(-58, 23, 38)}</g>`;
  };
  const cottage = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})">
    <rect x="28" y="-92" width="14" height="30" fill="#8E140F"/><path d="M25 -92q10-9 20 0z" fill="#fff"/>
    <g fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".75" class="smoke"><path d="M35 -104c-8-9 8-14 0-24s6-13 2-20"/></g>
    <rect x="-46" y="-46" width="92" height="50" fill="#C93626"/><path d="M-60 -42L0 -86L60 -42Z" fill="#8E140F"/>
    <path d="M-64 -38L0 -88L64 -38Q56 -28 47 -38Q38 -26 28 -40Q18 -30 9 -44Q0 -34 -9 -44Q-18 -30 -28 -40Q-38 -26 -47 -38Q-56 -28 -64 -38Z" fill="#fff"/>
    <g class="windows"><rect x="-34" y="-28" width="20" height="18" rx="2" fill="#FFD36B"/><rect x="14" y="-28" width="20" height="18" rx="2" fill="#FFD36B"/></g>
    <path d="M-24 -28v18M-34 -19h20M24 -28v18M14 -19h20" stroke="#8E140F" stroke-width="2"/><rect x="-8" y="-24" width="16" height="28" rx="8" fill="#5b1410"/>
    <circle cy="-28" r="6" fill="none" stroke="#2E6B47" stroke-width="3.5"/></g>`;
  const snowman = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})">
    <g stroke="#5b3a2a" stroke-width="3" stroke-linecap="round"><path d="M-22 -52L-46 -70M-38 -64l-9 2M22 -52L46 -66M38 -61l5-9"/></g>
    <g fill="#fff" stroke="#CFE3EC" stroke-width="2"><circle cy="-22" r="28"/><circle cy="-58" r="21"/><circle cy="-88" r="16"/></g>
    <circle cx="-6" cy="-91" r="2.2" fill="#3a120c"/><circle cx="6" cy="-91" r="2.2" fill="#3a120c"/><path d="M0 -87l16 4-16 2z" fill="#E98A2B"/>
    <g fill="#3a120c"><circle cy="-62" r="2.2"/><circle cy="-53" r="2.2"/></g>
    <path d="M-16 -76q16 9 32 0l1 7q-17 9-34 0z" fill="#E42721"/><path d="M9 -71l9 19-9 3-6-19z" fill="#C91F18"/>
    <path d="M-15 -99Q-6 -122 14 -118Q24 -114 25 -102Q18 -110 13 -99Z" fill="#B3121B"/><rect x="-18" y="-103" width="35" height="8" rx="4" fill="#FFF7E4"/><circle cx="25" cy="-100" r="5" fill="#FFF7E4"/></g>`;

  function scene(el) {
    const end = el.dataset.scene === 'village', r = seeded(end ? 41 : 97);
    const clear = !end && innerWidth < 700 ? 745 : 0; // phones: keep trees off the countdown on the left
    // hill crests as functions so everything stands ON the snow
    const back = x => (end ? 150 : 138) + 26 * Math.sin(x / 210 + 1) + 12 * Math.sin(x / 83);
    const front = x => end ? 205 + 22 * Math.sin(x / 260 + 2.4) + 7 * Math.sin(x / 97) : 188 + 16 * Math.sin(x / 260 + 1.6) + 6 * Math.sin(x / 97);
    const hill = f => { let d = `M0 320V${f(0)}`; for (let x = 20; x <= 1440; x += 20) d += `L${x} ${f(x).toFixed(1)}`; return d + 'V320Z'; };
    let far = '', near = '';
    for (let x = 14; x < 1440; x += 34 + r() * 46) if (x > clear && (end || x > 560 || r() > 0.55)) far += pine(x, back(x) + 8, 0.42 + r() * 0.3, true);
    const spots = end ? [60, 130, 330, 470, 860, 1010, 1240, 1330, 1400] : [690, 760, 1060, 1330, 1395];
    for (const x of spots) if (x > clear) near += pine(x, front(x) + 12, 0.8 + r() * 0.45, false);
    near += end
      ? cottage(620, front(620) + 6, 1.05) + snowman(758, front(758) + 10, 0.72) + cottage(1130, front(1130) + 6, 0.8)
      : cottage(1210, front(1210) + 6, 0.85) + (clear ? snowman(868, front(868) + 10, 0.6) : snowman(905, front(905) + 10, 0.6));
    const id = 'sn' + (end ? 'E' : 'H');
    el.innerHTML = `<svg viewBox="0 0 1440 320" preserveAspectRatio="xMidYMax slice"><defs>
      <linearGradient id="${id}b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F3FAFC"/><stop offset="1" stop-color="#D9EAF1"/></linearGradient>
      <linearGradient id="${id}f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="${end ? '#fff' : '#F4FAFC'}"/></linearGradient></defs>
      ${far}<path d="${hill(back)}" fill="url(#${id}b)"/>${near}<path d="${hill(front)}" fill="url(#${id}f)"/></svg>`;
  }
  $$('[data-scene]').forEach(scene);
})();
