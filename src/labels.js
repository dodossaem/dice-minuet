/* 요소·장면 이름과 짧은 표기, 여러 화면이 함께 쓰는 문구 */
import { ARR_ELEMENTS, ELEMENTS, SCENES, LEGACY_SCENES, ARR_DEFAULTS, normalizeSettings } from './music.js'
import { esc } from './ui.js'

// 예전 장면(이전 기록)도 이름이 나오게
export const sceneOf = (id) =>
  SCENES.find((s) => s.id === id) || LEGACY_SCENES.find((s) => s.id === id) || { emoji: '❔', name: id || '', desc: '' }
// 3차시 요소 이름, 없으면 2차시 요소 이름(음역 등)
export const elOf = (k) => ARR_ELEMENTS.find((e) => e.key === k) || ELEMENTS.find((e) => e.key === k) || { name: k, icon: '' }

const SHORT = {
  'tempo:slow': '느리게', 'tempo:fast': '빠르게', 'tempo:mid': '보통 빠르기',
  'mode:minor': '단조', 'mode:major': '장조',
  'dyn:p': '여리게', 'dyn:f': '세게', 'dyn:mf': '보통 세기', 'dyn:cresc': '점점 크게', 'dyn:decresc': '점점 작게',
  'art:normal': '보통', 'art:staccato': '스타카토', 'art:legato': '레가토',
  'reg:low': '낮게', 'reg:high': '높게', 'reg:mid': '원래 음높이',
  'timbre:musicbox': '오르골', 'timbre:strings': '현악기', 'timbre:chip': '8비트', 'timbre:piano': '피아노',
  'timbre:flute': '플루트', 'timbre:cello': '첼로', 'timbre:harp': '하프', 'timbre:marimba': '마림바',
  'acc:sustain': '길게 지속', 'acc:arp': '분산화음', 'acc:none': '반주 없음', 'acc:waltz': '쿵짝짝',
  'acc:march': '행진곡풍', 'acc:tremolo': '트레몰로',
  'rev:none': '울림 없음', 'rev:room': '작은 방', 'rev:hall': '큰 홀', 'rev:cave': '동굴',
}
// 2차시 기록의 짧은 표기 ('느리게'처럼 말로). 3차시 빠르기 숫자는 ♩=120
export const short = (k, v) => {
  if (k === 'tempo' && typeof v === 'number') return `♩=${v}`
  return SHORT[k + ':' + v] || (v == null ? '' : String(v))
}
// 3차시 편곡 설정의 짧은 표기: 편곡 화면의 선택지 이름 그대로 (예전 값은 위의 표기)
const MODE_SHORT = { major: '장조', relminor: '가단조', cminor: '다단조' }
export const arrShort = (k, v) => {
  const opt = (ARR_ELEMENTS.find((e) => e.key === k)?.options || []).find((o) => o.v === v)
  if (k === 'tempo' && typeof v === 'number') return opt ? `${opt.label} ♩=${v}` : `♩=${v}`
  if (!opt) return short(k, v)
  if (k === 'mode') return MODE_SHORT[v]
  if ((k === 'dyn' || k === 'dynChange') && opt.sub) return `${opt.label} (${opt.sub})`
  return opt.label
}

export const EMOTIONS = ['긴장된', '무서운', '평화로운', '슬픈', '신나는', '신비로운', '쓸쓸한', '웅장한']
export const REFLECT = ['나', '주사위', '규칙을 만든 사람', '우리 모두']

// 원곡 설정과 다른 요소들 (예전 형식 기록도 3차시 형식으로 맞춰 비교)
export const changedKeys = (st) => {
  const n = normalizeSettings(st)
  return ARR_ELEMENTS.map((e) => e.key).filter((k) => n[k] !== ARR_DEFAULTS[k])
}

// 편곡 설정에서 요소 하나의 짧은 표기 (예전 기록도 지금 형식으로 바꿔서)
export const settingShort = (settings, k) => arrShort(k, normalizeSettings(settings)[k])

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
  const keys = changedKeys(a.settings || {})
  return `<div class="intent">
    <div><b>${esc(a.group)}의 의도:</b> ${sc.emoji} ${esc(sc.name)} · <b>${esc(a.emotion || '')}</b> 느낌</div>
    ${a.minuetTitle ? `<div class="muted small">🎵 모둠 곡: ${esc(a.minuetTitle)}</div>` : ''}
    <ul>${keys.map((k) => `<li>${elOf(k).icon} ${elOf(k).name}: <b>${settingShort(a.settings, k)}</b>${a.reasons && a.reasons[k] ? ` — ${esc(a.reasons[k])}` : ''}</li>`).join('')}</ul>
  </div>`
}
