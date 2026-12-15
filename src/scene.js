/* 3차시 🎬 장면 음악 (모둠) — 4단계
 * ① 장면 정하기 → ② 우리 모둠 곡 정하기 → ③ 감정 정하고 편곡하기 → ④ 이유 쓰고 제출
 * 저장: arrangements { scene, version, emotion, choices(모둠 곡), minuetId, minuetTitle, minuetWho,
 *                      settings(ARR_ELEMENTS 10개), reasons }
 * 제출한 내용은 모둠마다 가장 최근 것을 보여 주므로, 같은 모둠의 다른 기기에서도 보입니다.
 */
import { $, $$, esc, lsGet, lsSet, toast, playSong, stopAll } from './ui.js'
import { state, who } from './state.js'
import { ARR_ELEMENTS, ARR_DEFAULTS, SCENES, normalizeSettings, buildSong, randomChoices } from './music.js'
import { sceneOf, elOf, arrShort, changedKeys, EMOTIONS } from './labels.js'
import { loadAll, save, latest, guardMe } from './data.js'
import { render as renderStaff } from './notation.js'
import { myRecordsHTML, recordsForElement } from './mood.js'
import { celebrate } from './celebrate.js'
import { sceneArt } from './sceneArt.js'
import { catParade, emptyHTML } from './characters.js'

const STEPS = ['장면 정하기', '우리 모둠 곡 정하기', '감정 정하고 편곡하기', '이유 쓰고 제출']
const NEED_REASONS = 2 // 평가 기준: 요소 2개 이상
const HELP = ['내 기록에서 ○○하면 ○○하게 들려서', '장면의 ○○ 느낌을 살리려고', '친구들이 ○○로 오해하지 않게']

const myArr = () => latest(state.cache.arrangements, (a) => a.group === state.me.group)
const sceneKey = () => 'dsm-scene-' + state.me.classCode + '-' + state.me.group
const songKey = () => 'dsm-song-' + state.me.classCode + '-' + state.me.group
const validSong = (s) => s && Array.isArray(s.choices) && s.choices.length === 7 && s.choices.every((n) => n >= 1 && n <= 6)
const emotionOf = (st) => (st.emotionText || '').trim() || st.emotion
// 문장 도움의 빈칸(○○)을 채우지 않은 이유는 아직 쓴 것으로 치지 않음
const filled = (t) => !!(t || '').trim() && !(t || '').includes('○○')
const reasonCount = (st) => changedKeys(st.settings).filter((k) => filled(st.reasons[k])).length
const blanksLeft = (st) => changedKeys(st.settings).some((k) => (st.reasons[k] || '').includes('○○'))

// 제출한 편곡에서 다시 고치기 시작할 때의 상태
function fromArrangement(a) {
  const preset = EMOTIONS.includes(a.emotion)
  return {
    step: 3,
    editing: true,
    song: { id: a.minuetId || null, title: a.minuetTitle || '제출했던 곡', who: a.minuetWho || '', choices: a.choices },
    settings: normalizeSettings(a.settings),
    emotion: preset ? a.emotion : '',
    emotionText: preset ? '' : a.emotion || '',
    reasons: { ...(a.reasons || {}) },
    staffOpen: true,
  }
}
function freshState(sceneId) {
  const song = lsGet(songKey(), null)
  return {
    step: !sceneId ? 1 : validSong(song) ? 3 : 2,
    editing: false,
    song: validSong(song) ? song : null,
    settings: { ...ARR_DEFAULTS },
    emotion: '',
    emotionText: '',
    reasons: {},
    staffOpen: true,
  }
}

