/* 3차시 🎬 장면 음악 (모둠)
 * 장면 카드 뽑기 → 6가지 요소로 편곡 → 2차시 내 기록 보기 → 전달할 감정과 요소별 이유를 쓰고 제출
 */
import { $, $$, esc, lsGet, lsSet, toast, playSong } from './ui.js'
import { state } from './state.js'
import { ELEMENTS, SCENES, DEFAULT_SETTINGS, buildSong } from './music.js'
import { sceneOf, elOf, short, changedKeys, EMOTIONS } from './labels.js'
import { loadAll, save, latest, melodyOrRandom, guardMe } from './data.js'
import { myRecordsHTML } from './mood.js'

const myArr = () => latest(state.cache.arrangements, (a) => a.group === state.me.group)
const sceneKey = () => 'dsm-scene-' + state.me.classCode + '-' + state.me.group

function renderDraw(p) {
  p.innerHTML = `
    <div class="hero"><div><h2>🃏 우리 모둠의 장면 카드를 뽑아요</h2><p>카드 한 장을 고르면 우리 모둠이 음악을 만들 장면이 정해져요.</p></div></div>
    <div class="cards-back">${SCENES.map((_, i) => `<button class="back" type="button" data-i="${i}" aria-label="${i + 1}번 카드 뽑기">🎬</button>`).join('')}</div>
    <p class="center muted small">선생님이 장면을 정해 주셨다면: <select id="pickScene"><option value="">장면 고르기</option>${SCENES.map((s) => `<option value="${s.id}">${s.emoji} ${s.name}</option>`).join('')}</select></p>`
  let picked = false
  $$('.back', p).forEach((b) => {
    b.onclick = () => {
      if (picked) return
      picked = true
      const s = SCENES[Math.floor(Math.random() * SCENES.length)]
      b.classList.add('flip')
      b.innerHTML = `${s.emoji}<small>${s.name}</small>`
      lsSet(sceneKey(), s.id)
      setTimeout(renderScene, 900)
    }
  })
  $('#pickScene').onchange = (e) => {
    if (e.target.value) { lsSet(sceneKey(), e.target.value); renderScene() }
  }
}

export async function renderScene() {
  const p = $('#tab-scene')
  if (!guardMe(p)) return
  await loadAll(['arrangements', 'experiments', 'minuets'])
  const last = myArr()
  const sceneId = last ? last.scene : lsGet(sceneKey(), null)
  if (!sceneId) { renderDraw(p); return }

  const sc = sceneOf(sceneId)
  if (!state.scene) {
    const preset = last && EMOTIONS.includes(last.emotion)
    state.scene = last
      ? { settings: { ...DEFAULT_SETTINGS, ...last.settings }, emotion: preset ? last.emotion : '', emotionText: preset ? '' : last.emotion || '', reasons: { ...last.reasons } }
      : { settings: { ...DEFAULT_SETTINGS }, emotion: '', emotionText: '', reasons: {} }
  }
  const st = state.scene
  const changed = changedKeys(st.settings)

  p.innerHTML = `
    <div class="scene-card">
      <div class="se">${sc.emoji}</div>
      <div><div class="muted small">${esc(state.me.group)}의 장면</div><h2>${sc.name}</h2><p>${sc.desc}</p></div>
    </div>
    <div class="mood-grid">
      <div class="card">
        <h3>🎛️ 내 미뉴에트를 장면에 맞게 바꿔요</h3>
        <div class="mixer">${ELEMENTS.map((e) => `
          <div class="mix-row"><span class="chg-name">${e.icon} ${e.name}</span>
            <div class="seg">${e.options.map((o) => `<button type="button" data-el="${e.key}" data-v="${o.v}" class="${st.settings[e.key] === o.v ? 'on' : ''}">${o.label}</button>`).join('')}</div>
          </div>`).join('')}</div>
        <div class="btn-row">
          <button class="btn primary" id="scPlay" type="button">▶ 들어 보기</button>
          <button class="btn ghost" id="scReset" type="button">원곡으로 되돌리기</button>
        </div>
      </div>
      <div class="card">
        <h3>📒 2차시 내 기록 <span class="muted small">편곡의 근거로 써요</span></h3>
        ${myRecordsHTML(true)}
      </div>
    </div>
    <div class="card">
      <h3>🎯 친구들에게 전달할 감정</h3>
      <div class="chips" id="emoChips">${EMOTIONS.map((t) => `<button type="button" class="chip ${st.emotion === t ? 'on' : ''}">${t}</button>`).join('')}</div>
      <input id="emoText" placeholder="직접 쓰기 (예: 숨 막히는)" value="${esc(st.emotionText)}" maxlength="30">
    </div>
    <div class="card">
      <h3>✍️ 요소별 설정 이유 <span class="muted small">바꾼 요소마다 2차시 기록을 근거로 써 보세요</span></h3>
      ${changed.length ? changed.map((k) => `
        <label class="reason-row"><span class="chg-name">${elOf(k).icon} ${elOf(k).name}: <b>${short(k, st.settings[k])}</b></span>
        <input data-reason="${k}" value="${esc(st.reasons[k] || '')}" maxlength="200" placeholder="왜 이렇게 바꿨나요? 예: 내 기록에서 빠르게 하면 더 긴장되게 들렸다"></label>`).join('')
        : '<p class="muted">아직 바꾼 요소가 없어요. 위에서 먼저 바꿔 보세요.</p>'}
      <div class="btn-row">
        <button class="btn save" id="scSubmit" type="button">📤 ${last ? '다시 제출하기' : '장면 음악 제출하기'}</button>
        ${last ? '<span class="ok">✓ 제출함 · 친구들이 🕵️ 장면 퀴즈에서 들어요</span>' : ''}
      </div>
    </div>`

  $$('.seg button', p).forEach((b) => {
    b.onclick = () => { st.settings[b.dataset.el] = b.dataset.v; renderScene() }
  })
  $('#scPlay').onclick = (e) => playSong(buildSong(melodyOrRandom(), st.settings), e.currentTarget)
  $('#scReset').onclick = () => { st.settings = { ...DEFAULT_SETTINGS }; renderScene() }
  $$('#emoChips .chip', p).forEach((b) => {
    b.onclick = () => {
      st.emotion = st.emotion === b.textContent ? '' : b.textContent
      $$('#emoChips .chip', p).forEach((x) => x.classList.toggle('on', x.textContent === st.emotion))
    }
  })
  $('#emoText').oninput = (e) => { st.emotionText = e.target.value }
  $$('[data-reason]', p).forEach((i) => { i.oninput = () => { st.reasons[i.dataset.reason] = i.value } })

  $('#scSubmit').onclick = async () => {
    const ch = changedKeys(st.settings)
    if (!ch.length) { toast('아직 원곡 그대로예요. 하나 이상 바꿔 보세요!'); return }
    const emotion = st.emotionText.trim() || st.emotion
    if (!emotion) { toast('전달할 감정을 골라 주세요 🎯'); return }
    const reasons = {}
    ch.forEach((k) => { if ((st.reasons[k] || '').trim()) reasons[k] = st.reasons[k].trim() })
    if (!Object.keys(reasons).length) { toast('바꾼 요소 중 하나 이상에 이유를 써 주세요 ✍️'); return }
    if (!(await save('arrangements', {
      scene: sceneId,
      version: last ? last.version + 1 : 1,
      emotion,
      choices: melodyOrRandom(),
      settings: { ...st.settings },
      reasons,
    }))) return
    toast('📤 제출했어요! 친구들이 장면 퀴즈에서 맞혀 볼 거예요.')
    renderScene()
  }
}
