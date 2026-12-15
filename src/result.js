/* 3차시 🏆 우리 반 결과 (모둠)
 * 전달 비율, 헷갈린 장면, 요소별로 모인 이유를 '음악의 설정 / 듣는 사람의 기준'으로 나누기,
 * 탐구 질문 ①~③, "작곡가는 누구인가" 성찰
 */
import { $, $$, esc, toast } from './ui.js'
import { state, who } from './state.js'
import { SCENES, LEGACY_SCENES } from './music.js'
import { sceneOf, elOf, settingShort, intentHTML, REFLECT } from './labels.js'
import { loadAll, save, latest, latestByGroup, guardMe } from './data.js'
import * as Store from './store.js'
import { emptyHTML } from './characters.js'

// 이유마다 고른 분류 { feedbackId: 'setting' | 'listener' } — 저장 전까지 여기에 모음
let labels = {}

function groupAnalysisHTML(a, isMine) {
  const guesses = (state.cache.guesses || []).filter((g) => g.arrId === a.id)
  const ok = guesses.filter((g) => g.correct).length
  const pct = guesses.length ? Math.round((ok / guesses.length) * 100) : 0
  const tally = {}
  guesses.filter((g) => !g.correct).forEach((g) => { tally[g.guess] = (tally[g.guess] || 0) + 1 })
  const fb = (state.cache.feedback || []).filter((f) => f.arrId === a.id)
  const an = latest(state.cache.analyses, (x) => x.arrId === a.id)
  labels = { ...(an ? an.labels : {}) }
  const byEl = {}
  fb.forEach((f) => { (byEl[f.element] = byEl[f.element] || []).push(f) })
  const dis = isMine ? '' : 'disabled'

  return `
    ${isMine ? '' : '<p class="lock-note">🔒 다른 모둠 분석은 읽기만 할 수 있어요. 우리 모둠을 고르면 쓸 수 있어요</p>'}
    ${intentHTML(a)}
    <div class="res-top">
      <div><div class="big-num">${guesses.length ? pct + '%' : '–'}</div><div class="muted small">의도한 장면으로 전달 (${ok}/${guesses.length}명)</div></div>
      <div><b>헷갈린 장면</b><div class="tally">${Object.keys(tally).length
        ? Object.entries(tally).sort((x, y) => y[1] - x[1]).map(([s, n]) => `<span class="bad">${sceneOf(s).emoji} ${sceneOf(s).name} ${n}명</span>`).join('')
        : '<span class="muted small">없음</span>'}</div></div>
    </div>
    <h4>🧩 요소별로 모인 이유 <span class="muted small">각 이유가 어디서 왔는지 골라 보세요</span></h4>
    ${fb.length ? Object.entries(byEl).map(([k, list]) => `
      <div class="el-group">
        <div class="el-head">${elOf(k).icon} <b>${elOf(k).name}</b> <span class="muted small">· 우리 설정: ${settingShort(a.settings, k)}${a.reasons && a.reasons[k] ? ` (이유: ${esc(a.reasons[k])})` : ''}</span></div>
        ${list.map((f) => `<div class="fb-item">
          <div>“${esc(f.heard)}” <span class="muted small">— ${sceneOf(f.guess).emoji} ${sceneOf(f.guess).name}(으)로 들음</span></div>
          <div class="seg two">${[['setting', '🎛️ 음악의 설정'], ['listener', '👂 듣는 사람의 기준']].map(([v, l]) =>
            `<button type="button" data-fb="${f.id}" data-v="${v}" class="${labels[f.id] === v ? 'on' : ''}" ${dis}>${l}</button>`).join('')}</div>
        </div>`).join('')}
      </div>`).join('') : emptyHTML('아직 다르게 고른 친구의 이유가 없어요.')}
    <h4>🔎 탐구 질문</h4>
    <label class="q-row">① 우리 음악은 의도한 장면으로 얼마나 전달됐나? 어떤 장면과 헷갈렸나?<textarea id="q1" rows="2" ${dis}>${esc(an ? an.q1 : '')}</textarea></label>
    <label class="q-row">② 다르게 고른 친구들은 어떤 요소 때문에 어떻게 들렸다고 했나? 우리는 그 요소를 어떻게 설정했나?<textarea id="q2" rows="2" ${dis}>${esc(an ? an.q2 : '')}</textarea></label>
    <label class="q-row">③ 다르게 들린 이유는 음악의 설정에서 왔나, 듣는 사람의 기준에서 왔나? 바꿀 필요가 있는 부분이 있는가, 없다면 왜인가?<textarea id="q3" rows="3" ${dis}>${esc(an ? an.q3 : '')}</textarea></label>
    ${isMine ? '<div class="btn-row"><button class="btn save" id="anSave" type="button">💾 모둠 분석 저장</button></div>' : ''}`
}

