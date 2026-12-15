/* 1차시 🎲 주사위 작곡 — 단계형 활동
 * ① 배경 읽기 → ② 규칙 확인(화음의 틀) → ③ 주사위 굴리기 → ④ 듣고 저장하기
 * 마디 조각표는 따로 둔 참고 화면(fragments.js)
 * 저장: minuets { choices(1~7마디 주사위 눈), title, comment } (+ classCode·group·who·ts)
 */
import { $, $$, esc, lsGet, lsSet, toast, playSong, stopAll, dice3D } from './ui.js'
import { historyArt, emptyHTML } from './characters.js'
import { state, EMPTY_CHOICES } from './state.js'
import { buildSong } from './music.js'
import { render as renderStaff } from './notation.js'
import { chordTableHTML } from './fragments.js'
import * as Sound from './audio.js'
import { save } from './data.js'
import { openMe } from './me.js'

const STEPS = ['배경 읽기', '규칙 확인', '주사위 굴리기', '듣고 저장하기']
const rand6 = () => 1 + Math.floor(Math.random() * 6)
const doneCount = () => state.choices.filter(Boolean).length

// 진행 단계와 쓰던 제목·감상은 이 기기에 남겨 두어 탭을 옮기거나 새로 고쳐도 이어서 함
const prog = {
  // 예전 5단계 때 저장된 값(5)도 4단계 안으로 맞춤
  step: Math.min(lsGet('dsm-compose-step', 1), STEPS.length),
  max: Math.min(lsGet('dsm-compose-max', 1), STEPS.length),
  draft: lsGet('dsm-compose-draft', { title: '', comment: '' }),
}
function goStep(n) {
  prog.step = Math.max(1, Math.min(STEPS.length, n))
  prog.max = Math.max(prog.max, prog.step)
  lsSet('dsm-compose-step', prog.step)
  lsSet('dsm-compose-max', prog.max)
  renderCompose()
  window.scrollTo(0, 0)
}
function setChoice(i, n) {
  state.choices[i] = n
  lsSet('dsm-choices', state.choices)
}

/* ---------- 화면 틀: 진행 단계 표시와 이전/다음 ---------- */
function stepperHTML() {
  return `<ol class="stepper" aria-label="1차시 활동 단계">${STEPS.map((name, i) => {
    const n = i + 1
    const cls = n === prog.step ? 'on' : n < prog.step || n <= prog.max ? 'done' : ''
    return `<li><button type="button" class="step ${cls}" data-step="${n}" ${n <= prog.max ? '' : 'disabled'} ${n === prog.step ? 'aria-current="step"' : ''}>
      <span class="step-num">${n}</span><span class="step-name">${name}</span></button></li>`
  }).join('')}</ol>`
}
function navHTML(nextOk = true, nextHint = '') {
  const last = prog.step === STEPS.length
  return `<div class="step-nav">
    ${prog.step > 1 ? '<button class="btn ghost" id="stepPrev" type="button">← 이전</button>' : '<span></span>'}
    ${last ? '' : `<span class="step-next">${nextHint ? `<span class="lock-note">🔒 ${nextHint}</span>` : ''}
      <button class="btn primary" id="stepNext" type="button" ${nextOk ? '' : 'disabled'}>다음: ${STEPS[prog.step]} →</button></span>`}
  </div>`
}

/* ---------- ① 배경 읽기 ---------- */
function step1() {
  // 원래 놀이와 우리 활동을 돗자리 카드 두 장으로 비교 (큰 숫자)
  const fact = (label, num, unit, note = '') => `<div class="cmp-fact"><dt>${label}</dt><dd><b>${num}</b>${unit}${note ? `<small>${note}</small>` : ''}</dd></div>`
  return `
    <div class="card story">
      <div class="story-top">
        ${historyArt()}
        <div class="story-text">
          <h2>230년 전의 자동 작곡기</h2>
          <p>18세기 유럽에서는 미리 만들어 둔 마디들을 <b>주사위로 골라 이어 붙여</b> 곡을 만드는 <b>'음악 주사위 놀이'</b>가 유행했어요.</p>
          <p>모차르트 작품으로 전해지는 「음악 주사위 놀이」(K.516f)는 <b>1792년</b>에 출판되었어요.</p>
          <p class="keyline">선율은 우연이 정하고, 화음과 형식은 작곡가가 정해 두었다!</p>
        </div>
      </div>
    </div>
    <div class="compare">
      <div class="card cmp old"><h3>원래 놀이</h3><dl>
        ${fact('주사위', 2, '개', '눈의 합 2~12')}${fact('마디마다 고를 수 있는 조각', 11, '가지')}${fact('곡의 길이', 16, '마디')}</dl></div>
      <div class="card cmp new"><h3>우리 활동</h3><dl>
        ${fact('주사위', 1, '개', '눈 1~6')}${fact('마디마다 고를 수 있는 조각', 6, '가지')}${fact('곡의 길이', 8, '마디', "1~7마디는 주사위, 8마디는 '도'로 고정")}</dl></div>
    </div>
    <p class="muted small">우리 활동의 선율 조각과 반주는 이 수업을 위해 새로 만들었어요.</p>
    ${navHTML()}`
}

