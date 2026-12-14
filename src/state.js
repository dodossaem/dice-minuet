/* 여러 화면이 함께 쓰는 상태 */
import { lsGet } from './ui.js'

export const EMPTY_CHOICES = () => [null, null, null, null, null, null, null]

export const state = {
  me: lsGet('dsm-me', null), // { classCode, group, num } — 이름은 저장하지 않음
  choices: lsGet('dsm-choices', EMPTY_CHOICES()), // 1~7마디 주사위 눈
  realDice: false,
  tab: 'compose',
  cache: {}, // 컬렉션별로 불러온 기록
  mood: { pending: null, predict: false, predicted: null }, // 2차시 진행 상태
  scene: null, // 3차시 편곡 중인 내용 { settings, emotion, emotionText, reasons }
  listened: new Set(lsGet('dsm-listened', [])), // 퀴즈에서 끝까지 들은 편곡 id
  resultGroup: null, // 결과 화면에서 보는 모둠 (체험 모드)
}

export const who = () => (state.me ? `${state.me.group}-${state.me.num}번` : '')

// 반·모둠을 바꾸면 이전 반의 기록과 진행 중인 편곡을 비움
export function resetForMe() {
  state.cache = {}
  state.scene = null
  state.resultGroup = null
  state.mood = { pending: null, predict: false, predicted: null }
}
