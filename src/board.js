/* 수업 활동 칸(돌다리): 마친 칸에 벚꽃 도장, 지금 칸 위에는 도레가 서 있음
 * 저장 형식은 건드리지 않고, 이미 불러온 기록(state.cache)만 보고 도장을 찍습니다.
 * 한 번 찍힌 도장은 이 기기에 기억해 두어(dsm-board-<반>-<모둠-번호>) 기록을 다시 불러오지 않아도 보입니다.
 */
import { $, $$, lsGet, lsSet } from './ui.js'
import { state, who } from './state.js'
import { cat } from './characters.js'

const BOARD = ['compose', 'mood', 'scene', 'quiz', 'result']

const mine = (col) => (state.cache[col] || []).filter((r) => r.who === who())

// 칸마다 '마쳤다'고 보는 기준
const DONE = {
  compose: () => mine('minuets').length > 0,
  mood: () => mine('experiments').length > 0,
  scene: () => (state.cache.arrangements || []).some((a) => a.group === state.me.group),
  quiz: () => {
    const arrs = state.cache.arrangements
    if (!arrs) return false
    const groups = new Set(arrs.filter((a) => a.group !== state.me.group).map((a) => a.group))
    const guessed = new Set(mine('guesses').map((g) => g.arrGroup))
    return groups.size > 0 && [...groups].every((g) => guessed.has(g))
  },
  result: () => mine('reflections').length > 0,
}

const key = () => (state.me ? `dsm-board-${state.me.classCode}-${who()}` : null)

function stamps() {
  if (!state.me) return {}
  const seen = lsGet(key(), {})
  let changed = false
  BOARD.forEach((t) => {
    if (!seen[t] && DONE[t]()) { seen[t] = true; changed = true }
  })
  if (changed) lsSet(key(), seen)
  return seen
}

let queued = false
export function updateBoard() {
  if (queued) return
  queued = true
  requestAnimationFrame(() => {
    queued = false
    const seen = stamps()
    let count = 0
    $$('#boardTrack .tab').forEach((b) => {
      const done = !!seen[b.dataset.tab]
      if (done) count++
      const was = b.classList.contains('done')
      b.classList.toggle('done', done)
      if (done && !was) b.classList.add('stamp-new')
      const st = $('.stamp-sr', b)
      if (st) st.textContent = done ? ' (마침)' : ''
    })
    placeCat()
    const c = $('#boardCount')
    if (c) c.innerHTML = state.me ? `마친 활동 <b>${count}/${BOARD.length}</b>` : ''
  })
}

// 도레(말 역할)를 지금 보는 칸으로 옮김. 마디 조각표처럼 칸이 아닌 화면에서는 그 자리에 둠
let pawn = null
function placeCat() {
  const tile = $('#boardTrack .tile.active')
  if (!tile) return
  if (!pawn) {
    pawn = document.createElement('span')
    pawn.className = 'tile-cat'
    pawn.setAttribute('aria-hidden', 'true')
    pawn.innerHTML = cat('dore', 'smile')
  }
  if (pawn.parentElement === tile) return
  tile.appendChild(pawn)
  pawn.classList.remove('hop')
  void pawn.offsetWidth
  pawn.classList.add('hop')
}

export function initBoard() {
  window.addEventListener('dsm:data', updateBoard)
  $('#boardTrack')?.addEventListener('animationend', (e) => e.target.classList?.remove('stamp-new'))
  updateBoard()
}