/* ---------- ② 규칙 확인: 화음의 틀 ---------- */
function step2() {
  return `
    <div class="card">
      <h2>🔐 비밀은 화음의 틀</h2>
      <p class="keyline">선율 조각은 달라도, 마디마다 화음은 정해져 있어요.</p>
      ${chordTableHTML()}
      <div class="btn-row"><button class="btn primary" id="playChords" type="button">🎹 반주만 듣기</button></div>
      <p class="small"><a href="#" id="toFrags">더 보고 싶으면 🧩 마디 조각표 탭에서 볼 수 있어요 →</a></p>
    </div>
    ${navHTML()}`
}

/* ---------- ③ 주사위 굴리기 ---------- */
function step3() {
  const done = doneCount()
  return `
    <div class="hero">
      <div>
        <h2>🎲 주사위를 굴려 미뉴에트를 만들어요</h2>
        <p>마디마다 선율 조각 6개 중 하나를 주사위가 골라요. 8마디는 선율과 반주 모두 '도'로 끝나도록 정해져 있어요 🔒</p>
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
            <button class="dice-btn" type="button" data-bar="${i}" ${state.realDice ? 'disabled' : ''} aria-label="${i + 1}마디 주사위 굴리기">${dice3D(c)}</button>
            ${state.realDice ? `<div class="pick">${[1, 2, 3, 4, 5, 6].map((n) => `<button type="button" data-bar="${i}" data-n="${n}" class="${c === n ? 'on' : ''}" aria-label="${i + 1}마디 ${n}">${n}</button>`).join('')}</div>` : ''}
          </div>`).join('')}
        <div class="slot fixed" title="8마디는 위아래 모두 '도'로 끝나도록 고정되어 있어 바꿀 수 없어요"><div class="slot-top">8마디 🔒</div><div class="end-note">도<br><small>마침</small></div></div>
      </div>
      <div class="btn-row">
        <button class="btn primary" id="rollAll" type="button" ${state.realDice ? 'disabled' : ''}>🎲 한 번에 모두 굴리기</button>
        <button class="btn ghost" id="clearDice" type="button">처음부터</button>
      </div>
    </div>
    <div class="card">
      <div class="card-head"><h3>🎼 내 미뉴에트 악보</h3><span class="muted small">다장조 · 3/4박자</span></div>
      <div id="staff" class="staff"></div>
    </div>
    ${navHTML(done === 7, done === 7 ? '' : '7마디를 모두 채우면 넘어갈 수 있어요')}`
}

/* ---------- ④ 듣고 저장하기 ---------- */
function step4() {
  const done = doneCount()
  if (done < 7) {
    return `<div class="card center"><h3>아직 미뉴에트가 완성되지 않았어요</h3>
      ${emptyHTML(`③ 주사위 굴리기에서 7마디를 모두 채워 주세요. (${done}/7)`)}
      <div class="btn-row" style="justify-content:center"><button class="btn primary" type="button" data-step-go="3">③ 주사위 굴리기로</button></div></div>
      ${navHTML()}`
  }
  const d = prog.draft
  return `
    <div class="card">
      <div class="card-head"><h3>🎧 내 미뉴에트 듣기</h3><span class="muted small">다장조 · 3/4박자</span></div>
      <div id="staff" class="staff"></div>
      <div class="btn-row">
        <button class="btn primary" id="playBoth" type="button">▶ 함께 듣기 (반주 + 선율)</button>
        <button class="btn" id="playAcc" type="button">🎹 반주만 듣기</button>
      </div>
    </div>
    <div class="card">
      <h3>💾 제목을 붙이고 저장해요</h3>
      <label class="q-row">곡 제목<input id="mTitle" maxlength="30" placeholder="예: 우연히 만난 왈츠" value="${esc(d.title)}"></label>
      <label class="q-row">한 줄 감상<input id="mComment" maxlength="100" placeholder="예: 6마디에서 높이 올라가는 부분이 마음에 든다" value="${esc(d.comment)}"></label>
      <div class="btn-row"><button class="btn save" id="saveMinuet" type="button">💾 내 미뉴에트 저장</button></div>
      <p class="muted small">저장한 미뉴에트는 2차시와 3차시에서 써요.</p>
    </div>
    ${navHTML()}`
}

/* ---------- 그리기와 연결 ---------- */
export function renderCompose() {
  stopAll() // 곡이 바뀌거나 화면을 다시 그리면 이전 연주는 멈춤
  const p = $('#tab-compose')
  const body = [step1, step2, step3, step4][prog.step - 1]()
  p.innerHTML = stepperHTML() + body

  $$('.stepper .step', p).forEach((b) => { b.onclick = () => goStep(+b.dataset.step) })
  if ($('#stepPrev', p)) $('#stepPrev', p).onclick = () => goStep(prog.step - 1)
  if ($('#stepNext', p)) $('#stepNext', p).onclick = () => goStep(prog.step + 1)
  $$('[data-step-go]', p).forEach((b) => { b.onclick = () => goStep(+b.dataset.stepGo) })

  if (prog.step === 2) bindStep2(p)
  if (prog.step === 3) bindStep3(p)
  if (prog.step === 4 && doneCount() === 7) bindStep4(p)
}

function bindStep2(p) {
  $('#toFrags').onclick = (e) => {
    e.preventDefault()
    $('button[data-tab="frags"]').click()
  }
  const mark = (bar) => $$('.chord-cell', p).forEach((c) => c.classList.toggle('active', bar != null && +c.dataset.bar === bar))
  $('#playChords').onclick = (e) =>
    playSong(buildSong(state.choices, {}, { melody: false, acc: true }), e.currentTarget, {
      onBar: (b) => mark(b),
      onEnd: () => mark(null),
    })
}

function bindStep3(p) {
  renderStaff($('#staff'), state.choices, {})
  let rolling = false
  // 주사위 하나: 눈을 정하고 0.8초 동안 튀며 돌다가 그 눈에서 멈춤 (움직임 줄이기면 바로 멈춤)
  const rollMs = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 120 : 800
  const wait = (ms) => new Promise((r) => setTimeout(r, ms))
  const roll = async (i) => {
    const btn = $(`.dice-btn[data-bar="${i}"]`, p)
    setChoice(i, rand6())
    btn.innerHTML = dice3D(state.choices[i])
    btn.classList.remove('rolling')
    void btn.offsetWidth
    btn.classList.add('rolling')
    for (let k = 0; k < 4; k++) { Sound.click(); await wait(rollMs / 4) }
    btn.classList.remove('rolling')
  }
  const rollThen = async (bars) => {
    if (rolling) return
    rolling = true
    // 여러 개는 조금씩 늦게 차례로 출발
    await Promise.all(bars.map((i, k) => wait(k * 140).then(() => roll(i))))
    rolling = false
    renderCompose()
    // 결과가 나온 마디 칸이 반짝
    bars.forEach((i) => $(`#tab-compose .dice-btn[data-bar="${i}"]`)?.closest('.slot')?.classList.add('flash'))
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
}

