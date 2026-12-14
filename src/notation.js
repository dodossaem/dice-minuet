/* 오선 악보 그리기 (SVG, 외부 라이브러리 없음) */
import { CHORDS, FRAGMENTS } from './music.js'

const NS = 'http://www.w3.org/2000/svg';
const STEP = { 0: 0, 2: 1, 4: 2, 5: 3, 7: 4, 9: 5, 11: 6 };
const LINE = 10;           // 줄 간격
const BAR_W = 150;         // 마디 너비
const LEFT = 56;           // 음자리표 자리

function diatonic(midi) {
  const pc = midi % 12, oct = Math.floor(midi / 12) - 1;
  return oct * 7 + (STEP[pc] !== undefined ? STEP[pc] : STEP[pc - 1]);
}

function el(name, attrs, parent) {
  const e = document.createElementNS(NS, name);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(e);
  return e;
}

// 높은음자리표를 경로로 간단히 그림 (글꼴에 의존하지 않음)
function clef(g, x, bottom) {
  const y = v => bottom - v * LINE;
  el('path', {
    d: `M${x + 9} ${y(-1.2)} C${x + 2} ${y(-1.4)} ${x + 1} ${y(-0.3)} ${x + 7} ${y(-0.2)}
        C${x + 13} ${y(-0.1)} ${x + 12} ${y(-1.2)} ${x + 9} ${y(-1.2)}
        M${x + 9} ${y(-1.2)} L${x + 12} ${y(5.2)}
        C${x + 13} ${y(6)} ${x + 7} ${y(6.2)} ${x + 7} ${y(5)}
        C${x + 7} ${y(4)} ${x + 14} ${y(3.4)} ${x + 14} ${y(2.2)}
        C${x + 14} ${y(0.6)} ${x + 1} ${y(0.6)} ${x + 1} ${y(1.8)}
        C${x + 1} ${y(2.8)} ${x + 12} ${y(3)} ${x + 12} ${y(1.8)}
        C${x + 12} ${y(1.1)} ${x + 7} ${y(1.1)} ${x + 7} ${y(1.6)}`,
    fill: 'none', stroke: 'currentColor', 'stroke-width': 1.6, 'stroke-linecap': 'round'
  }, g);
}

/* choices: 1~7마디 선택(1~6 또는 null)
 * opts: { rows: 2, activeBar, highlightBars:Set, dimMelody, flatsForMinor }
 */
export function render(container, choices, opts) {
  opts = opts || {};
  const rows = opts.rows || 2;
  const perRow = 8 / rows;
  const rowH = 110;
  const width = LEFT + perRow * BAR_W + 10;
  const height = rows * rowH + 10;
  container.innerHTML = '';
  const svg = el('svg', { viewBox: `0 0 ${width} ${height}`, class: 'staff-svg', role: 'img', 'aria-label': '미뉴에트 악보' });
  container.appendChild(svg);

  for (let r = 0; r < rows; r++) {
    const g = el('g', { class: 'staff-row' }, svg);
    const bottom = 30 + r * rowH + 4 * LINE + 20;
    // 마디 강조 배경
    for (let i = 0; i < perRow; i++) {
      const bar = r * perRow + i;
      const x = LEFT + i * BAR_W;
      const bg = el('rect', { x: x + 1, y: bottom - 4 * LINE - 28, width: BAR_W - 2, height: 4 * LINE + 56, rx: 8,
        class: 'bar-bg' + (opts.activeBar === bar ? ' active' : '') + (opts.highlightBars && opts.highlightBars.has(bar) ? ' hl' : '') }, g);
      bg.dataset.bar = bar;
      const num = el('text', { x: x + 8, y: bottom - 4 * LINE - 14, class: 'bar-num' }, g);
      num.textContent = (bar + 1) + '마디 · ' + CHORDS[bar];
    }
    for (let l = 0; l < 5; l++) {
      el('line', { x1: 8, x2: width - 10, y1: bottom - l * LINE, y2: bottom - l * LINE, class: 'staff-line' }, g);
    }
    clef(g, 14, bottom);
    if (r === 0) {
      const ts1 = el('text', { x: 40, y: bottom - 2 * LINE - 2, class: 'timesig' }, g); ts1.textContent = '3';
      const ts2 = el('text', { x: 40, y: bottom - 2, class: 'timesig' }, g); ts2.textContent = '4';
    }
    for (let i = 0; i <= perRow; i++) {
      const x = LEFT + i * BAR_W;
      el('line', { x1: x, x2: x, y1: bottom - 4 * LINE, y2: bottom, class: 'barline' + (r === rows - 1 && i === perRow ? ' final' : '') }, g);
    }
    if (r === rows - 1) {
      const x = LEFT + perRow * BAR_W;
      el('line', { x1: x - 4, x2: x - 4, y1: bottom - 4 * LINE, y2: bottom, class: 'barline' }, g);
    }

    for (let i = 0; i < perRow; i++) {
      const bar = r * perRow + i;
      const pick = bar === 7 ? 1 : choices[bar];
      const x0 = LEFT + i * BAR_W + 18;
      const usable = BAR_W - 30;
      const notesG = el('g', { class: 'notes' + (opts.dimMelody ? ' dim' : '') }, g);
      if (!pick) {
        const q = el('text', { x: LEFT + i * BAR_W + BAR_W / 2, y: bottom - 2 * LINE + 6, class: 'empty-bar' }, notesG);
        q.textContent = '?';
        continue;
      }
      let b = 0;
      FRAGMENTS[bar][pick - 1].forEach(([m, d]) => {
        const x = x0 + (b / 3) * usable + 6;
        drawNote(notesG, x, bottom, m, d);
        b += d;
      });
    }
  }
  return svg;
}

function drawNote(g, x, bottom, midi, dur) {
  const step = diatonic(midi) - diatonic(64); // E4 = 맨 아래 줄
  const y = bottom - step * (LINE / 2);
  // 덧줄
  for (let s = -2; s >= step; s -= 2) el('line', { x1: x - 9, x2: x + 9, y1: bottom - s * LINE / 2, y2: bottom - s * LINE / 2, class: 'ledger' }, g);
  for (let s = 10; s <= step; s += 2) el('line', { x1: x - 9, x2: x + 9, y1: bottom - s * LINE / 2, y2: bottom - s * LINE / 2, class: 'ledger' }, g);
  const hollow = dur >= 2;
  el('ellipse', { cx: x, cy: y, rx: 5.6, ry: 4.2, transform: `rotate(-20 ${x} ${y})`,
    class: hollow ? 'head hollow' : 'head' }, g);
  if (dur === 1.5 || dur === 3) el('circle', { cx: x + 9, cy: y - (step % 2 === 0 ? 2.5 : 0), r: 1.6, class: 'dot' }, g);
  if (dur < 3 || dur === 3) {
    const up = step < 4;
    const sx = up ? x + 5.2 : x - 5.2;
    const sy2 = up ? y - 32 : y + 32;
    el('line', { x1: sx, x2: sx, y1: y, y2: sy2, class: 'stem' }, g);
    if (dur === 0.5) {
      el('path', { d: up ? `M${sx} ${sy2} q8 8 6 18` : `M${sx} ${sy2} q8 -8 6 -18`, class: 'flag' }, g);
    }
  }
}