/* ---------- 공통 조각 ---------- */
function canGo(n, st, sceneId) {
  if (n === 1) return true
  if (n === 2) return !!sceneId
  if (n === 3) return !!sceneId && validSong(st.song)
  return !!sceneId && validSong(st.song) && !!emotionOf(st) && changedKeys(st.settings).length >= NEED_REASONS
}
function stepperHTML(st, sceneId, allDone) {
  return `<ol class="stepper" aria-label="장면 음악 활동 단계">${STEPS.map((name, i) => {
    const n = i + 1
    const ok = !allDone && canGo(n, st, sceneId)
    const cls = allDone ? 'done' : n === st.step ? 'on' : ok ? 'done' : ''
    return `<li><button type="button" class="step ${cls}" data-step="${n}" ${ok ? '' : 'disabled'} ${n === st.step && !allDone ? 'aria-current="step"' : ''}>
      <span class="step-num">${allDone ? '✓' : n}</span><span class="step-name">${name}</span></button></li>`
  }).join('')}</ol>`
}
function navHTML(st, sceneId, hint) {
  const next = st.step < 4 && canGo(st.step + 1, st, sceneId)
  return `<div class="step-nav">
    ${st.step > 1 ? '<button class="btn ghost" id="scPrev" type="button">← 이전</button>' : '<span></span>'}
    ${st.step < 4 ? `<span class="step-next">${!next && hint ? `<span class="lock-note">🔒 ${hint}</span>` : ''}
      <button class="btn primary" id="scNext" type="button" ${next ? '' : 'disabled'}>다음: ${STEPS[st.step]} →</button></span>` : ''}
  </div>`
}
// 스크롤해도 따라오는 장면 미니 카드 (③·④)
function miniCardHTML(sceneId, st) {
  const sc = sceneOf(sceneId)
  const emo = emotionOf(st)
  const n = changedKeys(st.settings).length
  return `<div class="scene-mini" id="sceneMini">
    <div class="mini-art">${sceneArt(sceneId)}</div>
    <div class="mini-text"><b>${esc(sc.name)}</b>
      <span id="miniEmo" class="mini-emo ${emo ? '' : 'none'}">${emo ? '🎯 ' + esc(emo) : '🎯 감정을 골라 주세요'}</span></div>
    <span class="pill chg-badge ${n ? 'on' : ''}">바뀐 요소 ${n}개</span>
  </div>`
}
function placeMini(p) {
  const mini = $('#sceneMini', p)
  const tabs = $('#tabs')
  if (!mini || !tabs) return
  // 화면 위에 붙어 있는 막대(상단 막대, 붙어 있다면 탭) 바로 아래에 둠
  const cs = getComputedStyle(tabs)
  const bar = $('.topbar')
  const barH = bar && getComputedStyle(bar).position === 'sticky' ? bar.offsetHeight : 0
  mini.style.top = cs.position === 'sticky'
    ? (parseFloat(cs.top) || 0) + tabs.offsetHeight + 'px'
    : barH + 8 + 'px'
}

/* ---------- ① 장면 정하기 ---------- */
function step1(st, sceneId, locked) {
  if (locked) {
    const sc = sceneOf(sceneId)
    return `<div class="card center"><div class="locked-scene">${sceneArt(sceneId)}</div><h3>${esc(sc.name)}</h3>
      <p class="lock-note">🔒 이미 제출한 장면이라 바꿀 수 없어요. 곡과 편곡, 이유는 고쳐서 다시 제출할 수 있어요.</p></div>
      ${navHTML(st, sceneId)}`
  }
  return `
    <div class="hero"><div><h2>🃏 우리 모둠이 음악으로 나타낼 장면을 골라요</h2>
      <p>모둠원과 의논해서 장면 카드 하나를 골라요. 고르기 어렵다면 무작위로 뽑아도 돼요.</p></div></div>
    <p class="secret">🤫 다른 모둠이 맞힐 문제예요. 친구들에게 말하지 마세요!</p>
    <div class="btn-row"><button class="btn" id="randScene" type="button">🎲 무작위로 뽑기</button></div>
    <div class="scene-grid" id="sceneGrid">${SCENES.map((s) => `
      <button type="button" class="scene-opt ${s.id === sceneId ? 'on' : ''}" data-s="${s.id}" aria-pressed="${s.id === sceneId}">
        ${sceneArt(s.id)}<span class="scene-name">${s.name}</span></button>`).join('')}</div>
    ${navHTML(st, sceneId, '장면을 정하면 넘어갈 수 있어요')}
    <div class="pick-bar" id="pickBar" hidden><span class="pick-bar-text" id="pickText"></span>
      <button class="btn primary" id="confirmScene" type="button"></button></div>`
}
function bindStep1(p, st, sceneId) {
  const cards = $$('.scene-opt', p)
  if (!cards.length) return
  const bar = $('#pickBar', p)
  let selected = null
  let shuffling = false
  const select = (id) => {
    selected = id
    cards.forEach((c) => {
      c.classList.toggle('on', c.dataset.s === id)
      c.setAttribute('aria-pressed', String(c.dataset.s === id))
    })
    // 이미 정한 장면을 다시 누르면 바는 띄우지 않음
    const show = !!id && id !== sceneId
    bar.hidden = !show
    p.classList.toggle('has-pickbar', show)
    if (show) {
      $('#pickText', p).textContent = '고른 장면'
      $('#confirmScene', p).textContent = `✔ '${sceneOf(id).name}'(으)로 정하기`
    }
  }
  cards.forEach((c) => { c.onclick = () => { if (!shuffling) select(c.dataset.s) } })

  // 무작위 뽑기: 카드 자리를 몇 번 섞고 불빛이 옮겨 다니다가 하나에 멈춤
  $('#randScene', p).onclick = () => {
    if (shuffling) return
    shuffling = true
    select(null)
    $('#randScene', p).disabled = true
    const grid = $('#sceneGrid', p)
    grid.classList.add('shuffling')
    const pick = SCENES[Math.floor(Math.random() * SCENES.length)].id
    const steps = 14
    let k = 0
    let prev = -1
    const hop = () => {
      k++
      if (k <= 4) cards.forEach((c) => { c.style.order = String(Math.floor(Math.random() * 100)) }) // 처음 몇 번은 자리 섞기
      let i
      if (k >= steps) i = cards.findIndex((c) => c.dataset.s === pick)
      else do { i = Math.floor(Math.random() * cards.length) } while (i === prev)
      prev = i
      cards.forEach((c, j) => c.classList.toggle('hl', j === i))
      if (k < steps) { setTimeout(hop, 70 + k * k * 1.6); return }
      setTimeout(() => {
        grid.classList.remove('shuffling')
        cards.forEach((c) => c.classList.remove('hl'))
        shuffling = false
        $('#randScene', p).disabled = false
        select(pick)
        cards[i].focus()
      }, 350)
    }
    hop()
  }
  $('#confirmScene', p).onclick = () => {
    if (!selected) return
    lsSet(sceneKey(), selected)
    p.classList.remove('has-pickbar')
    st.step = 2
    renderScene()
  }
}

