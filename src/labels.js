/* 요소·장면 이름과 짧은 표기, 여러 화면이 함께 쓰는 문구 */
import { ELEMENTS, SCENES, DEFAULT_SETTINGS } from './music.js'
import { esc } from './ui.js'

export const sceneOf = (id) => SCENES.find((s) => s.id === id) || { emoji: '❔', name: id, desc: '' }
export const elOf = (k) => ELEMENTS.find((e) => e.key === k) || { name: k, icon: '' }

const SHORT = {
  'tempo:slow': '느리게', 'tempo:fast': '빠르게', 'tempo:mid': '보통 빠르기',
  'mode:minor': '단조', 'mode:major': '장조',
  'dyn:p': '여리게', 'dyn:f': '세게', 'dyn:mf': '보통 세기',
  'reg:low': '낮게', 'reg:high': '높게', 'reg:mid': '원래 음높이',
  'timbre:musicbox': '오르골', 'timbre:strings': '현악기', 'timbre:chip': '8비트', 'timbre:piano': '피아노',
  'acc:sustain': '길게 지속', 'acc:arp': '분산화음', 'acc:none': '반주 없음', 'acc:waltz': '쿵짝짝',
}
export const short = (k, v) => SHORT[k + ':' + v] || v

export const EMOTIONS = ['긴장된', '무서운', '평화로운', '슬픈', '신나는', '신비로운', '쓸쓸한', '웅장한']
export const REFLECT = ['나', '주사위', '규칙을 만든 사람', '우리 모두']

// 원곡 설정과 다른 요소들
export const changedKeys = (st) => ELEMENTS.map((e) => e.key).filter((k) => st[k] !== DEFAULT_SETTINGS[k])

// 감정 지도에서 움직인 방향을 말로
export function direction(dx, dy) {
  const w = []
  if (dx > 0.15) w.push('더 밝게')
  else if (dx < -0.15) w.push('더 어둡게')
  if (dy > 0.15) w.push('더 긴장되게')
  else if (dy < -0.15) w.push('더 차분하게')
  return w.length ? w.join(' · ') : '거의 그대로'
}

// 모둠 편곡의 의도 (퀴즈에서 답한 뒤, 결과 화면에서 보여 줌)
export function intentHTML(a) {
  const sc = sceneOf(a.scene)
  return `<div class="intent">
    <div><b>${esc(a.group)}의 의도:</b> ${sc.emoji} ${sc.name} · <b>${esc(a.emotion || '')}</b> 느낌</div>
    <ul>${changedKeys(a.settings).map((k) => `<li>${elOf(k).icon} ${elOf(k).name}: <b>${short(k, a.settings[k])}</b>${a.reasons && a.reasons[k] ? ` — ${esc(a.reasons[k])}` : ''}</li>`).join('')}</ul>
  </div>`
}
