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

/* 1차시 주사위 판의 3D 주사위: 정육면체 6면을 CSS로 세우고, 나온 눈이 앞을 보도록 돌려 둡니다.
 * 굴릴 때는 .dice-btn에 rolling 클래스를 붙이면 game.css가 0.8초 동안 튀며 돌다가 이 각도에서 멈춥니다. */
const FACE_TURN = { 1: [0, 0], 2: [0, -90], 3: [-90, 0], 4: [90, 0], 5: [0, 90], 6: [0, 180] }
export function dice3D(n) {
  const [rx, ry] = FACE_TURN[n] || [0, 0]
  const face = (k) =>
    `<span class="face f${k}">${!n && k === 1 ? '<span class="q">?</span>' : PIPS[k].map(([x, y]) => `<i style="grid-area:${y}/${x}"></i>`).join('')}</span>`
  return `<span class="cube${n ? '' : ' blank'}" style="--rx:${rx}deg;--ry:${ry}deg" aria-hidden="true">${[1, 2, 3, 4, 5, 6].map(face).join('')}</span>`
}
