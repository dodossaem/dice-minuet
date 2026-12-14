/* 1차시 🎲 주사위 작곡
 * 주사위로 1~7마디 선율 조각을 고르고(8마디는 '도'로 고정), 악보 보기,
 * 반주만 듣기 / 함께 듣기, 저장
 */
import { $, $$, lsSet, toast, playSong, stopAll, diceSVG } from './ui.js'
import { state, EMPTY_CHOICES } from './state.js'
import { buildSong } from './music.js'
import { render as renderStaff } from './notation.js'
import * as Sound from './audio.js'
import { save } from './data.js'
import { openMe } from './me.js'

const rand6 = () => 1 + Math.floor(Math.random() * 6)

function setChoice(i, n) {
  state.choices[i] = n
  lsSet('dsm-choices', state.choices)
}

export function renderCompose() {
  stopAll() // 곡이 바뀌거나 화면을 다시 그리면 이전 연주는 멈춤
  const p = $('#tab-compose')
  const done = state.choices.filter(Boolean).length
  p.innerHTML = `
    <div class="hero">
      <div>
        <h2>🎲 주사위를 굴려 미뉴에트를 만들어요</h2>
        <p>마디마다 미리 만들어 둔 선율 조각 6개 중 하나를 주사위가 골라요. 8마디는 '도'로 끝나도록 정해져 있어요.</p>
      </div>
      <div class="fact"><b>279,936</b><span>가지 곡을 만들 수 있어요<br><small>(6 × 6 × 6 × 6 × 6 × 6 × 6)</small></span></div>
    </div>
    <div class="card">
      <div class="card-head">
        <h3>주사위 판 <span class="pill">${done}/7</span></h3>
        <label class="switch"><input type="checkbox" id="realDice" ${state.realDice ? 'checked' : ''}> 진짜 주사위로 할래요</label>
      </div>
      <div class="dice-row">
        ${state.choices.map((c, i) => `
          <div class="slot ${c ? 'set' : ''}">
            <div class="slot-top">${i + 1}마디</div>
            <button class="dice-btn" type="button" data-bar="${i}" ${state.realDice ? 'disabled' : ''} aria-label="${i + 1}마디 주사위 굴리기">${diceSVG(c)}</button>
            ${state.realDice ? `<div class="pick">${[1, 2, 3, 4, 5, 6].map((n) => `<button type="button" data-bar="${i}" data-n="${n}" class="${c === n ? 'on' : ''}" aria-label="${i + 1}마디 ${n}">${n}</button>`).join('')}</div>` : ''}
          </div>`).join('')}
        <div class="slot fixed"><div class="slot-top">8마디</div><div class="end-note">도<br><small>마침</small></div></div>
      </div>
      <div class="btn-row">
        <button class="btn primary" id="rollAll" type="button" ${state.realDice ? 'disabled' : ''}>🎲 한 번에 모두 굴리기</button>
        <button class="btn ghost" id="clearDice" type="button">처음부터</button>
      </div>
    </div>
    <div class="card">
      <div class="card-head"><h3>🎼 내 미뉴에트 악보</h3><span class="muted small">다장조 · 3/4박자</span></div>
      <div id="staff" class="staff"></div>
      <div class="btn-row">
        <button class="btn primary" id="playBoth" type="button">▶ 함께 듣기 (반주 + 선율)</button>
        <button class="btn" id="playAcc" type="button">🎹 반주만 듣기</button>
        <button class="btn save" id="saveMinuet" type="button" ${done < 7 ? 'disabled' : ''}>💾 내 미뉴에트 저장</button>
      </div>
      <p class="tip">💡 반주만 먼저 들어 보세요. 4마디와 8마디 중 어디가 더 '끝난' 느낌인가요?</p>
    </div>`

  const staff = $('#staff')
  const draw = (active, dim) => renderStaff(staff, state.choices, { activeBar: active, dimMelody: dim })
  draw(null, false)

  let rolling = false
  const roll = (i) =>
    new Promise((res) => {
      const btn = $(`.dice-btn[data-bar="${i}"]`, p)
      let k = 0
      const t = setInterval(() => {
        btn.innerHTML = diceSVG(rand6(), 'spin')
        if (k++ % 2 === 0) Sound.click()
        if (k > 8) {
          clearInterval(t)
          setChoice(i, rand6())
          btn.innerHTML = diceSVG(state.choices[i])
          res()
        }
      }, 55)
    })
  const rollThen = async (bars) => {
    if (rolling) return
    rolling = true
    for (const i of bars) await roll(i)
    rolling = false
    renderCompose()
  }

  $$('.dice-btn', p).forEach((b) => { b.onclick = () => rollThen([+b.dataset.bar]) })
  $$('.pick button', p).forEach((b) => {
    b.onclick = () => { setChoice(+b.dataset.bar, +b.dataset.n); renderCompose() }
  })
  $('#realDice').onchange = (e) => { state.realDice = e.target.checked; renderCompose() }
  $('#rollAll').onclick = () => rollThen([0, 1, 2, 3, 4, 5, 6])
  $('#clearDice').onclick = () => {
    if (rolling) return
    state.choices = EMPTY_CHOICES()
    lsSet('dsm-choices', state.choices)
    renderCompose()
  }

  const go = (btn, accOnly) => {
    draw(null, accOnly)
    playSong(buildSong(state.choices, {}, { melody: !accOnly, acc: true }), btn, {
      onBar: (b) => draw(b, accOnly),
      onEnd: () => draw(null, false),
    })
  }
  $('#playBoth').onclick = (e) => go(e.currentTarget, false)
  $('#playAcc').onclick = (e) => go(e.currentTarget, true)

  $('#saveMinuet').onclick = async () => {
    if (!state.me) { openMe(); return }
    if (!(await save('minuets', { choices: state.choices.slice() }))) return
    toast('💾 저장했어요! 2차시와 3차시에서 이 미뉴에트를 써요.')
  }
}
