/* 화면에서 쓰는 기록 불러오기·저장하기 */
import * as Store from './store.js'
import { state, who } from './state.js'
import { $, lsSet, toast } from './ui.js'
import { randomChoices } from './music.js'
import { openMe } from './me.js'

export async function load(col) {
  if (!state.me) return []
  try {
    state.cache[col] = await Store.list(col, state.me.classCode)
  } catch (e) {
    console.error(e)
    toast('데이터를 불러오지 못했어요.')
    state.cache[col] = state.cache[col] || []
  }
  window.dispatchEvent(new Event('dsm:data')) // 보드판 도장 새로 고침
  return state.cache[col]
}
export const loadAll = (cols) => Promise.all(cols.map(load))

/* 저장에 성공하면 기록을, 실패했거나 이미 저장 중이면 null을 돌려줍니다.
 * Firestore는 네트워크를 거치므로, 기다리는 동안 버튼을 또 눌러도 한 번만 저장합니다. */
let saving = false
export async function save(col, data) {
  if (saving) return null
  saving = true
  try {
    const rec = await Store.add(col, {
      classCode: state.me.classCode,
      group: state.me.group,
      who: who(),
      ...data,
    })
    ;(state.cache[col] = state.cache[col] || []).push(rec)
    window.dispatchEvent(new Event('dsm:data'))
    return rec
  } catch (e) {
    console.error(e)
    toast('저장하지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요.')
    return null
  } finally {
    saving = false
  }
}

export const latest = (arr, pred) => {
  const xs = (arr || []).filter(pred)
  return xs.length ? xs[xs.length - 1] : null
}

// 모둠마다 가장 최근에 제출한 편곡
export function latestByGroup(arrs) {
  const m = {}
  arrs.forEach((a) => {
    if (!m[a.group] || m[a.group].version < a.version) m[a.group] = a
  })
  return Object.values(m).sort((a, b) => a.group.localeCompare(b.group, 'ko', { numeric: true }))
}

// 지금 만든 미뉴에트, 없으면 저장해 둔 것
export function myMelody() {
  if (state.choices.every(Boolean)) return state.choices.slice()
  const m = latest(state.cache.minuets, (r) => r.who === who())
  return m ? m.choices : null
}
export function melodyOrRandom() {
  let c = myMelody()
  if (!c) {
    c = randomChoices()
    state.choices = c
    lsSet('dsm-choices', c)
    toast('아직 미뉴에트가 없어서 주사위를 대신 굴렸어요 🎲')
  }
  return c
}

// 반·모둠을 정하지 않았으면 안내를 보여 주고 false
export function guardMe(panel) {
  if (state.me) return true
  panel.innerHTML = `<div class="card center"><p>먼저 반과 모둠을 정해 주세요.</p><button class="btn primary" type="button" data-need-me>반·모둠 정하기</button></div>`
  $('[data-need-me]', panel).onclick = openMe
  return false
}
