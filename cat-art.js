// Art mèo cho bộ bài chế độ Drinking: mặt sau lá bài và 3 con mèo theo mức độ.
window.CAT_ART = (() => {
  const paw = (x, y, s = 1, r = 0) =>
    `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})">` +
    `<ellipse cx="0" cy="6" rx="8" ry="7"/><circle cx="-9" cy="-4" r="3.6"/>` +
    `<circle cx="-3.2" cy="-9.5" r="3.6"/><circle cx="3.2" cy="-9.5" r="3.6"/><circle cx="9" cy="-4" r="3.6"/></g>`;

  const pawField = (() => {
    let s = "";
    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < 6; col++) {
        const x = 18 + col * 44 + (row % 2 ? 22 : 0);
        const y = 22 + row * 46;
        s += paw(x, y, 0.75, row % 2 ? 20 : -20);
      }
    }
    return s;
  })();

  const back = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 250 350">
    <defs>
      <radialGradient id="bg" cx=".5" cy=".46" r=".75">
        <stop offset="0" stop-color="#4b2f88"/><stop offset="1" stop-color="#1b1331"/>
      </radialGradient>
      <clipPath id="clip"><rect width="250" height="350" rx="18"/></clipPath>
    </defs>
    <rect width="250" height="350" rx="18" fill="url(#bg)"/>
    <g clip-path="url(#clip)" fill="#fff" opacity=".07">${pawField}</g>
    <rect x="11" y="11" width="228" height="328" rx="12" fill="none" stroke="#f5b72f" stroke-width="2.5"/>
    <rect x="17" y="17" width="216" height="316" rx="9" fill="none" stroke="#f5b72f" stroke-opacity=".35"/>
    <circle cx="125" cy="168" r="70" fill="#1b1331" stroke="#f5b72f" stroke-width="2.5"/>
    <circle cx="125" cy="168" r="62" fill="none" stroke="#f5b72f" stroke-opacity=".35"/>
    <g fill="#f5b72f">
      <path d="M86 160 L88 112 L114 138 Z"/>
      <path d="M164 160 L162 112 L136 138 Z"/>
      <ellipse cx="125" cy="170" rx="44" ry="37"/>
    </g>
    <g fill="#1b1331">
      <ellipse cx="108" cy="166" rx="5" ry="9"/><ellipse cx="142" cy="166" rx="5" ry="9"/>
      <path d="M120 181 h10 l-5 5 z"/>
    </g>
    <path d="M125 186 q-4 6 -10 4 M125 186 q4 6 10 4" stroke="#1b1331" stroke-width="2.4" fill="none" stroke-linecap="round"/>
    <g fill="#f5b72f">${paw(40, 44, 0.9, -25)}${paw(210, 306, 0.9, 155)}</g>
    <text x="125" y="276" text-anchor="middle" font-family="system-ui, sans-serif" font-size="15" font-weight="800" letter-spacing="5" fill="#f5b72f">MEO MEO</text>
  </svg>`;

  const ink = "#4a3326";
  const ears = (fur, inner) => `
    <path d="M36 56 L34 14 L68 38 Z" fill="${fur}" stroke="${ink}" stroke-opacity=".3" stroke-width="1.5" stroke-linejoin="round"/>
    <path d="M124 56 L126 14 L92 38 Z" fill="${fur}" stroke="${ink}" stroke-opacity=".3" stroke-width="1.5" stroke-linejoin="round"/>
    <path d="M41 46 L40 24 L60 38 Z" fill="${inner}"/>
    <path d="M119 46 L120 24 L100 38 Z" fill="${inner}"/>`;
  const head = (fur) => `<ellipse cx="80" cy="72" rx="49" ry="41" fill="${fur}" stroke="${ink}" stroke-opacity=".3" stroke-width="1.5"/>`;
  const cheeks = `<circle cx="50" cy="85" r="7" fill="#ff8fa3" opacity=".45"/><circle cx="110" cy="85" r="7" fill="#ff8fa3" opacity=".45"/>`;
  const nose = `<path d="M75 78 L85 78 L80 84 Z" fill="#ff7f97"/>`;
  const mouth = `<path d="M80 84 Q76 92 70 89 M80 84 Q84 92 90 89" stroke="${ink}" stroke-width="2.2" fill="none" stroke-linecap="round"/>`;
  const whiskers = `<path d="M38 80 L14 75 M38 87 L14 90 M122 80 L146 75 M122 87 L146 90" stroke="${ink}" stroke-opacity=".55" stroke-width="1.6" stroke-linecap="round"/>`;
  const wrap = (inner) => `<svg viewBox="0 0 160 128" aria-hidden="true">${inner}</svg>`;

  const sleepy = wrap(`
    ${ears("#efe2d1", "#f7b8c4")}
    ${head("#efe2d1")}
    <path d="M70 36 q2 8 0 14 M80 33 v17 M90 36 q-2 8 0 14" stroke="#c49a74" stroke-width="3.2" fill="none" stroke-linecap="round"/>
    <path d="M54 69 q9 7 18 0 M88 69 q9 7 18 0" stroke="${ink}" stroke-width="3" fill="none" stroke-linecap="round"/>
    ${cheeks}${nose}${mouth}${whiskers}
    <text x="128" y="34" font-family="system-ui, sans-serif" font-weight="900" font-size="15" fill="#2f9e4a">z</text>
    <text x="139" y="20" font-family="system-ui, sans-serif" font-weight="900" font-size="20" fill="#2f9e4a">Z</text>`);

  const cool = wrap(`
    ${ears("#f4a04f", "#ffc9a3")}
    ${head("#f4a04f")}
    <path d="M68 35 q3 8 0 14 M80 32 v17 M92 35 q-3 8 0 14" stroke="#d7782a" stroke-width="3.4" fill="none" stroke-linecap="round"/>
    <path d="M36 70 q8 2 12 -2 M124 70 q-8 2 -12 -2" stroke="#d7782a" stroke-width="3" fill="none" stroke-linecap="round"/>
    <rect x="47" y="58" width="29" height="18" rx="6" fill="#171021"/>
    <rect x="84" y="58" width="29" height="18" rx="6" fill="#171021"/>
    <path d="M76 64 h8" stroke="#171021" stroke-width="3.2"/>
    <path d="M52 62 l7 0 M89 62 l7 0" stroke="#fff" stroke-opacity=".7" stroke-width="2.2" stroke-linecap="round"/>
    ${cheeks}${nose}
    <path d="M80 84 Q76 92 70 89 M80 84 Q86 93 94 86" stroke="${ink}" stroke-width="2.2" fill="none" stroke-linecap="round"/>
    <path d="M84 88 q3 9 9 4 q-1 -5 -3 -6 z" fill="#ff6b81"/>
    ${whiskers}`);

  const lucky = wrap(`
    ${ears("#fffaf2", "#f7b8c4")}
    <path d="M36 56 L34 14 L50 26 Q44 44 36 56 Z" fill="#f4a04f"/>
    ${head("#fffaf2")}
    <ellipse cx="54" cy="52" rx="15" ry="11" fill="#f4a04f" opacity=".9"/>
    <path d="M55 72 q8 -9 16 0 M89 72 q8 -9 16 0" stroke="${ink}" stroke-width="3" fill="none" stroke-linecap="round"/>
    ${cheeks}${nose}
    <path d="M80 84 Q76 93 69 89 M80 84 Q84 93 91 89" stroke="${ink}" stroke-width="2.2" fill="none" stroke-linecap="round"/>
    ${whiskers}
    <path d="M131 64 Q136 40 137 26" stroke="#cbbfb3" stroke-width="17" stroke-linecap="round" fill="none"/>
    <path d="M131 64 Q136 40 137 26" stroke="#fffaf2" stroke-width="14" stroke-linecap="round" fill="none"/>
    <ellipse cx="137" cy="22" rx="11" ry="12" fill="#fffaf2" stroke="${ink}" stroke-opacity=".3" stroke-width="1.5"/>
    <path d="M131 18 v6 M137 16 v7 M143 18 v6" stroke="${ink}" stroke-opacity=".45" stroke-width="1.6" stroke-linecap="round"/>
    <path d="M42 104 Q80 122 118 104" stroke="#e23b3b" stroke-width="8" fill="none" stroke-linecap="round"/>
    <circle cx="80" cy="115" r="8" fill="#f5b72f" stroke="#c98a12" stroke-width="1.6"/>
    <path d="M74 115 h12" stroke="#9a6508" stroke-width="1.6"/>
    <circle cx="22" cy="108" r="13" fill="#f5b72f" stroke="#c98a12" stroke-width="2"/>
    <circle cx="22" cy="108" r="8.5" fill="none" stroke="#c98a12" stroke-width="1.4"/>
    <text x="22" y="113" text-anchor="middle" font-family="system-ui, sans-serif" font-weight="900" font-size="13" fill="#9a6508">₫</text>`);

  return {
    back,
    front: { 1: sleepy, 2: cool, 3: lucky },
    names: { 1: "Mèo Ngủ Gật", 2: "Mèo Lầy Lội", 3: "Mèo Thần Tài" },
  };
})();