/* ---------- ② 우리 모둠 곡 정하기 ---------- */
// 같은 반·같은 모둠 학생이 1차시에 저장한 미뉴에트 (학생마다 가장 최근 것)
function groupSongs() {
  const last = {}
  ;(state.cache.minuets || [])
    .filter((m) => m.group === state.me.group && validSong(m))
    .forEach((m) => { last[m.who] = m })
  return Object.values(last)
    .sort((a, b) => String(a.who).localeCompare(String(b.who), 'ko', { numeric: true }))
    .map((m) => ({ id: m.id, title: m.title || '제목 없는 미뉴에트', who: m.who, choices: m.choices.slice(), comment: m.comment || '' }))
}
function step2(st, sceneId) {
  const songs = groupSongs()
  // 주사위로 바로 만든 곡처럼 목록에 없는 곡을 골라 두었다면 함께 보여 줌
  if (validSong(st.song) && !songs.some((s) => s.id && s.id === st.song.id)) songs.unshift(st.song)
  const isPicked = (s) => validSong(st.song) && (st.song.id ? st.song.id === s.id : !s.id && st.song.choices.join() === s.choices.join())
  return `
    <div class="hero"><div><h2>🎵 우리 모둠 곡을 정해요</h2>
      <p>모둠원이 1차시에 저장한 미뉴에트 중 하나를 골라요. 편곡은 <b>이 곡으로만</b>해요.</p></div></div>
    ${songs.length ? `<div class="song-grid">${songs.map((s, i) => `
      <div class="card song-card ${isPicked(s) ? 'on' : ''}">
        <div class="card-head"><h3>${esc(s.title)}</h3>${s.who ? `<span class="muted small">${esc(s.who)}</span>` : ''}</div>
        ${s.comment ? `<p class="muted small song-comment">“${esc(s.comment)}”</p>` : ''}
        <div class="staff song-staff" data-song="${i}"></div>
        <div class="btn-row">
          <button class="btn sm" type="button" data-play-song="${i}">▶ 듣기</button>
          <button class="btn sm ${isPicked(s) ? 'save' : 'primary'}" type="button" data-pick-song="${i}">${isPicked(s) ? '✔ 우리 모둠 곡' : '이 곡으로 정하기'}</button>
        </div>
      </div>`).join('')}</div>`
      : `<div class="card center"><h3>아직 우리 모둠이 저장한 곡이 없어요</h3>
        ${emptyHTML('1차시 🎲 주사위 작곡에서 저장한 곡이 여기에 나와요. 지금 바로 주사위로 만들 수도 있어요.')}
        <div class="btn-row" style="justify-content:center"><button class="btn primary" id="rollSong" type="button">🎲 지금 주사위 굴리기</button></div></div>`}
    ${navHTML(st, sceneId, '우리 모둠 곡을 정하면 넘어갈 수 있어요')}`
}
function bindStep2(p, st) {
  const songs = groupSongs()
  if (validSong(st.song) && !songs.some((s) => s.id && s.id === st.song.id)) songs.unshift(st.song)
  $$('.song-staff', p).forEach((el) => renderStaff(el, songs[+el.dataset.song].choices, {}))
  $$('[data-play-song]', p).forEach((b) => {
    const i = +b.dataset.playSong
    const staff = $(`.song-staff[data-song="${i}"]`, p)
    b.onclick = () => playSong(buildSong(songs[i].choices, {}), b, {
      onBar: (bar) => renderStaff(staff, songs[i].choices, { activeBar: bar }),
      onEnd: () => renderStaff(staff, songs[i].choices, {}),
    })
  })
  $$('[data-pick-song]', p).forEach((b) => {
    b.onclick = () => {
      const s = songs[+b.dataset.pickSong]
      st.song = { id: s.id || null, title: s.title, who: s.who || '', choices: s.choices.slice() }
      lsSet(songKey(), st.song)
      stopAll()
      toast(`'${s.title}'을(를) 우리 모둠 곡으로 정했어요.`)
      renderScene()
    }
  })
  if ($('#rollSong', p)) {
    $('#rollSong', p).onclick = () => {
      st.song = { id: null, title: '주사위로 바로 만든 곡', who: who(), choices: randomChoices() }
      lsSet(songKey(), st.song)
      renderScene()
    }
  }
}

