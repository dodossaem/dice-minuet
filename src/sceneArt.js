/* 3차시 장면 카드 그림 (외부 이미지 없이 SVG로 직접 그림)
 * 단순하고 귀여운 평면 그림, 장면마다 배경색이 다름. 크기: 160 × 110
 */
import { sceneOf } from './labels.js'

const W = 160
const H = 110

// 작은 그림 조각들
const note8 = (x, y, c) => `<g fill="${c}"><ellipse cx="${x}" cy="${y}" rx="3.4" ry="2.5" transform="rotate(-20 ${x} ${y})"/><rect x="${x + 2.2}" y="${y - 13}" width="1.5" height="13"/><path d="M${x + 3.7} ${y - 13} q5 3 3 8" stroke="${c}" stroke-width="1.5" fill="none"/></g>`
const star = (x, y, r, c) => {
  const p = []
  for (let i = 0; i < 10; i++) {
    const a = (Math.PI / 5) * i - Math.PI / 2
    const rr = i % 2 ? r * 0.45 : r
    p.push(`${(x + rr * Math.cos(a)).toFixed(1)},${(y + rr * Math.sin(a)).toFixed(1)}`)
  }
  return `<polygon points="${p.join(' ')}" fill="${c}"/>`
}
const dot = (x, y, r, c) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`
const pine = (x, base, h, c, snow) => `<g>
  <rect x="${x - 2.5}" y="${base - 8}" width="5" height="8" fill="#8d6e63"/>
  <polygon points="${x},${base - h} ${x - h * 0.42},${base - 8} ${x + h * 0.42},${base - 8}" fill="${c}"/>
  <polygon points="${x},${base - h * 1.25} ${x - h * 0.3},${base - h * 0.5} ${x + h * 0.3},${base - h * 0.5}" fill="${c}"/>
  ${snow ? `<polygon points="${x},${base - h * 1.25} ${x - h * 0.13},${base - h * 0.92} ${x + h * 0.13},${base - h * 0.92}" fill="#fff"/>` : ''}
