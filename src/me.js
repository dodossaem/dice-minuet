/* 반·모둠·번호·이름 입력 (로그인 없음)
 * 이름은 교사만 읽을 수 있는 roster 컬렉션에만 저장합니다.
 * state.me와 다른 컬렉션에는 이름을 넣지 않고 who('1모둠-2번')만 씁니다.
 * 함께 쓰는 학교 컴퓨터를 생각해 이름은 이 기기(localStorage)에도 남기지 않고, 등록했다는 표시만 남깁니다.
 */
import { $, esc, lsGet, lsSet, toast } from './ui.js'
import { state, who, resetForMe } from './state.js'
import * as Store from './store.js'

let onChange = async () => {}

// 지금 반·모둠·번호로 이름을 등록했는지 (이름 자체는 저장하지 않음)
const rosterKey = () => 'dsm-roster-' + state.me.classCode + '-' + who()
export const hasRoster = () => !!state.me && lsGet(rosterKey(), false) === true
const cleanName = (s) => s.replace(/\s+/g, ' ').trim()
export function setOnMeChange(fn) {
  onChange = fn
}

export function openMe() {
  const me = state.me || { classCode: '', group: '1모둠', num: 1 }
  const groups = Array.from({ length: 8 }, (_, i) => `${i + 1}모둠`)
  const m = $('#modal')
  m.innerHTML = `<div class="modal-card" role="dialog" aria-modal="true" aria-labelledby="meTitle">
    <h2 id="meTitle">👋 반과 모둠을 알려 주세요</h2>
    <p class="muted">선생님이 알려 준 반 코드를 써요. 이름은 <b>선생님만</b> 볼 수 있고, 친구들에게는 '1모둠-2번'처럼만 보여요.</p>
    <label>이름 <input id="meName" placeholder="예: 김하늘" maxlength="20" autocomplete="off"></label>
    <label>반 코드 <input id="meClass" placeholder="예: 3-2" value="${esc(me.classCode)}" maxlength="12"></label>
    <div class="row2">
      <label>모둠 <select id="meGroup">${groups.map((g) => `<option ${g === me.group ? 'selected' : ''}>${g}</option>`).join('')}</select></label>
      <label>모둠 안 번호 <select id="meNum">${[1, 2, 3, 4, 5, 6].map((n) => `<option value="${n}" ${n == me.num ? 'selected' : ''}>${n}번</option>`).join('')}</select></label>
    </div>
    ${Store.mode() === 'local' ? '<p class="note">🧪 지금은 <b>체험 모드</b>예요. 이 기기에만 저장되고, 퀴즈와 결과 화면을 미리 볼 수 있게 예시 모둠(A~F모둠) 기록이 함께 들어가요.</p>' : ''}
    <div class="actions">
      ${hasRoster() ? '<button class="btn ghost" id="meCancel" type="button">닫기</button>' : ''}
      <button class="btn primary" id="meOk" type="button">시작하기</button>
    </div>
  </div>`
  m.hidden = false
  $('#meName').focus()

  const cancel = $('#meCancel')
  if (cancel) cancel.onclick = () => { m.hidden = true }

  let busy = false
  const ok = async () => {
    if (busy) return
    const name = cleanName($('#meName').value)
    const classCode = $('#meClass').value.trim()
    if (!name) { toast('이름을 써 주세요.'); $('#meName').focus(); return }
    if (!classCode) { toast('반 코드를 써 주세요.'); $('#meClass').focus(); return }
    const me = { classCode, group: $('#meGroup').value, num: +$('#meNum').value }
    const meWho = `${me.group}-${me.num}번`
    busy = true
    $('#meOk').disabled = true
    try {
      // 이름은 roster에만
      await Store.add('roster', { classCode, group: me.group, num: me.num, who: meWho, name })
    } catch (e) {
      console.error(e)
      toast('저장하지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요.')
      busy = false
      $('#meOk').disabled = false
      return
    }
    state.me = me
    lsSet('dsm-me', state.me)
    lsSet(rosterKey(), true)
    if (Store.mode() === 'local') Store.seedDemo(classCode)
    m.hidden = true
    resetForMe()
    updateMe()
    await onChange()
  }
  $('#meOk').onclick = ok
  ;['#meName', '#meClass'].forEach((id) => { $(id).onkeydown = (e) => { if (e.key === 'Enter') ok() } })
}

export function updateMe() {
  // 휴대폰에서는 반 코드를 숨기고 '1모둠-2번'만 보여 줌 (화면 읽기에는 전체를 알려 줌)
  const btn = $('#meBtn')
  btn.innerHTML = state.me
    ? `<span class="me-class">${esc(state.me.classCode)} · </span>${esc(who())}`
    : '반·모둠<span class="me-class"> 정하기</span>'
  btn.setAttribute('aria-label', state.me ? `${state.me.classCode} ${who()}, 바꾸기` : '반·모둠 정하기')
  const badge = $('#modeBadge')
  if (Store.mode() !== 'local') {
    badge.textContent = '☁️ 반 전체 공유 중'
    return
  }
  badge.innerHTML = `🧪 체험 모드 (이 기기에만 저장) ${state.me ? '<button class="linkbtn" id="clearSample" type="button">예시 데이터 지우기</button>' : ''}`
  const cs = $('#clearSample')
  if (cs) {
    cs.onclick = async () => {
      Store.clearSamples(state.me.classCode)
      resetForMe()
      toast('예시 데이터를 지웠어요.')
      await onChange()
    }
  }
}