/* ---------- ③ 감정 정하고 편곡하기 ---------- */
// 요소 한 줄: 왼쪽에 이름과 작은 질문, 오른쪽에 선택지 (선택지마다 작은 설명)
function controlHTML(e, st) {
  const v = st.settings[e.key]
  const changed = v !== ARR_DEFAULTS[e.key]
  if (e.key === 'tempo') return tempoHTML(e, v, changed)
  return `<div class="el-row ${changed ? 'changed' : ''}" role="group" aria-labelledby="el-${e.key}">
    <div class="el-label"><b id="el-${e.key}">${e.name}</b>${changed ? ' <span class="chg-tag">바뀜</span>' : ''}<span class="el-q">${e.q}</span></div>
    <div class="opt-grid">${e.options.map((o) => `<button type="button" class="opt ${v === o.v ? 'on' : ''}" data-el="${e.key}" data-v="${o.v}" aria-pressed="${v === o.v}">${o.label}${o.sub ? ` <small>${o.sub}</small>` : ''}</button>`).join('')}</div>
  </div>`
}
// 빠르기: 밀어서 고르는 막대. 막대 아래에 빠르기말이 그 빠르기 자리에 적혀 있음
const T_MIN = 40, T_MAX = 200
const T_MARKS = [['Largo', 50], ['Andante', 72], ['Moderato', 80], ['Allegretto', 108], ['Allegro', 132], ['Presto', 184]]
const tPos = (bpm) => ((bpm - T_MIN) / (T_MAX - T_MIN)) * 100
function tempoHTML(e, v, changed) {
  const bpm = Math.round(Number(v) || ARR_DEFAULTS.tempo)
  return `<div class="el-row ${changed ? 'changed' : ''}" role="group" aria-labelledby="el-tempo">
    <div class="el-label"><b id="el-tempo">${e.name}</b>${changed ? ' <span class="chg-tag">바뀜</span>' : ''}<span class="el-q">${e.q}</span></div>
    <div class="tempo-slider" style="flex:1 1 300px;min-width:240px;display:grid !important;grid-template-columns:auto minmax(0,1fr);column-gap:14px;align-items:center;padding:4px 14px 0">
      <div style="font-weight:700;white-space:nowrap">♩ = <span id="tempoNum">${bpm}</span></div>
      <input type="range" id="tempoRange" min="${T_MIN}" max="${T_MAX}" step="1" value="${bpm}" aria-label="빠르기 (한 박에 몇 번)" style="width:100%;grid-column:2;margin:0">
      <div style="grid-column:2;position:relative;display:block;width:100%;height:64px;margin-top:2px;font-size:11.5px;line-height:1.2">
        ${T_MARKS.map(([name, bpm], i) => { const low = i % 2 === 1 // 지그재그: 하나씩 한 줄 아래에
          return `<span style="position:absolute;top:0;left:${tPos(bpm)}%;transform:translateX(-50%);text-align:center;white-space:nowrap;color:var(--ink-soft,#6b5d52)"><span style="display:block;width:1px;height:${low ? 30 : 6}px;background:currentColor;margin:0 auto 2px"></span><b>${name}</b><br>${bpm}</span>` }).join('')}
      </div>
    </div>
  </div>`
}
// 3차시 요소를 2차시 기록의 요소 이름으로 (선율 높이 → 음역, 셈여림 변화 → 셈여림, 반주 악기 → 음색)
const sameIn2 = (keys) => [...new Set(keys.map((k) => ({ melReg: 'reg', dynChange: 'dyn', accTimbre: 'timbre' })[k] || k))]
function step3(st, sceneId) {
  const changed = changedKeys(st.settings)
  const hasRecords = (state.cache.experiments || []).some((e) => e.who === who())
  return `
    ${miniCardHTML(sceneId, st)}
    <div class="card">
      <h3>🎯 친구들에게 전달할 감정 <span class="muted small">먼저 정하고 편곡해요</span></h3>
      <div class="chips" id="emoChips">${EMOTIONS.map((t) => `<button type="button" class="chip ${st.emotion === t && !st.emotionText.trim() ? 'on' : ''}">${t}</button>`).join('')}</div>
      <input id="emoText" placeholder="직접 쓰기 (예: 숨 막히는)" value="${esc(st.emotionText)}" maxlength="30">
    </div>
    <div class="arr-layout">
      <div class="arr-main">
        <div class="card">
          <div class="card-head"><h3>🎛️ 우리 모둠 곡을 편곡해요 <span class="muted small">🎵 ${esc(st.song.title)}</span></h3>
            <span class="pill chg-badge ${changed.length ? 'on' : ''}">바뀐 요소 ${changed.length}개</span></div>
          <div class="el-list">${ARR_ELEMENTS.map((e) => controlHTML(e, st)).join('')}</div>
          <div class="btn-row play-row">
            <button class="btn primary" id="scPlayArr" type="button">▶ 편곡 듣기</button>
            <button class="btn" id="scPlayOrig" type="button">▶ 원곡 듣기</button>
            <button class="btn" id="scPlayAlt" type="button">⇄ 번갈아 듣기 (원곡 → 편곡)</button>
            <button class="btn ghost sm" id="scReset" type="button">원곡으로 되돌리기</button>
          </div>
          <p class="now-playing" id="nowPlaying" aria-live="polite"></p>
          <details class="staff-box" id="staffBox" ${st.staffOpen ? 'open' : ''}>
            <summary>🎼 편곡한 악보 <span class="muted small">조성·반주 형태·아티큘레이션이 악보에 보여요</span></summary>
            <div id="scStaff" class="staff"></div>
          </details>
        </div>
      </div>
      <aside class="card side-records">
        <h3>📒 2차시 내 기록</h3>
        ${hasRecords
          ? `<p class="muted small">지금 바꾼 요소와 같은 요소의 기록은 <span class="hl-sample">색으로</span> 표시돼요. 이유를 쓸 때 근거로 써요.</p>${myRecordsHTML(true, sameIn2(changed))}`
          : `${emptyHTML('아직 2차시 기록이 없어요.')}<button class="btn" id="toMood" type="button">🎨 분위기 바꾸기로 가기</button>`}
      </aside>
    </div>
    ${navHTML(st, sceneId, '감정을 고르고 요소를 2개 이상 바꾸면 넘어갈 수 있어요')}`
}
function bindStep3(p, st, sceneId) {
  const song = st.song.choices
  const nowEl = $('#nowPlaying', p)
  const setNow = (t) => { nowEl.textContent = t ? `🎧 지금 듣는 곡: ${t}` : '' }
  const drawStaff = (active, settings = st.settings) =>
    renderStaff($('#scStaff', p), song, { activeBar: active, settings })
  drawStaff(null)
  $('#staffBox', p).addEventListener('toggle', (e) => { st.staffOpen = e.target.open })

  // 감정: 다시 그리지 않고 미니 카드와 다음 버튼만 바꿈
  const refreshEmo = () => {
    const emo = emotionOf(st)
    const m = $('#miniEmo', p)
    m.textContent = emo ? '🎯 ' + emo : '🎯 감정을 골라 주세요'
    m.classList.toggle('none', !emo)
    const nav = $('.step-nav', p)
    nav.outerHTML = navHTML(st, sceneId, '감정을 고르고 요소를 2개 이상 바꾸면 넘어갈 수 있어요')
    bindNav(p, st)
    $$('.stepper .step', p).forEach((b) => {
      const ok = canGo(+b.dataset.step, st, sceneId)
      b.disabled = !ok
      if (+b.dataset.step !== st.step) b.classList.toggle('done', ok)
    })
  }
  $$('#emoChips .chip', p).forEach((b) => {
    b.onclick = () => {
      st.emotion = st.emotion === b.textContent && !st.emotionText.trim() ? '' : b.textContent
      st.emotionText = ''
      $('#emoText', p).value = ''
      $$('#emoChips .chip', p).forEach((x) => x.classList.toggle('on', x.textContent === st.emotion))
      refreshEmo()
    }
  })
  $('#emoText', p).oninput = (e) => {
    st.emotionText = e.target.value
    $$('#emoChips .chip', p).forEach((x) => x.classList.toggle('on', !st.emotionText.trim() && x.textContent === st.emotion))
    refreshEmo()
  }

  $$('.opt', p).forEach((b) => {
    b.onclick = async () => {
      stopAll()
      const k = b.dataset.el, v = b.dataset.v
      st.settings[k] = k === 'tempo' ? +v : v
      await renderScene()
      $(`#tab-scene .opt[data-el="${k}"][data-v="${v}"]`)?.focus() // 다시 그린 뒤에도 누른 자리에 그대로
    }
  })
  const tr = $('#tempoRange', p)
  if (tr) {
    tr.oninput = () => { stopAll(); st.settings.tempo = +tr.value; $('#tempoNum', p).textContent = tr.value }
    tr.onchange = async () => { st.settings.tempo = +tr.value; await renderScene(); $('#tab-scene #tempoRange')?.focus() }
  }
  $('#scReset', p).onclick = () => { stopAll(); st.settings = { ...ARR_DEFAULTS }; renderScene() }

  const done = () => { drawStaff(null); setNow('') }
  $('#scPlayArr', p).onclick = (e) => {
    playSong(buildSong(song, st.settings), e.currentTarget, { onBar: (b) => drawStaff(b), onEnd: done })
    setNow('편곡') // 앞 연주를 멈출 때 지워지므로 시작한 뒤에 적음
  }
  $('#scPlayOrig', p).onclick = (e) => {
    playSong(buildSong(song, {}), e.currentTarget, { onBar: (b) => drawStaff(b, ARR_DEFAULTS), onEnd: done })
    setNow('원곡')
  }
  // 번갈아 듣기: 원곡 한 번 → 끝까지 들으면 편곡 한 번
  $('#scPlayAlt', p).onclick = (e) => {
    const btn = e.currentTarget
    playSong(buildSong(song, {}), btn, {
      onBar: (b) => drawStaff(b, ARR_DEFAULTS),
      onEnd: (full) => {
        if (!full) { done(); return }
        playSong(buildSong(song, st.settings), btn, { onBar: (b) => drawStaff(b), onEnd: done })
        setNow('편곡')
      },
    })
    if (btn.classList.contains('playing')) setNow('원곡 (다음은 편곡)')
  }
  if ($('#toMood', p)) $('#toMood', p).onclick = () => $('button[data-tab="mood"]').click()
}

