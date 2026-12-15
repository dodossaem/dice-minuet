/* 짧은 축하 효과 (정답 공개, 장면 음악 제출): 벚꽃잎이 약 1초 흩날리고, 음악 고양이 4마리가 아래에서 올라와 박수를 칩니다.
 * 움직임 줄이기를 켠 기기에서는 꽃잎 없이 고양이들만 잠깐 보였다 사라집니다.
 */
import { catParade } from './characters.js'

const reduced = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

let paradeTimer = null
function showParade() {
  document.querySelector('.cat-parade.pop')?.remove()
  clearTimeout(paradeTimer)
  const wrap = document.createElement('div')
  wrap.innerHTML = catParade('pop')
  const el = wrap.firstElementChild
  document.body.appendChild(el)
  paradeTimer = setTimeout(() => el.remove(), 1900)
}

export function celebrate(el, { pieces = 16 } = {}) {
  if (!el) return
  el.classList.remove('cheer')
  void el.offsetWidth
  el.classList.add('cheer')
  setTimeout(() => el.classList.remove('cheer'), 900)
  showParade()
  if (reduced()) return

  const r = el.getBoundingClientRect()
  const burst = document.createElement('div')
  burst.className = 'confetti'
  burst.setAttribute('aria-hidden', 'true')
  burst.style.left = r.left + r.width / 2 + 'px'
  burst.style.top = Math.max(r.top, 60) + 24 + 'px'
  for (let i = 0; i < pieces; i++) {
    const s = document.createElement('i')
    const ang = (Math.PI * (i + 0.5)) / pieces + Math.PI // 위쪽 반원으로 퍼짐
    const dist = 70 + Math.random() * 70
    s.className = 'k' + ((i % 4) + 1)
    s.style.setProperty('--dx', Math.cos(ang) * dist * 1.4 + 'px')
    s.style.setProperty('--dy', Math.sin(ang) * dist + 'px')
    s.style.setProperty('--rot', (Math.random() * 540 - 270).toFixed(0) + 'deg')
    burst.appendChild(s)
  }
  document.body.appendChild(burst)
  setTimeout(() => burst.remove(), 1100)
}
