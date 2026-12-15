/* 2차시 🎨 분위기 바꾸기
 * 원곡 느낌 찍기 → 요소 하나만 바꿔 듣고 감정 지도에 찍기(선택: 먼저 예상하기) → 나의 요소 기록
 * 반 전체 감정 지도를 모아 순위를 매기지 않습니다.
 */
import { $, $$, lsGet, lsSet, toast, playSong } from './ui.js'
import { state, who } from './state.js'
import { ELEMENTS, buildSong } from './music.js'
import { elOf, short, direction } from './labels.js'
import { loadAll, save, melodyOrRandom, guardMe } from './data.js'
import { cat, emptyHTML } from './characters.js'

/* ---------- 감정 지도 ---------- */
const MAP = 300
const MC = MAP / 2
const MR = MAP / 2 - 18
const mx = (x) => MC + x * MR
const my = (y) => MC - y * MR

function moodMapSVG(id, inner) {
  return `<svg viewBox="0 0 ${MAP} ${MAP}" class="moodmap" id="${id}" role="img" aria-label="감정 지도: 가로는 어두움에서 밝음, 세로는 차분함에서 긴장됨">
    <rect x="0" y="0" width="${MC}" height="${MC}" class="q q-tl"/><rect x="${MC}" y="0" width="${MC}" height="${MC}" class="q q-tr"/>
    <rect x="0" y="${MC}" width="${MC}" height="${MC}" class="q q-bl"/><rect x="${MC}" y="${MC}" width="${MC}" height="${MC}" class="q q-br"/>
    <line x1="${MC}" y1="8" x2="${MC}" y2="${MAP - 8}" class="axis"/><line x1="8" y1="${MC}" x2="${MAP - 8}" y2="${MC}" class="axis"/>
    <text x="${MC}" y="16" class="ax">😱 긴장돼요</text><text x="${MC}" y="${MAP - 6}" class="ax">😌 차분해요</text>
    <text x="8" y="${MC - 6}" class="ax start">😢 어두워요</text><text x="${MAP - 8}" y="${MC - 6}" class="ax end">밝아요 😊</text>
    <text x="${MC / 2}" y="${MC / 2}" class="qn">무섭다·불안하다</text><text x="${MC * 1.5}" y="${MC / 2}" class="qn">신난다·들뜬다</text>
    <text x="${MC / 2}" y="${MC * 1.5}" class="qn">슬프다·쓸쓸하다</text><text x="${MC * 1.5}" y="${MC * 1.5}" class="qn">평화롭다·편안하다</text>
    <defs><marker id="${id}-ar" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" class="arhead"/></marker></defs>
    ${inner || ''}
  </svg>`
}

const originKey = () => 'dsm-origin-' + state.me.classCode + '-' + who()
const myExperiments = () => (state.cache.experiments || []).filter((e) => e.who === who())

// 요소·값마다 가장 최근 기록 하나
function lastByKey(list) {
  const last = {}
  list.forEach((e) => { last[e.element + ':' + e.value] = e })
  return Object.values(last)
}

// 3차시 이유 쓰기: 한 요소의 2차시 기록 (바꾼 값, 느낌이 움직인 방향)
export function recordsForElement(el) {
  return lastByKey(myExperiments()).filter((e) => e.element === el)
    .map((e) => ({ label: short(e.element, e.value), dir: direction(e.x - e.ox, e.y - e.oy) }))
}

/* 나의 요소 기록 (3차시 장면 음악에서도 편곡 근거로 보여 줌)
 * highlight: 3차시에서 지금 바꾼 요소들 — 같은 요소의 기록을 강조하고 위로 올림 */