/* ---------- ④ 이유 쓰고 제출 ---------- */
function step4(st, sceneId, last) {
  const changed = changedKeys(st.settings)
  const n = reasonCount(st)
  return `
    ${miniCardHTML(sceneId, st)}
    <div class="card">
      <div class="card-head"><h3>✍️ 바뀐 요소마다 이유를 써요</h3>
        <span class="pill reason-prog ${n >= NEED_REASONS ? 'ok' : ''}" id="reasonProg">이유 ${Math.min(n, NEED_REASONS)}/${NEED_REASONS}개</span></div>
      <p class="muted small">바뀐 요소 중 <b>${NEED_REASONS}개 이상</b>에 이유를 쓰면 제출할 수 있어요. 2차시 기록을 근거로 써 보세요. 아래 문장 도움을 눌러 시작해도 돼요.</p>
      ${changed.map((k) => { const recs = recordsForElement(sameIn2([k])[0])
        return `
        <div class="reason-box ${filled(st.reasons[k]) ? 'ok' : ''}" data-box="${k}">
          <label class="reason-label" for="reason-${k}">${elOf(k).icon} ${elOf(k).name}: <b>${arrShort(k, st.settings[k])}</b>
            <span class="muted small">(원곡: ${arrShort(k, ARR_DEFAULTS[k])})</span></label>
          <p class="rec-hint small" style="margin:4px 0 6px;padding:6px 10px;border-radius:10px;background:var(--yellow-soft,#fff4d6)">📒 2차시 내 기록:
            ${recs.length ? recs.map((r) => `<b>${esc(r.label)}</b> → ${esc(r.dir)}`).join(' · ') : '<span class="muted">이 요소는 2차시에 바꿔 본 기록이 없어요.</span>'}</p>
          <input id="reason-${k}" data-reason="${k}" value="${esc(st.reasons[k] || '')}" maxlength="200" placeholder="왜 이렇게 바꿨나요?">
          <div class="help-chips">${recs.map((r) => `<button type="button" class="chip sm" data-rec="${k}" data-text="${esc(`2차시에 ${r.label}(으)로 바꿨을 때 ${r.dir} 들려서 `)}">📒 ${esc(r.label)} 기록 넣기</button>`).join('')}${HELP.map((h, i) => `<button type="button" class="chip sm" data-help="${k}" data-i="${i}">${h}</button>`).join('')}</div>
        </div>` }).join('')}
      <div class="btn-row">
        <button class="btn save" id="scSubmit" type="button" ${n >= NEED_REASONS && emotionOf(st) ? '' : 'disabled'}>📤 ${last ? '고쳐서 다시 제출하기' : '장면 음악 제출하기'}</button>
        <span class="muted small" id="submitHint">${hintText(st)}</span>
      </div>
    </div>
    ${navHTML(st, sceneId)}`
}
function hintText(st) {
  const n = reasonCount(st)
  const blank = blanksLeft(st) ? ' 문장 도움의 ○○는 내 말로 바꿔 써 주세요.' : ''
  return (n >= NEED_REASONS ? '' : `이유를 ${NEED_REASONS - n}개 더 쓰면 제출할 수 있어요.`) + blank
}
function bindStep4(p, st, sceneId, last) {
  const update = () => {
    const n = reasonCount(st)
    const prog = $('#reasonProg', p)
    prog.textContent = `이유 ${Math.min(n, NEED_REASONS)}/${NEED_REASONS}개`
    prog.classList.toggle('ok', n >= NEED_REASONS)
    $('#scSubmit', p).disabled = !(n >= NEED_REASONS && emotionOf(st))
    $('#submitHint', p).textContent = hintText(st)
    $$('[data-box]', p).forEach((b) => b.classList.toggle('ok', filled(st.reasons[b.dataset.box])))
  }
  $$('[data-reason]', p).forEach((i) => { i.oninput = () => { st.reasons[i.dataset.reason] = i.value; update() } })
  // 문장 도움: 그 요소의 이유 칸에 문장 틀을 넣고, ○○를 바꿔 쓰게 함
  $$('[data-help]', p).forEach((b) => {
    b.onclick = () => {
      const input = $(`[data-reason="${b.dataset.help}"]`, p)
      const add = HELP[+b.dataset.i]
      input.value = (input.value.trim() ? input.value.trim() + ' ' : '') + add
      st.reasons[b.dataset.help] = input.value
      input.focus()
      const at = input.value.indexOf('○○', input.value.length - add.length)
      if (at >= 0) input.setSelectionRange(at, at + 2)
      update()
    }
  })
  // 2차시 기록 넣기: 그 요소의 기록을 근거 문장으로 시작
  $$('[data-rec]', p).forEach((b) => {
    b.onclick = () => {
      const input = $(`[data-reason="${b.dataset.rec}"]`, p)
      input.value = (input.value.trim() ? input.value.trim() + ' ' : '') + b.dataset.text
      st.reasons[b.dataset.rec] = input.value
      input.focus()
      input.setSelectionRange(input.value.length, input.value.length)
      update()
    }
  })
  $('#scSubmit', p).onclick = async () => {
    const ch = changedKeys(st.settings)
    const emotion = emotionOf(st)
    if (!emotion) { toast('전달할 감정을 골라 주세요 🎯'); return }
    if (ch.length < NEED_REASONS) { toast(`요소를 ${NEED_REASONS}개 이상 바꿔 주세요.`); return }
    const reasons = {}
    ch.forEach((k) => { if (filled(st.reasons[k])) reasons[k] = st.reasons[k].trim() })
    if (Object.keys(reasons).length < NEED_REASONS) { toast(`바뀐 요소 ${NEED_REASONS}개 이상에 이유를 써 주세요 ✍️`); return }
    if (!(await save('arrangements', {
      scene: sceneId,
      version: last ? (last.version || 1) + 1 : 1,
      emotion,
      choices: st.song.choices.slice(),
      minuetId: st.song.id || null,
      minuetTitle: st.song.title || '',
      minuetWho: st.song.who || '',
      settings: { ...st.settings },
      reasons,
    }))) return
    st.editing = false
    toast('📤 제출했어요! 친구들이 장면 퀴즈에서 맞혀 볼 거예요.')
    await renderScene()
    celebrate($('#tab-scene .done-card'))
  }
}