</g>`
// 사람 (머리·몸) 아주 단순하게
const kid = (x, y, body, skin = '#ffd6b0', hair = '#4e342e') =>
  `<g><rect x="${x - 5}" y="${y}" width="10" height="15" rx="4" fill="${body}"/>${dot(x, y - 5, 5.5, skin)}<path d="M${x - 5.5} ${y - 6} a5.5 5.5 0 0 1 11 0 z" fill="${hair}"/></g>`

const ART = {
  // 오르골 속 작은 인형의 춤
  musicbox: () => `
    <rect width="${W}" height="${H}" fill="#fde2ea"/>
    ${note8(28, 34, '#e76f99')}${note8(128, 26, '#b388eb')}${note8(140, 58, '#e76f99')}
    ${star(20, 70, 4, '#ffd166')}${star(118, 46, 3, '#ffd166')}
    <polygon points="44,68 116,68 124,40 52,40" fill="#d7a77a"/>
    <polygon points="50,64 112,64 118,45 56,45" fill="#f7d6e0"/>
    <rect x="40" y="68" width="80" height="32" rx="5" fill="#b9835a"/>
    <rect x="40" y="68" width="80" height="7" fill="#9c6b45"/>
    <circle cx="80" cy="88" r="4" fill="#ffd166"/>
    <ellipse cx="80" cy="66" rx="17" ry="4" fill="#f4b6c8"/>
    <rect x="79.2" y="52" width="1.6" height="13" fill="#ffd6b0"/>
    <path d="M66 54 Q80 42 94 54 Q80 58 66 54z" fill="#ff8fab"/>
    <rect x="76.5" y="36" width="7" height="13" rx="3.5" fill="#ff8fab"/>
    <path d="M77 39 Q69 31 73 24" stroke="#ffd6b0" stroke-width="2" fill="none" stroke-linecap="round"/>
    <path d="M83 39 Q91 31 87 24" stroke="#ffd6b0" stroke-width="2" fill="none" stroke-linecap="round"/>
    ${dot(80, 30, 5, '#ffd6b0')}${dot(80, 24.5, 2.6, '#6d4c41')}
    <path d="M60 30 q-6 4 -2 10" stroke="#e76f99" stroke-width="1.4" fill="none" stroke-dasharray="2 2"/>
    <path d="M100 30 q6 4 2 10" stroke="#e76f99" stroke-width="1.4" fill="none" stroke-dasharray="2 2"/>`,

  // 비 오는 날 친구와 헤어지는 길
  rainbye: () => `
    <rect width="${W}" height="${H}" fill="#c9d6e8"/>
    <rect y="86" width="${W}" height="24" fill="#9fb3c8"/>
    <ellipse cx="80" cy="96" rx="22" ry="4" fill="#b8c9dc"/>
    ${[12, 30, 50, 70, 92, 112, 132, 150].map((x, i) => `<line x1="${x}" y1="${6 + (i % 3) * 8}" x2="${x - 4}" y2="${18 + (i % 3) * 8}" stroke="#7d93b2" stroke-width="1.6" stroke-linecap="round"/>`).join('')}
    ${[20, 58, 100, 140].map((x, i) => `<line x1="${x}" y1="${40 + (i % 2) * 10}" x2="${x - 4}" y2="${52 + (i % 2) * 10}" stroke="#7d93b2" stroke-width="1.6" stroke-linecap="round"/>`).join('')}
    <path d="M22 48 a20 14 0 0 1 40 0 z" fill="#ef6f6c"/><line x1="42" y1="48" x2="42" y2="62" stroke="#555" stroke-width="1.6"/>
    ${kid(42, 64, '#5c7cfa')}<rect x="38" y="78" width="3" height="9" fill="#37474f"/><rect x="43" y="78" width="3" height="9" fill="#37474f"/>
    <path d="M98 48 a20 14 0 0 1 40 0 z" fill="#ffd166"/><line x1="118" y1="48" x2="118" y2="62" stroke="#555" stroke-width="1.6"/>
    ${kid(118, 64, '#63c7a6', '#ffd6b0', '#212121')}<rect x="114" y="78" width="3" height="9" fill="#37474f"/><rect x="119" y="78" width="3" height="9" fill="#37474f"/>
    <path d="M50 66 l9 -6" stroke="#ffd6b0" stroke-width="2.4" stroke-linecap="round"/>
    <path d="M110 66 l-9 -6" stroke="#ffd6b0" stroke-width="2.4" stroke-linecap="round"/>
    <path d="M70 80 l-6 0 M96 80 l6 0" stroke="#7d93b2" stroke-width="1.5" stroke-linecap="round"/>`,

  // 화려한 궁전 무도회
  ball: () => `
    <rect width="${W}" height="${H}" fill="#4b3a8c"/>
    ${[0, 1, 2, 3, 4].map((i) => `<path d="M${8 + i * 36} 110 V40 a10 10 0 0 1 20 0 V110" fill="#5b49a3"/>`).join('')}
    <rect y="92" width="${W}" height="18" fill="#e9c46a"/>
    ${[0, 1, 2, 3, 4, 5, 6, 7].map((i) => `<rect x="${i * 20}" y="92" width="10" height="18" fill="#d4a944"/>`).join('')}
    <line x1="80" y1="0" x2="80" y2="12" stroke="#ffd166" stroke-width="1.5"/>
    <path d="M60 14 Q80 30 100 14 Z" fill="#ffd166"/>
    ${[62, 71, 80, 89, 98].map((x) => dot(x, 22 - Math.abs(x - 80) / 5, 2.2, '#fff6c2')).join('')}
    ${star(24, 20, 3, '#fff6c2')}${star(140, 24, 3, '#fff6c2')}${star(118, 10, 2.4, '#fff6c2')}
    <path d="M54 92 L66 58 L78 92 Z" fill="#ff8fab"/>
    ${dot(66, 50, 6, '#ffd6b0')}<path d="M60 48 l2 -6 l4 4 l4 -4 l2 6 z" fill="#ffd166"/>
    <rect x="86" y="56" width="12" height="22" rx="4" fill="#264653"/>
    <rect x="87" y="78" width="4" height="14" fill="#1d3640"/><rect x="93" y="78" width="4" height="14" fill="#1d3640"/>
    ${dot(92, 49, 6, '#ffd6b0')}<path d="M86 47 a6 6 0 0 1 12 0 z" fill="#3e2723"/>
    <path d="M71 64 Q79 58 87 62" stroke="#ffd6b0" stroke-width="2.4" fill="none" stroke-linecap="round"/>`,

  // 한밤중 낡은 저택의 복도
  mansion: () => `
    <rect width="${W}" height="${H}" fill="#2b2d42"/>
    <polygon points="0,110 48,72 112,72 160,110" fill="#3d3f5c"/>
    <polygon points="0,0 48,30 48,72 0,110" fill="#34364f"/>
    <polygon points="160,0 112,30 112,72 160,110" fill="#34364f"/>
    <rect x="48" y="30" width="64" height="42" fill="#22243a"/>
    <path d="M68 72 V50 a12 12 0 0 1 24 0 V72 z" fill="#4a4e78"/>
    ${dot(86, 47, 5, '#fff3b0')}${dot(88, 45, 4.4, '#4a4e78')}
    <polygon points="14,40 30,48 30,74 14,70" fill="#5a3e2b"/>
    <polygon points="146,40 130,48 130,74 146,70" fill="#5a3e2b"/>
    <circle cx="27" cy="62" r="1.4" fill="#ffd166"/><circle cx="133" cy="62" r="1.4" fill="#ffd166"/>
    <path d="M114 8 q4 -4 8 0 q4 -4 8 0" stroke="#6b6f9c" stroke-width="1.4" fill="none"/>
    <path d="M30 14 l10 6 M36 12 l2 10" stroke="#6b6f9c" stroke-width="1"/>
    <ellipse cx="80" cy="96" rx="22" ry="7" fill="#ffd166" opacity=".18"/>
    <rect x="76" y="84" width="8" height="12" rx="1.5" fill="#f1faee"/>
    <rect x="70" y="95" width="20" height="3" rx="1.5" fill="#b08968"/>
    <path d="M80 72 q-5 7 0 12 q5 -5 0 -12z" fill="#ffb703"/><path d="M80 77 q-2 3 0 6 q2 -3 0 -6z" fill="#fff3b0"/>`,

  // 늦잠 자서 허둥지둥 등굣길
  latemorning: () => `
    <rect width="${W}" height="${H}" fill="#ffe8a3"/>
    ${dot(136, 20, 11, '#ffb703')}
    <rect y="90" width="${W}" height="20" fill="#f4a261"/>
    <rect x="10" y="40" width="34" height="50" fill="#fff" opacity=".7"/><polygon points="6,42 27,24 48,42" fill="#e76f51"/>
    ${dot(30, 20, 13, '#fff')}${dot(30, 20, 11, '#ef476f')}
    <line x1="30" y1="20" x2="30" y2="12" stroke="#fff" stroke-width="2" stroke-linecap="round"/>
    <line x1="30" y1="20" x2="36" y2="23" stroke="#fff" stroke-width="2" stroke-linecap="round"/>
    ${dot(21, 8, 3, '#ef476f')}${dot(39, 8, 3, '#ef476f')}
    <path d="M14 6 l-4 -3 M46 6 l4 -3 M12 26 l-5 2 M48 26 l5 2" stroke="#ef476f" stroke-width="1.6" stroke-linecap="round"/>
    <g transform="rotate(-12 92 70)">
      <rect x="86" y="58" width="13" height="18" rx="5" fill="#118ab2"/>
      <rect x="96" y="58" width="9" height="13" rx="2" fill="#ef476f"/>
      ${dot(92, 51, 6.5, '#ffd6b0')}<path d="M85.5 50 a6.5 6.5 0 0 1 13 0 l-2 -1 l-2 3 l-2 -3 l-3 3 z" fill="#3e2723"/>
      <rect x="96" y="53" width="9" height="6" rx="2" fill="#e9c46a"/>
    </g>
    <path d="M86 78 l-10 10 M96 78 l10 8" stroke="#073b4c" stroke-width="3.4" stroke-linecap="round"/>
    <path d="M86 64 l-10 -2 M98 64 l6 -6" stroke="#ffd6b0" stroke-width="2.6" stroke-linecap="round"/>
    <path d="M56 58 h14 M52 68 h16 M58 78 h12" stroke="#e76f51" stroke-width="2" stroke-linecap="round"/>
    ${dot(64, 92, 2, '#e76f51')}${dot(72, 96, 1.5, '#e76f51')}`,

  // 별이 쏟아지는 밤 해먹에서 잠들기
  hammock: () => `
    <rect width="${W}" height="${H}" fill="#1d2b53"/>
    ${[[14, 14, 3], [40, 26, 2], [66, 10, 2.6], [96, 20, 2], [122, 34, 2.4], [148, 12, 3], [30, 46, 1.8], [84, 40, 1.8], [140, 50, 2]].map(([x, y, r]) => star(x, y, r, '#fff6c2')).join('')}
    <path d="M100 6 l20 12" stroke="#fff6c2" stroke-width="1.4" stroke-linecap="round"/>${dot(100, 6, 1.6, '#fff')}
    <path d="M58 14 a10 10 0 1 0 10 14 a8 8 0 1 1 -10 -14z" fill="#ffe66d"/>
    <rect y="94" width="${W}" height="16" fill="#18403a"/>
    <rect x="16" y="40" width="7" height="56" fill="#6d4c41"/>${dot(19.5, 36, 16, '#2a9d8f')}
    <rect x="137" y="40" width="7" height="56" fill="#6d4c41"/>${dot(140.5, 36, 16, '#2a9d8f')}
    <path d="M23 60 Q80 96 137 60" stroke="#e9c46a" stroke-width="2" fill="none"/>
    <path d="M26 62 Q80 100 134 62 Q80 86 26 62z" fill="#f4a261"/>
    ${dot(58, 72, 6, '#ffd6b0')}<path d="M55 72 q3 2 6 0" stroke="#3e2723" stroke-width="1.2" fill="none"/>
    <path d="M62 74 Q84 82 108 72 Q86 78 62 74z" fill="#8ecae6"/>
    <text x="70" y="58" fill="#fff6c2" font-size="10" font-weight="700" font-family="sans-serif">z</text>
    <text x="78" y="50" fill="#fff6c2" font-size="8" font-weight="700" font-family="sans-serif">z</text>`,

  // 체육대회 우승 시상식
  award: () => `
    <rect width="${W}" height="${H}" fill="#c9f2dc"/>
    <path d="M0 14 Q40 24 80 14 T160 14" stroke="#adb5bd" stroke-width="1" fill="none"/>
    ${[[10, '#ef476f'], [30, '#ffd166'], [50, '#118ab2'], [70, '#06d6a0'], [90, '#ef476f'], [110, '#ffd166'], [130, '#118ab2'], [150, '#06d6a0']].map(([x, c], i) => `<polygon points="${x - 6},${15 + (i % 2) * 2} ${x + 6},${15 + (i % 2) * 2} ${x},${26 + (i % 2) * 2}" fill="${c}"/>`).join('')}
    <rect y="96" width="${W}" height="14" fill="#8fd694"/>
    <rect x="58" y="66" width="44" height="30" fill="#ffd166"/><text x="80" y="88" text-anchor="middle" font-size="16" font-weight="800" fill="#fff" font-family="sans-serif">1</text>
    <rect x="16" y="78" width="42" height="18" fill="#ced4da"/><text x="37" y="92" text-anchor="middle" font-size="11" font-weight="800" fill="#fff" font-family="sans-serif">2</text>
    <rect x="102" y="82" width="42" height="14" fill="#e3a177"/><text x="123" y="94" text-anchor="middle" font-size="10" font-weight="800" fill="#fff" font-family="sans-serif">3</text>
    ${kid(80, 50, '#ef476f')}
    <path d="M75 54 l-6 -14 M85 54 l6 -14" stroke="#ffd6b0" stroke-width="2.6" stroke-linecap="round"/>
    <path d="M64 30 h16 a8 9 0 0 1 -16 0z" fill="#ffb703" transform="translate(8 -2)"/>
    <rect x="78" y="35" width="4" height="5" fill="#ffb703"/><rect x="74" y="39" width="12" height="3" rx="1" fill="#e09f00"/>
    ${kid(37, 64, '#118ab2', '#ffd6b0', '#212121')}${kid(123, 68, '#06d6a0')}
    ${[[30, 40, '#ef476f'], [128, 42, '#118ab2'], [54, 36, '#06d6a0'], [108, 30, '#ef476f'], [140, 58, '#ffd166']].map(([x, y, c]) => `<rect x="${x}" y="${y}" width="4" height="2.4" fill="${c}" transform="rotate(30 ${x} ${y})"/>`).join('')}`,

  // 눈 내리는 조용한 숲
  snowforest: () => `
    <rect width="${W}" height="${H}" fill="#dceefb"/>
    <path d="M0 84 Q40 74 80 82 T160 78 V110 H0z" fill="#fff"/>
    ${pine(22, 86, 40, '#4f7a6b', true)}${pine(56, 80, 30, '#6a9a8a', true)}${pine(118, 82, 36, '#4f7a6b', true)}${pine(146, 86, 26, '#6a9a8a', true)}
    ${[[10, 12], [34, 30], [52, 8], [74, 24], [92, 10], [104, 40], [130, 18], [150, 34], [84, 52], [40, 58], [140, 60], [66, 44]].map(([x, y], i) => dot(x, y, i % 3 ? 1.8 : 2.6, '#fff')).join('')}
    ${[[74, 100], [82, 96], [90, 100], [98, 96], [106, 100]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="2.2" ry="1.4" fill="#b8d4ea"/>`).join('')}
    <g transform="translate(88 62)"><path d="M0 -6 V6 M-5.2 -3 L5.2 3 M-5.2 3 L5.2 -3" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/></g>
    ${dot(92, 86, 6, '#f1f1f1')}${dot(92, 76, 4.5, '#f1f1f1')}${dot(90.5, 75, 0.8, '#333')}${dot(93.5, 75, 0.8, '#333')}<path d="M92 77 l4 1 l-4 0.6z" fill="#f4a261"/>`,
}

/** 장면 그림 SVG 문자열. 예전 장면 등 그림이 없으면 이모지 */
export function sceneArt(id) {
  const sc = sceneOf(id)
  if (!ART[id]) return `<div class="scene-art emoji" aria-hidden="true">${sc.emoji}</div>`
  return `<svg class="scene-art" viewBox="0 0 ${W} ${H}" role="img" aria-label="${sc.name}" preserveAspectRatio="xMidYMid slice">${ART[id]()}</svg>`
}