export function myRecordsHTML(compact, highlight) {
  const mine = myExperiments()
  if (!mine.length) return emptyHTML('아직 2차시 기록이 없어요. 🎨 분위기 바꾸기에서 요소를 바꿔 들어 보세요.')
  const hl = new Set(highlight || [])
  const recs = lastByKey(mine)
  if (hl.size) recs.sort((a, b) => hl.has(b.element) - hl.has(a.element))
  return `<ul class="rec-list ${compact ? 'compact' : ''}">${recs.map((e) => {
    const dx = e.x - e.ox
    const dy = e.y - e.oy
    let pred = ''
    if (e.px != null) {
      const guess = direction(e.px - e.ox, e.py - e.oy)
      const same = guess === direction(dx, dy)
      pred = `<span class="pred ${same ? 'ok' : ''}">${same ? '예상과 같음' : '예상: ' + guess}</span>`
    }
    return `<li class="${hl.has(e.element) ? 'hl' : ''}">${hl.has(e.element) ? '<span class="hl-tag">지금 바꾼 요소</span>' : ''}<span class="rec-el">${elOf(e.element).icon} ${short(e.element, e.value)}</span><span class="rec-dir">→ ${direction(dx, dy)}</span>${compact ? '' : pred}</li>`
  }).join('')}</ul>`
}