// 반 전체 퀴즈 결과: 장면별 전달 비율과 자주 헷갈린 장면 쌍
function classQuizHTML() {
  const guesses = state.cache.guesses || []
  // 예전 장면으로 남은 기록도 함께 셈
  const perScene = SCENES.concat(LEGACY_SCENES).map((s) => {
    const gs = guesses.filter((g) => g.scene === s.id)
    return { s, n: gs.length, ok: gs.filter((g) => g.correct).length }
  }).filter((x) => x.n)
  const pairs = {}
  guesses.filter((g) => !g.correct).forEach((g) => {
    const k = [g.scene, g.guess].sort().join('|')
    pairs[k] = (pairs[k] || 0) + 1
  })
  const topPairs = Object.entries(pairs).sort((x, y) => y[1] - x[1]).slice(0, 3)
  return `
    ${perScene.length ? perScene.map((x) => {
      const pct = Math.round((x.ok / x.n) * 100)
      return `<div class="rank-row"><span class="rn">${x.s.emoji} ${x.s.name}</span><span class="rb"><i style="width:${pct}%"></i></span><span class="rv">${pct}%</span></div>`
    }).join('') : emptyHTML('아직 퀴즈 기록이 없어요.')}
    ${topPairs.length ? `<p class="small"><b>자주 헷갈린 장면:</b> ${topPairs.map(([k, n]) => { const [x, y] = k.split('|'); return `${sceneOf(x).name} ↔ ${sceneOf(y).name} (${n})` }).join(' · ')}</p>` : ''}
    <p class="muted small">한 반의 응답이라 일반화할 수 없어요. 비율보다 이유를 중심으로 읽어요.</p>`
}

// 학생마다 가장 최근 성찰
function lastReflections() {
  const lastR = {}
  ;(state.cache.reflections || []).forEach((r) => { lastR[r.who] = r })
  return lastR
}
function reflectCountText() {
  const rCount = {}
  Object.values(lastReflections()).forEach((r) => { rCount[r.answer] = (rCount[r.answer] || 0) + 1 })
  return '우리 반: ' + REFLECT.map((x) => `${x} ${rCount[x] || 0}명`).join(' · ')
}

export async function renderResult() {
  const p = $('#tab-result')
  if (!guardMe(p)) return
  await loadAll(['arrangements', 'guesses', 'feedback', 'analyses', 'reflections'])
  const arrsAll = latestByGroup(state.cache.arrangements || [])
  const local = Store.mode() === 'local'
  const viewGroup = state.resultGroup || state.me.group
  const a = arrsAll.find((x) => x.group === viewGroup)
  const isMine = viewGroup === state.me.group

  const myR = lastReflections()[who()]
  const groupOptions = [state.me.group].concat(arrsAll.map((x) => x.group).filter((g) => g !== state.me.group))

  p.innerHTML = `
    <div class="hero"><div><h2>🏆 다르게 들린 이유 찾기</h2><p>누가 맞았는지가 아니라 <b>어디서 차이가 생겼는지</b>를 찾아요. 받은 이유를 '음악의 설정'과 '듣는 사람의 기준'으로 나누고 판단해 보세요.</p></div>
    ${local ? `<label class="muted small">체험 모드: 다른 모둠 결과 보기 <select id="viewGroup">${groupOptions.map((g) => `<option ${g === viewGroup ? 'selected' : ''}>${esc(g)}</option>`).join('')}</select></label>` : ''}</div>
    <div class="card"><h3>🎬 ${esc(viewGroup)} 음악 분석 ${isMine ? '' : '<span class="pill">미리 보기</span>'}</h3>
      ${a ? groupAnalysisHTML(a, isMine) : emptyHTML('아직 이 모둠의 장면 음악이 없어요.')}</div>
    <div class="mood-grid">
      <div class="card"><h3>📊 반 전체 퀴즈 결과</h3>${classQuizHTML()}</div>
      <div class="card"><h3>🎲 이 곡의 작곡가는 누구일까요?</h3>
        <div class="chips" id="reflect">${REFLECT.map((x) => `<button type="button" class="chip ${myR && myR.answer === x ? 'on' : ''}">${x}</button>`).join('')}</div>
        <input id="reflectWhy" placeholder="그렇게 생각한 이유 한 줄" maxlength="200" value="${myR ? esc(myR.why) : ''}">
        <div class="btn-row"><button class="btn save" id="reflectSave" type="button">저장</button></div>
        <p class="muted small" id="reflectCount">${reflectCountText()}</p>
      </div>
    </div>`

  if ($('#viewGroup')) $('#viewGroup').onchange = (e) => { state.resultGroup = e.target.value; renderResult() }
  $$('[data-fb]', p).forEach((b) => {
    b.onclick = () => {
      labels[b.dataset.fb] = b.dataset.v
      $$(`[data-fb="${b.dataset.fb}"]`, p).forEach((x) => x.classList.toggle('on', x === b))
    }
  })
  if ($('#anSave')) {
    $('#anSave').onclick = async () => {
      if (!(await save('analyses', { arrId: a.id, labels: { ...labels }, q1: $('#q1').value.trim(), q2: $('#q2').value.trim(), q3: $('#q3').value.trim() }))) return
      toast('💾 모둠 분석을 저장했어요.')
    }
  }
  let pick = myR ? myR.answer : null
  $$('#reflect .chip', p).forEach((b) => {
    b.onclick = () => {
      pick = b.textContent
      $$('#reflect .chip', p).forEach((x) => x.classList.toggle('on', x === b))
    }
  })
  $('#reflectSave').onclick = async () => {
    if (!pick) { toast('하나를 골라 주세요.'); return }
    if (!(await save('reflections', { answer: pick, why: $('#reflectWhy').value.trim() }))) return
    toast('저장했어요!')
    // 모둠 분석에 쓰던 글이 지워지지 않도록 화면 전체를 다시 그리지 않고 인원만 고침
    $('#reflectCount').textContent = reflectCountText()
  }
}
