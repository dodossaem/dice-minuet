/* 3차시 🕵️ 장면 퀴즈 (개인)
 * 다른 모둠 음악을 끝까지 듣기 → 장면 고르기 → 의도 공개 → 다르게 골랐다면 요소와 들린 이유, 의도와 비교
 * 맞고 틀림은 점수가 아닙니다.
 */
import { $, $$, esc, lsSet, toast, playSong, stopAll } from './ui.js'
import { state, who } from './state.js'
import { ARR_ELEMENTS, SCENES, buildSong } from './music.js'
import { sceneOf, elOf, intentHTML } from './labels.js'
import { sceneArt } from './sceneArt.js'
import { loadAll, save, latestByGroup, guardMe } from './data.js'
import { celebrate } from './celebrate.js'
import { catSay, emptyHTML } from './characters.js'

function cardBody(a, g, f, heard) {
  if (!g) {
    return `${heard ? '' : '<p class="lock-note">🔒 음악을 끝까지 들으면 장면을 고를 수 있어요</p>'}<div class="scene-pick">${SCENES.map((s) => `<button type="button" data-arr="${a.id}" data-s="${s.id}" ${heard ? '' : 'disabled'} aria-label="${s.name}">${sceneArt(s.id)}<small>${s.name}</small></button>`).join('')}</div>`
  }
  let body = `<p class="verdict">내 답: ${sceneOf(g.guess).emoji} ${sceneOf(g.guess).name} ${g.correct ? '· 의도와 같아요' : '· 의도와 달라요'}</p>${intentHTML(a)}`
  if (!g.correct && !f) {
    body += `<div class="fb-form" data-arr="${a.id}">
      <label>어떤 요소 때문에? <select class="fbEl">${ARR_ELEMENTS.map((e) => `<option value="${e.key}">${e.icon} ${e.name}</option>`).join('')}</select></label>
      <label>어떻게 들렸나요? <input class="fbHeard" maxlength="200" placeholder="예: 단조라서 쫓긴다기보다 무섭게 들렸다"></label>
      <label>공개된 의도와 내 이유를 비교하면, 같은 요소를 서로 다르게 받아들인 지점은? <input class="fbCompare" maxlength="200" placeholder="예: 그 모둠은 단조를 '불안'으로, 나는 '공포'로 들었다"></label>
      <button class="btn save sm fbSave" type="button">이유 남기기</button></div>`
  } else if (f) {
    body += `<p class="my-fb">📝 내가 남긴 이유: <b>${elOf(f.element).name}</b> — ${esc(f.heard)}${f.compare ? `<br>🔍 비교: ${esc(f.compare)}` : ''}</p>`
  }
  return body
}

export async function renderQuiz() {
  const p = $('#tab-quiz')
  if (!guardMe(p)) return
  await loadAll(['arrangements', 'guesses', 'feedback'])
  const others = latestByGroup(state.cache.arrangements || []).filter((a) => a.group !== state.me.group)
  const myG = {}
  ;(state.cache.guesses || []).filter((g) => g.who === who()).forEach((g) => { myG[g.arrId] = g })
  const myF = {}
  ;(state.cache.feedback || []).filter((f) => f.who === who()).forEach((f) => { myF[f.arrId] = f })
  const done = others.filter((a) => myG[a.id]).length

  p.innerHTML = `
    <div class="hero">
      ${catSay('sido', 'wow', '어떤 장면일까?')}
      <div><h2>🕵️ 어떤 장면의 음악일까?</h2><p>다른 모둠의 음악을 <b>끝까지</b> 듣고 장면을 골라요. 답을 내면 그 모둠의 의도가 공개돼요. 다르게 골랐다면 <b>어떤 요소 때문에 어떻게 들렸는지</b> 남겨 주세요. 맞고 틀림은 점수가 아니에요!</p></div>
      <div class="fact"><b>${done}/${others.length}</b><span>들은 음악</span></div>
    </div>
    <div class="btn-row"><button class="btn ghost" id="qRefresh" type="button">🔄 새로 제출된 음악 불러오기</button></div>
    ${others.length ? '' : `<div class="card">${emptyHTML('아직 다른 모둠이 제출한 음악이 없어요.')}</div>`}
    <div class="quiz-grid">${others.map((a) => {
      const g = myG[a.id]
      const heard = state.listened.has(a.id)
      return `<div class="card quiz ${g ? (g.correct ? 'right' : 'wrong') : ''}">
        <div class="card-head"><h3>🎵 ${esc(a.group)}의 음악</h3>
          <button class="btn primary sm" type="button" data-play="${a.id}">${heard ? '▶ 다시 듣기' : '▶ 끝까지 듣기'}</button></div>
        ${cardBody(a, g, myF[a.id], heard)}</div>`
    }).join('')}</div>`

  $('#qRefresh').onclick = () => { stopAll(); renderQuiz() }
  $$('[data-play]', p).forEach((b) => {
    b.onclick = () => {
      const a = others.find((x) => x.id === b.dataset.play)
      playSong(buildSong(a.choices, a.settings), b, {
        onEnd: (full) => {
          if (full && !state.listened.has(a.id)) {
            state.listened.add(a.id)
            lsSet('dsm-listened', [...state.listened])
            renderQuiz()
          }
        },
      })
    }
  })
  $$('.scene-pick button', p).forEach((b) => {
    b.onclick = async () => {
      const a = others.find((x) => x.id === b.dataset.arr)
      stopAll()
      if (!(await save('guesses', { arrId: a.id, arrGroup: a.group, scene: a.scene, guess: b.dataset.s, correct: b.dataset.s === a.scene }))) return
      await renderQuiz()
      const card = $(`#tab-quiz [data-play="${a.id}"]`)?.closest('.quiz')
      if (!card) return
      $('.verdict', card)?.classList.add('reveal')
      $('.intent', card)?.classList.add('reveal')
      celebrate(card) // 정답 공개: 맞고 틀림과 관계없이 친구들이 박수 (점수가 아니므로)
    }
  })
  $$('.fb-form', p).forEach((f) => {
    $('.fbSave', f).onclick = async () => {
      const a = others.find((x) => x.id === f.dataset.arr)
      const heard = $('.fbHeard', f).value.trim()
      if (heard.length < 4) { toast('어떻게 들렸는지 한 줄로 써 주세요.'); $('.fbHeard', f).focus(); return }
      const g = myG[a.id]
      if (!(await save('feedback', {
        arrId: a.id, arrGroup: a.group, guessId: g.id, guess: g.guess,
        element: $('.fbEl', f).value, heard, compare: $('.fbCompare', f).value.trim(),
      }))) return
      toast('이유를 남겼어요. 그 모둠의 분석에 쓰여요!')
      renderQuiz()
    }
  })
}