/* ---------- 제출 완료 ---------- */
function doneHTML(a) {
  const sc = sceneOf(a.scene)
  const keys = changedKeys(a.settings || {})
  const s = normalizeSettings(a.settings)
  const who = a.who ? ` · ${esc(a.who)} 제출` : ''
  return `
    <div class="card done-card">
      ${catParade('in-card')}
      <div class="card-head"><h2>✅ 제출 완료</h2><span class="pill">${a.version || 1}번째 제출${who}</span></div>
      <div class="done-top">
        <div class="done-art">${sceneArt(a.scene)}</div>
        <div>
          <h3>${esc(sc.name)}</h3>
          <p>🎯 전달할 감정: <b>${esc(a.emotion || '')}</b></p>
          <p>🎵 우리 모둠 곡: <b>${esc(a.minuetTitle || '이전에 정한 곡')}</b>${a.minuetWho ? ` <span class="muted small">(${esc(a.minuetWho)})</span>` : ''}</p>
        </div>
      </div>
      <h4>바뀐 요소 ${keys.length}개</h4>
      <ul class="done-list">${keys.map((k) => `<li><span class="done-el">${elOf(k).icon} ${elOf(k).name}: <b>${arrShort(k, s[k])}</b></span>${a.reasons && a.reasons[k] ? `<span class="done-why">${esc(a.reasons[k])}</span>` : ''}</li>`).join('')}</ul>
      <div class="btn-row">
        <button class="btn primary" id="playDone" type="button">▶ 제출한 편곡 듣기</button>
        <button class="btn" id="reEdit" type="button">✏️ 고쳐서 다시 제출</button>
        <button class="btn ghost sm" id="scReload" type="button">🔄 새로 불러오기</button>
      </div>
      <p class="muted small">같은 모둠 친구들의 기기에서도 이 내용이 보여요. 다른 모둠 친구들은 🕵️ 장면 퀴즈에서 이 음악을 들어요.</p>
    </div>`
}

