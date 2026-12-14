/* 화면 공통 도구: 선택자, 글자 이스케이프, 저장, 알림, 연주 버튼, 주사위 그림 */
import * as Sound from './audio.js'

export const $ = (s, r) => (r || document).querySelector(s)
export const $$ = (s, r) => Array.from((r || document).querySelectorAll(s))

export const esc = (s) =>
  String(s == null ? '' : s).replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  )

export const lsGet = (k, d) => {
  try {
    const v = JSON.parse(localStorage.getItem(k))
    return v == null ? d : v
  } catch (e) {
    return d
  }
}
export const lsSet = (k, v) => {
  try {
    localStorage.setItem(k, JSON.stringify(v))
  } catch (e) {
    /* 무시 */
  }
}

let toastTimer = null
export function toast(msg) {
  const t = $('#toast')
  t.textContent = msg
  t.hidden = false
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => {
    t.hidden = true
  }, 2400)
}

/* 연주 버튼: 같은 버튼을 다시 누르면 멈추고, 연주 중에는 '■ 멈춤'으로 바뀝니다. */
let playingBtn = null
export function stopAll() {
  Sound.stop()
}
export function playSong(song, btn, opts = {}) {
  if (btn && playingBtn === btn && Sound.isPlaying()) {
    stopAll()
    return
  }
  stopAll()
  if (btn) {
    btn.classList.add('playing')
    btn.dataset.label = btn.dataset.label || btn.innerHTML
    btn.innerHTML = '■ 멈춤'
  }
  playingBtn = btn
  Sound.play(song, {
    onBar: opts.onBar,
    onEnd: (done) => {
      if (btn) {
        btn.classList.remove('playing')
        btn.innerHTML = btn.dataset.label
      }
      if (playingBtn === btn) playingBtn = null
      opts.onEnd && opts.onEnd(done)
    },
  })
}

const PIPS = {
  1: [[2, 2]],
  2: [[1, 1], [3, 3]],
  3: [[1, 1], [2, 2], [3, 3]],
  4: [[1, 1], [3, 1], [1, 3], [3, 3]],
  5: [[1, 1], [3, 1], [2, 2], [1, 3], [3, 3]],
  6: [[1, 1], [3, 1], [1, 2], [3, 2], [1, 3], [3, 3]],
}
export function diceSVG(n, cls) {
  const pips = n
    ? PIPS[n].map(([x, y]) => `<circle cx="${x * 10}" cy="${y * 10}" r="3.6"/>`).join('')
    : '<text x="20" y="27" text-anchor="middle" class="q">?</text>'
  return `<svg viewBox="0 0 40 40" class="dice ${cls || ''}" aria-hidden="true"><rect x="1.5" y="1.5" width="37" height="37" rx="9"/>${pips}</svg>`
}
