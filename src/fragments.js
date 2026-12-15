/* 🧩 마디 조각표 (참고 화면): 1~7마디 × 주사위 1~6의 선율 조각 42개
 * 차시 활동·저장과 관계없이 언제든 열어 볼 수 있음. 마디별 화음표는 1차시 ② 규칙 확인에서도 씀.
 */
import { $, $$, stopAll, diceSVG } from './ui.js'
import { state } from './state.js'
import { CHORDS, buildFragment } from './music.js'
import { renderFragment } from './notation.js'
import * as Sound from './audio.js'

const CADENCE = { 3: '반종지', 7: '완전종지, 도 고정' }

/** 마디별 화음표 (1~4마디 | 5~8마디). 칸마다 data-bar가 있어 연주 중인 마디를 칠할 수 있음 */
export function chordTableHTML() {
  const cell = (c, i) => `
    <div class="chord-cell" data-bar="${i}"><span class="muted small">${i + 1}마디</span><b>${c}</b>${CADENCE[i] ? `<span class="chord-note">${CADENCE[i]}</span>` : ''}</div>`
  return `<div class="chord-grid">${CHORDS.slice(0, 4).map((c, i) => cell(c, i)).join('')}<div class="chord-sep" aria-hidden="true">|</div>${CHORDS.slice(4).map((c, i) => cell(c, i + 4)).join('')}</div>`
}

export function renderFragments() {
  const p = $('#tab-frags')
  const head = CHORDS.slice(0, 7).map((c, i) => `<th scope="col">${i + 1}마디 <span class="chord-sym-inline">${c}</span></th>`).join('')
  const rows = [1, 2, 3, 4, 5, 6].map((n) => `<tr>
      <th scope="row" class="frag-die">${diceSVG(n, 'mini')}<span class="sr-only">주사위 ${n}</span></th>
      ${[0, 1, 2, 3, 4, 5, 6].map((bar) => {
        const mine = state.choices[bar] === n
        return `<td><button type="button" class="frag-cell ${mine ? 'mine' : ''}" data-bar="${bar}" data-n="${n}"
          aria-label="${bar + 1}마디 주사위 ${n} 조각 듣기${mine ? ' (내가 고른 조각)' : ''}"><div class="frag"></div>${mine ? '<span class="mine-tag">내 조각</span>' : ''}</button></td>`
      }).join('')}
    </tr>`).join('')
  p.innerHTML = `
    <div class="card">
      <h2>🎼 마디별 화음표</h2>
      <p class="keyline">선율 조각은 달라도, 마디마다 화음은 정해져 있어요.</p>
      ${chordTableHTML()}
    </div>
    <div class="card">
      <h2>🧩 마디 조각표: 42개의 선율 조각</h2>
      <p>1~7마디마다 주사위 눈 1~6에 해당하는 조각이 있어요. 칸을 누르면 <b>반주와 함께</b> 그 조각만 들려요. <span class="mine-tag">내 조각</span>은 내 주사위가 고른 조각이에요. (8마디는 '도'로 고정 🔒)</p>
      <p class="tip">💡 같은 마디의 조각들을 비교해 들어 보세요. 선율은 달라도 반주(화음)는 같아요.</p>
      <div class="frag-wrap"><table class="frag-table">
        <thead><tr><th scope="col"><span class="sr-only">주사위 눈</span></th>${head}</tr></thead>
        <tbody>${rows}</tbody>
      </table></div>
    </div>`

  let playing = null
  $$('.frag-cell', p).forEach((cell) => {
    renderFragment($('.frag', cell), +cell.dataset.bar, +cell.dataset.n)
    cell.onclick = () => {
      const again = playing === cell
      stopAll()
      $$('.frag-cell.playing', p).forEach((c) => c.classList.remove('playing'))
      if (again) { playing = null; return } // 같은 칸을 다시 누르면 멈춤
      playing = cell
      cell.classList.add('playing')
      Sound.play(buildFragment(+cell.dataset.bar, +cell.dataset.n, {}), {
        onEnd: () => {
          cell.classList.remove('playing')
          if (playing === cell) playing = null
        },
      })
    }
  })
}