/* ---------- 그리기 ---------- */
function bindNav(p, st) {
  if ($('#scPrev', p)) $('#scPrev', p).onclick = () => goStep(st, st.step - 1)
  if ($('#scNext', p)) $('#scNext', p).onclick = () => goStep(st, st.step + 1)
}
function goStep(st, n) {
  stopAll()
  st.step = Math.max(1, Math.min(4, n))
  renderScene().then(() => window.scrollTo(0, 0))
}

export async function renderScene() {
  const p = $('#tab-scene')
  if (!guardMe(p)) return
  await loadAll(['arrangements', 'experiments', 'minuets'])
  const last = myArr()
  if (!state.scene) state.scene = freshState(last ? last.scene : lsGet(sceneKey(), null))
  const st = state.scene
  st.settings = normalizeSettings(st.settings)
  const sceneId = last ? last.scene : lsGet(sceneKey(), null)
  p.classList.remove('has-pickbar')

  // 제출한 모둠: 고치는 중이 아니면 제출 완료 카드
  if (last && !st.editing) {
    p.innerHTML = stepperHTML(st, sceneId, true) + doneHTML(last)
    $('#playDone', p).onclick = (e) => playSong(buildSong(last.choices, last.settings), e.currentTarget)
    $('#reEdit', p).onclick = () => { stopAll(); state.scene = fromArrangement(last); renderScene() }
    $("#scReload", p).onclick = () => { stopAll(); renderScene() }
    return
  }
  // 앞 단계가 안 되어 있으면 그 단계로
  while (st.step > 1 && !canGo(st.step, st, sceneId)) st.step--

  const body = [
    () => step1(st, sceneId, !!last),
    () => step2(st, sceneId),
    () => step3(st, sceneId),
    () => step4(st, sceneId, last),
  ][st.step - 1]()
  p.innerHTML = stepperHTML(st, sceneId, false) + body

  $$('.stepper .step', p).forEach((b) => { b.onclick = () => goStep(st, +b.dataset.step) })
  bindNav(p, st)
  if (st.step === 1) bindStep1(p, st, sceneId)
  if (st.step === 2) bindStep2(p, st)
  if (st.step === 3) bindStep3(p, st, sceneId)
  if (st.step === 4) bindStep4(p, st, sceneId, last)
  placeMini(p)
}
