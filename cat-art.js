// Art mèo cho bộ bài chế độ Drinking: mèo chibi vẽ tay, viền nâu, tô kiểu sáp màu.
window.CAT_ART = (() => {
  const OUT = "#6b3f2a";
  const line = (w = 5) => `stroke="${OUT}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"`;

  const filters = (id, seed) => `
    <filter id="hand${id}" x="-8%" y="-8%" width="116%" height="116%">
      <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="${seed}" result="warp"/>
      <feDisplacementMap in="SourceGraphic" in2="warp" scale="5" xChannelSelector="R" yChannelSelector="G" result="wob"/>
      <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="1" seed="${seed + 7}" result="grain"/>
      <feColorMatrix in="grain" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -0.85 1.3" result="ga"/>
      <feComposite in="wob" in2="ga" operator="in"/>
    </filter>
    <filter id="wash${id}" x="-10%" y="-10%" width="120%" height="120%">
      <feTurbulence type="fractalNoise" baseFrequency="0.02" numOctaves="3" seed="${seed + 3}" result="w"/>
      <feDisplacementMap in="SourceGraphic" in2="w" scale="12" xChannelSelector="R" yChannelSelector="G" result="d"/>
      <feTurbulence type="fractalNoise" baseFrequency="0.7" numOctaves="2" seed="${seed + 5}" result="g"/>
      <feColorMatrix in="g" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -0.7 1.15" result="ga"/>
      <feComposite in="d" in2="ga" operator="in"/>
    </filter>`;

  const backdrop = (id, bg) => `
    <g filter="url(#wash${id})">
      <rect x="24" y="20" width="152" height="150" rx="6" fill="${bg}"/>
      <circle cx="60" cy="140" r="26" fill="#fff" opacity=".28"/>
      <circle cx="150" cy="52" r="20" fill="#fff" opacity=".22"/>
      <circle cx="128" cy="150" r="16" fill="#fff" opacity=".18"/>
    </g>`;

  const bigEye = (cx, iris) => `
    <ellipse cx="${cx}" cy="95" rx="11" ry="12" fill="#3a2016"/>
    <path d="M${cx - 10} 98 a10 9 0 0 0 20 0 a10 5 0 0 1 -20 0 Z" fill="${iris}"/>
    <circle cx="${cx - 4}" cy="90" r="4.2" fill="#fff"/>
    <circle cx="${cx + 4.5}" cy="100" r="1.8" fill="#fff"/>`;

  const face = (eyes, extra = "") => `
    ${eyes}
    <ellipse cx="68" cy="108" rx="8" ry="5" fill="#f3a3a8" opacity=".6"/>
    <ellipse cx="132" cy="108" rx="8" ry="5" fill="#f3a3a8" opacity=".6"/>
    <path d="M96 106 L104 106 L100 110.5 Z" fill="#8a4a3a"/>
    <path d="M100 110 q-3 5 -7.5 3 M100 110 q3 5 7.5 3" fill="none" ${line(2.4)}/>
    <path d="M58 104 l-15 -3 M58 110 l-15 2" fill="none" ${line(2.2)}/>
    ${extra}`;

  const cat = ({ id, seed, bg, fur, belly, ear, markings = "", eyes, faceExtra = "", behind = "", front = "", top = "" }) => `
    <svg viewBox="0 0 200 190" aria-hidden="true">
      <defs>${filters(id, seed)}</defs>
      ${backdrop(id, bg)}
      <g filter="url(#hand${id})">
        ${behind}
        <path d="M70 160 Q40 168 38 146 Q38 132 52 138" fill="none" ${line(13)}/>
        <path d="M70 160 Q40 168 38 146 Q38 132 52 138" fill="none" stroke="${fur}" stroke-width="7" stroke-linecap="round"/>
        <path d="M66 158 Q62 126 82 118 L118 118 Q138 126 134 158 Q132 174 100 174 Q68 174 66 158 Z" fill="${fur}" ${line()}/>
        <path d="M84 166 Q80 138 100 132 Q120 138 116 166 Z" fill="${belly}"/>
        <ellipse cx="84" cy="172" rx="12" ry="6.5" fill="${fur}" ${line(4)}/>
        <ellipse cx="116" cy="172" rx="12" ry="6.5" fill="${fur}" ${line(4)}/>
        <path d="M56 76 Q48 40 66 32 Q82 40 88 58 Z" fill="${fur}" ${line()}/>
        <path d="M144 76 Q152 40 134 32 Q118 40 112 58 Z" fill="${fur}" ${line()}/>
        <path d="M62 66 Q58 46 67 41 Q76 47 79 58 Z" fill="${ear}"/>
        <path d="M138 66 Q142 46 133 41 Q124 47 121 58 Z" fill="${ear}"/>
        <path d="M46 94 Q44 54 100 50 Q156 54 154 94 Q154 130 100 132 Q46 130 46 94 Z" fill="${fur}" ${line()}/>
        ${markings}
        ${face(eyes, faceExtra)}
        ${front}
        ${top}
      </g>
    </svg>`;

  const sleepy = cat({
    id: 1, seed: 4, bg: "#bfe8cf", fur: "#f4efe8", belly: "#ffffff", ear: "#f2b9bd",
    markings: `
      <path d="M70 56 Q100 44 130 56 Q118 72 100 70 Q82 72 70 56 Z" fill="#b9aca7" opacity=".75"/>
      <path d="M56 76 Q48 40 66 32 Q74 36 80 46 Q64 52 56 76 Z" fill="#b9aca7" opacity=".7"/>
      <path d="M144 76 Q152 40 134 32 Q126 36 120 46 Q136 52 144 76 Z" fill="#b9aca7" opacity=".7"/>`,
    eyes: `<path d="M70 96 q10 8 20 0 M110 96 q10 8 20 0" fill="none" ${line(3.4)}/>`,
    faceExtra: `
      <circle cx="108" cy="112" r="5.5" fill="#d7f1ff" stroke="#8cc9e6" stroke-width="1.6"/>
      <circle cx="106.5" cy="110.5" r="1.4" fill="#fff"/>`,
    front: `
      <ellipse cx="88" cy="140" rx="9" ry="7" fill="#f4efe8" ${line(3.5)}/>
      <ellipse cx="112" cy="140" rx="9" ry="7" fill="#f4efe8" ${line(3.5)}/>`,
    top: `
      <path d="M60 62 Q70 24 112 26 Q148 30 162 62 Q130 52 100 54 Q76 54 60 62 Z" fill="#7cc68a" ${line(4.5)}/>
      <path d="M78 46 Q86 36 98 34 M110 34 Q124 36 134 44" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="3" stroke-linecap="round"/>
      <path d="M112 26 Q150 10 168 30" fill="none" ${line(10)}/>
      <path d="M112 26 Q150 10 168 30" fill="none" stroke="#7cc68a" stroke-width="5" stroke-linecap="round"/>
      <circle cx="170" cy="34" r="8" fill="#ffffff" ${line(3.5)}/>
      <path d="M60 62 Q100 50 162 62" fill="none" stroke="#ffffff" stroke-width="5" stroke-linecap="round"/>
      <text x="150" y="88" font-family="system-ui, sans-serif" font-weight="900" font-size="14" fill="${OUT}">z</text>
      <text x="160" y="76" font-family="system-ui, sans-serif" font-weight="900" font-size="18" fill="${OUT}">Z</text>`,
  });

  const teary = cat({
    id: 2, seed: 11, bg: "#ddd0fb", fur: "#f6c894", belly: "#fff4e4", ear: "#f2b0a8",
    markings: `
      <path d="M86 56 q2 10 0 16 M100 53 v18 M114 56 q-2 10 0 16" fill="none" stroke="#d98b4c" stroke-width="4.5" stroke-linecap="round"/>
      <path d="M48 92 q8 0 12 -4 M152 92 q-8 0 -12 -4" fill="none" stroke="#d98b4c" stroke-width="4" stroke-linecap="round"/>
      <path d="M72 128 q-4 8 0 16 M128 128 q4 8 0 16" fill="none" stroke="#d98b4c" stroke-width="4" stroke-linecap="round"/>`,
    eyes: `${bigEye(80, "#79b9ea")}${bigEye(120, "#79b9ea")}
      <path d="M70 107 q-3 7 0 11 q4 -3 1 -11 Z" fill="#bfe3fb" stroke="#79b9ea" stroke-width="1.5"/>
      <path d="M130 107 q3 7 0 11 q-4 -3 -1 -11 Z" fill="#bfe3fb" stroke="#79b9ea" stroke-width="1.5"/>`,
    front: `
      <path d="M90 128 L110 128 L107 150 L93 150 Z" fill="#fffdf6" ${line(3.5)}/>
      <path d="M92 136 L108 136 L107 150 L93 150 Z" fill="#f4b54a" opacity=".85"/>
      <ellipse cx="86" cy="146" rx="9" ry="7" fill="#f6c894" ${line(3.5)}/>
      <ellipse cx="114" cy="146" rx="9" ry="7" fill="#f6c894" ${line(3.5)}/>`,
  });

  const lucky = cat({
    id: 3, seed: 19, bg: "#fde3a1", fur: "#fffaf3", belly: "#ffffff", ear: "#f2b9bd",
    markings: `
      <path d="M48 86 Q46 56 74 50 Q86 62 78 76 Q62 74 48 86 Z" fill="#f3a35c" opacity=".9"/>
      <path d="M122 52 Q146 54 150 76 Q138 70 128 72 Z" fill="#6e554b" opacity=".85"/>
      <path d="M56 76 Q48 40 66 32 Q80 40 86 56 Q70 56 56 76 Z" fill="#f3a35c" opacity=".9"/>`,
    eyes: `<path d="M70 99 q10 -10 20 0 M110 99 q10 -10 20 0" fill="none" ${line(3.6)}/>`,
    front: `
      <path d="M130 136 Q158 124 166 96" fill="none" ${line(16)}/>
      <path d="M130 136 Q158 124 166 96" fill="none" stroke="#fffaf3" stroke-width="10" stroke-linecap="round"/>
      <ellipse cx="167" cy="86" rx="12" ry="13" fill="#fffaf3" ${line(4)}/>
      <path d="M162 82 v6 M168 80 v7 M174 82 v6" fill="none" stroke="#e7a0a5" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M70 124 Q100 140 130 124" fill="none" stroke="#e0473e" stroke-width="8" stroke-linecap="round"/>
      <circle cx="100" cy="136" r="7.5" fill="#f5c043" ${line(3)}/>
      <circle cx="78" cy="150" r="14" fill="#f5c043" ${line(3.5)}/>
      <circle cx="78" cy="150" r="8.5" fill="none" stroke="#b9821b" stroke-width="2"/>
      <text x="78" y="155" text-anchor="middle" font-family="system-ui, sans-serif" font-weight="900" font-size="13" fill="#8a5a0c">₫</text>
      <ellipse cx="66" cy="152" rx="8" ry="7" fill="#fffaf3" ${line(3.5)}/>`,
    top: `
      <path d="M40 40 l4 -9 l4 9 l9 4 l-9 4 l-4 9 l-4 -9 l-9 -4 Z" fill="#fff6c9" stroke="#e5a521" stroke-width="2"/>
      <path d="M164 128 l3 -6 l3 6 l6 3 l-6 3 l-3 6 l-3 -6 l-6 -3 Z" fill="#fff6c9" stroke="#e5a521" stroke-width="2"/>`,
  });

  const back = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 250 350">
    <defs>
      <radialGradient id="bg" cx=".5" cy=".46" r=".75">
        <stop offset="0" stop-color="#4b2f88"/><stop offset="1" stop-color="#1b1331"/>
      </radialGradient>
      <pattern id="paws" width="46" height="46" patternUnits="userSpaceOnUse" patternTransform="rotate(-18)">
        <g fill="#fff" opacity=".08" transform="translate(23 23) scale(.75)">
          <ellipse cx="0" cy="6" rx="8" ry="7"/><circle cx="-9" cy="-4" r="3.6"/>
          <circle cx="-3.2" cy="-9.5" r="3.6"/><circle cx="3.2" cy="-9.5" r="3.6"/><circle cx="9" cy="-4" r="3.6"/>
        </g>
      </pattern>
      <filter id="hb"><feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves="2" seed="5" result="w"/>
        <feDisplacementMap in="SourceGraphic" in2="w" scale="4" xChannelSelector="R" yChannelSelector="G"/></filter>
    </defs>
    <rect width="250" height="350" rx="18" fill="url(#bg)"/>
    <rect width="250" height="350" rx="18" fill="url(#paws)"/>
    <rect x="11" y="11" width="228" height="328" rx="12" fill="none" stroke="#f5b72f" stroke-width="2.5"/>
    <rect x="17" y="17" width="216" height="316" rx="9" fill="none" stroke="#f5b72f" stroke-opacity=".35"/>
    <circle cx="125" cy="165" r="72" fill="#fbe7b0" stroke="#f5b72f" stroke-width="3"/>
    <g filter="url(#hb)" stroke="${OUT}" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round">
      <path d="M84 160 Q76 120 94 112 Q108 120 112 136 Z" fill="#fffaf3"/>
      <path d="M166 160 Q174 120 156 112 Q142 120 138 136 Z" fill="#fffaf3"/>
      <path d="M76 176 Q74 132 125 128 Q176 132 174 176 Q174 210 125 212 Q76 210 76 176 Z" fill="#fffaf3"/>
      <ellipse cx="106" cy="174" rx="9" ry="10" fill="#3a2016" stroke="none"/>
      <ellipse cx="144" cy="174" rx="9" ry="10" fill="#3a2016" stroke="none"/>
      <path d="M121 188 h8 l-4 4 z" fill="#8a4a3a" stroke="none"/>
      <path d="M125 191 q-3 5 -7 3 M125 191 q3 5 7 3" fill="none" stroke-width="2.4"/>
    </g>
    <circle cx="102" cy="170" r="3.5" fill="#fff"/><circle cx="140" cy="170" r="3.5" fill="#fff"/>
    <ellipse cx="94" cy="188" rx="7" ry="4" fill="#f3a3a8" opacity=".7"/>
    <ellipse cx="156" cy="188" rx="7" ry="4" fill="#f3a3a8" opacity=".7"/>
    <text x="125" y="276" text-anchor="middle" font-family="system-ui, sans-serif" font-size="15" font-weight="800" letter-spacing="5" fill="#f5b72f">MEO MEO</text>
  </svg>`;

  return {
    back,
    front: { 1: sleepy, 2: teary, 3: lucky },
    names: { 1: "Mèo Ngủ Gật", 2: "Mèo Mắt Ướt", 3: "Mèo Thần Tài" },
  };
})();