export async function renderMood() {
  const p = $('#tab-mood')
  if (!guardMe(p)) return
  await loadAll(['experiments', 'minuets'])
  const mine = myExperiments()
  const origin = lsGet(originKey(), null)
  const m = state.mood
  const tried = new Set(mine.map((e) => e.element + ':' + e.value))
  const pendLabel = m.pending ? `<b>${short(m.pending.element, m.pending.value)}</b>` : ''
  const prompt = !origin ? '먼저 <b>원곡</b>을 듣고, 느낌을 지도에 콕 찍어 주세요.'
    : !m.pending ? '아래에서 하나를 골라 바꿔 들어 보세요.'
    : m.predict && !m.predicted ? `${pendLabel}(으)로 바꾸면 어느 쪽으로 갈까요? 예상을 먼저 콕!`
    : `${pendLabel}(으)로 바꾼 곡의 느낌을 지도에 콕!`

  const arrows = origin ? lastByKey(mine).map((e) => `
      <line x1="${mx(e.ox)}" y1="${my(e.oy)}" x2="${mx(e.x)}" y2="${my(e.y)}" class="arrow" marker-end="url(#mapMine-ar)"/>
      <circle cx="${mx(e.x)}" cy="${my(e.y)}" r="6" class="dot"/>
      <text x="${mx(e.x)}" y="${my(e.y) - 10}" class="dl">${short(e.element, e.value)}</text>`).join('') : ''
  const predDot = m.predicted ? `<circle cx="${mx(m.predicted.x)}" cy="${my(m.predicted.y)}" r="8" class="pred-dot"/>` : ''
  const orgDot = origin ? `<circle cx="${mx(origin.x)}" cy="${my(origin.y)}" r="8" class="origin"/><text x="${mx(origin.x)}" y="${my(origin.y) + 22}" class="dl strong">원곡</text>` : ''

  p.innerHTML = `
    <div class="hero"><div>
      <h2>🎨 하나만 바꾸면 느낌이 어떻게 달라질까?</h2>
      <p>내 미뉴에트에서 음악 요소를 <b>하나씩만</b> 바꿔 듣고, 달라진 느낌을 감정 지도에 찍어 <b>나의 요소 기록</b>을 만들어요. 정답은 없어요!</p>
    </div></div>
    <div class="mood-grid">
      <div>
        <div class="card">
          <h3>🎧 원곡 듣기</h3>
          <div class="btn-row"><button class="btn primary" id="playOrig" type="button">▶ 원곡 듣기</button>
          ${origin ? '<span class="ok">✓ 원곡 느낌 찍음</span> <button class="linkbtn" id="redoOrig" type="button">다시 찍기</button>' : ''}</div>
        </div>
        <div class="card ${origin ? '' : 'locked'}">
          <div class="card-head"><h3>🔀 하나만 바꿔서 듣기 <span class="pill">${tried.size}개 해 봄</span></h3>
            <label class="switch"><input type="checkbox" id="predictToggle" ${m.predict ? 'checked' : ''}> 바꾸기 전에 예상해 보기 (선택)</label></div>
          ${origin ? '' : '<p class="lock-note">🔒 먼저 원곡을 듣고, 느낌을 지도에 찍어 주세요</p>'}
          <div class="changes">
            ${ELEMENTS.map((e) => `<div class="chg-row"><span class="chg-name">${e.icon} ${e.name}</span>
              ${e.options.slice(1).map((o) => {
                const k = e.key + ':' + o.v
                const on = m.pending && m.pending.element === e.key && m.pending.value === o.v
                return `<button type="button" class="chg ${tried.has(k) ? 'done' : ''} ${on ? 'on' : ''}" data-el="${e.key}" data-v="${o.v}" ${origin ? '' : 'disabled'}>${tried.has(k) ? '✓ ' : ''}${short(e.key, o.v)}</button>`
              }).join('')}</div>`).join('')}
          </div>
          ${m.pending && (!m.predict || m.predicted) ? '<div class="btn-row"><button class="btn" id="replayChg" type="button">▶ 바꾼 곡 다시 듣기</button></div>' : ''}
        </div>
      </div>
      <div>
        <div class="card sticky has-cat">
          <span class="edge-cat">${cat('sola', 'think')}</span>
          <div class="map-prompt">${prompt}</div>
          ${moodMapSVG('mapMine', arrows + orgDot + predDot)}
          <p class="muted small center">지도를 눌러 느낌을 찍어요</p>
        </div>
      </div>
    </div>
    <div class="card">
      <h3>📒 나의 요소 기록</h3>
      ${myRecordsHTML(false)}
      <p class="tip">🗣️ 모둠원과 기록을 비교해 보세요. 같은 요소를 바꿨는데 다르게 느낀 것이 있나요? 왜 그럴까요?</p>
    </div>`

  const playPending = () =>
    playSong(buildSong(melodyOrRandom(), { [m.pending.element]: m.pending.value }), null)

  $('#playOrig').onclick = (e) => playSong(buildSong(melodyOrRandom(), {}), e.currentTarget)
  if ($('#redoOrig')) $('#redoOrig').onclick = () => { lsSet(originKey(), null); renderMood() }
  $('#predictToggle').onchange = (e) => { m.predict = e.target.checked; m.predicted = null; renderMood() }
  if ($('#replayChg')) $('#replayChg').onclick = playPending
  $$('.chg', p).forEach((b) => {
    b.onclick = async () => {
      m.pending = { element: b.dataset.el, value: b.dataset.v }
      m.predicted = null
      await renderMood()
      if (!m.predict) playPending()
    }
  })

  $('#mapMine').addEventListener('click', async (ev) => {
    const r = ev.currentTarget.getBoundingClientRect()
    const x = Math.max(-1, Math.min(1, (((ev.clientX - r.left) / r.width) * MAP - MC) / MR))
    const y = Math.max(-1, Math.min(1, -(((ev.clientY - r.top) / r.height) * MAP - MC) / MR))
    const org = lsGet(originKey(), null)
    if (!org) {
      lsSet(originKey(), { x, y })
      toast('원곡 느낌을 찍었어요 ⭐ 이제 하나씩 바꿔 봐요!')
      renderMood()
      return
    }
    if (!m.pending) { toast('먼저 바꿀 것을 하나 골라 주세요.'); return }
    if (m.predict && !m.predicted) {
      m.predicted = { x, y }
      await renderMood()
      playPending()
      toast('예상을 찍었어요. 이제 들어 보고 실제 느낌을 찍어요!')
      return
    }
    const rec = { element: m.pending.element, value: m.pending.value, ox: org.x, oy: org.y, x, y }
    if (m.predicted) { rec.px = m.predicted.x; rec.py = m.predicted.y }
    if (!(await save('experiments', rec))) return
    m.pending = null
    m.predicted = null
    toast('기록했어요! 다른 것도 바꿔 볼까요?')
    renderMood()
  })
}
