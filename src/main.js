/* 진입 파일: 스타일 불러오기, 탭 전환, 시작
 * 1차시 주사위 작곡 → 2차시 분위기 바꾸기 → 3차시 장면 음악(모둠) → 장면 퀴즈(개인) → 우리 반 결과(모둠)
 */
import 'pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css'
import '@fontsource/jua/400.css'
import './style.css'
import './game.css' // 학생 화면 전용 디자인: 봄날 공원 소풍 (교사 화면은 style.css만 씀)
import { $, $$, stopAll } from './ui.js'
import { state } from './state.js'
import * as Store from './store.js'
import { openMe, updateMe, setOnMeChange, hasRoster } from './me.js'
import { renderCompose } from './compose.js'
import { renderMood } from './mood.js'
import { renderScene } from './scene.js'
import { renderQuiz } from './quiz.js'
import { renderResult } from './result.js'
import { renderFragments } from './fragments.js'
import { initBoard, updateBoard } from './board.js'
import { cat, skyHTML } from './characters.js'

const RENDER = {
  compose: renderCompose,
  mood: renderMood,
  scene: renderScene,
  quiz: renderQuiz,
  result: renderResult,
  frags: renderFragments,
}
const renderTab = () => {
  updateBoard()
  return RENDER[state.tab]()
}

// 수업 활동 칸(#tabs)과 상단의 마디 조각표 버튼이 같은 방식으로 화면을 바꿈
// 교사 화면은 Google 로그인이 필요한 별도 페이지라 바닥글의 '선생님 화면' 링크로 엶
const tabBtns = $$('button[data-tab]')
tabBtns.forEach((b) =>
  b.addEventListener('click', () => {
    stopAll()
    state.tab = b.dataset.tab
    tabBtns.forEach((x) => {
      x.classList.toggle('active', x === b)
      if (x === b) x.setAttribute('aria-current', 'page')
      else x.removeAttribute('aria-current')
    })
    $$('.panel').forEach((p) => p.classList.toggle('active', p.id === 'tab-' + state.tab))
    window.scrollTo(0, 0)
    renderTab()
  }),
)
$('#meBtn').onclick = openMe

// 꾸밈: 제목 옆에서 인사하는 도레, 파스텔 하늘의 구름과 잔디 언덕 (모두 글 뒤쪽, 화면 읽기에서는 숨김)
$('.logo').innerHTML = cat('dore', 'smile')
document.body.insertAdjacentHTML('afterbegin', skyHTML())
setOnMeChange(renderTab)

if (state.me && Store.mode() === 'local') Store.seedDemo(state.me.classCode)
updateMe()
initBoard()
renderTab()
// 처음이거나, 이름 칸이 생기기 전에 들어온 학생은 이름을 한 번 입력
if (!hasRoster()) openMe()
