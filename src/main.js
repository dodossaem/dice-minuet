/* 진입 파일: 스타일 불러오기, 탭 전환, 시작
 * 1차시 주사위 작곡 → 2차시 분위기 바꾸기 → 3차시 장면 음악(모둠) → 장면 퀴즈(개인) → 우리 반 결과(모둠)
 */
import './style.css'
import { $, $$, stopAll } from './ui.js'
import { state } from './state.js'
import * as Store from './store.js'
import { openMe, updateMe, setOnMeChange, hasRoster } from './me.js'
import { renderCompose } from './compose.js'
import { renderMood } from './mood.js'
import { renderScene } from './scene.js'
import { renderQuiz } from './quiz.js'
import { renderResult } from './result.js'

// 교사 화면은 Google 로그인이 필요한 별도 페이지입니다.
function renderTeacher() {
  $('#tab-teacher').innerHTML = `<div class="card center">
    <h3>👩‍🏫 교사 화면</h3>
    <p class="muted">학생 기록 모아 보기와 CSV 내려받기는 교사 Google 계정으로 로그인해서 봐요.</p>
    <div class="btn-row" style="justify-content:center"><a class="btn primary" href="/teacherMonitor.html">교사 화면 열기</a></div>
  </div>`
}

const RENDER = {
  compose: renderCompose,
  mood: renderMood,
  scene: renderScene,
  quiz: renderQuiz,
  result: renderResult,
  teacher: renderTeacher,
}
const renderTab = () => RENDER[state.tab]()

$$('#tabs .tab').forEach((b) =>
  b.addEventListener('click', () => {
    stopAll()
    state.tab = b.dataset.tab
    $$('#tabs .tab').forEach((x) => {
      x.classList.toggle('active', x === b)
      x.setAttribute('aria-selected', x === b)
    })
    $$('.panel').forEach((p) => p.classList.toggle('active', p.id === 'tab-' + state.tab))
    window.scrollTo(0, 0)
    renderTab()
  }),
)
$('#meBtn').onclick = openMe
setOnMeChange(renderTab)

if (state.me && Store.mode() === 'local') Store.seedDemo(state.me.classCode)
updateMe()
renderTab()
// 처음이거나, 이름 칸이 생기기 전에 들어온 학생은 이름을 한 번 입력
if (!hasRoster()) openMe()