function bindStep4(p) {
  const staff = $('#staff')
  const draw = (active, dim) => renderStaff(staff, state.choices, { activeBar: active, dimMelody: dim })
  draw(null, false)
  const go = (btn, accOnly) => {
    draw(null, accOnly)
    playSong(buildSong(state.choices, {}, { melody: !accOnly, acc: true }), btn, {
      onBar: (b) => draw(b, accOnly),
      onEnd: () => draw(null, false),
    })
  }
  $('#playBoth').onclick = (e) => go(e.currentTarget, false)
  $('#playAcc').onclick = (e) => go(e.currentTarget, true)

  const keep = () => {
    prog.draft = { title: $('#mTitle').value, comment: $('#mComment').value }
    lsSet('dsm-compose-draft', prog.draft)
  }
  $('#mTitle').oninput = keep
  $('#mComment').oninput = keep
  $('#saveMinuet').onclick = async () => {
    if (!state.me) { openMe(); return }
    const title = $('#mTitle').value.trim()
    const comment = $('#mComment').value.trim()
    if (!title) { toast('곡 제목을 붙여 주세요.'); $('#mTitle').focus(); return }
    if (!comment) { toast('한 줄 감상을 써 주세요.'); $('#mComment').focus(); return }
    if (!(await save('minuets', { choices: state.choices.slice(), title, comment }))) return
    toast('💾 저장했어요! 2차시와 3차시에서 이 미뉴에트를 써요.')
  }
}
