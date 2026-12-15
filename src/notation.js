/* 큰보표 악보 (VexFlow)
 * 위: 높은음자리표(선율), 아래: 낮은음자리표(반주). 3/4박자, 마지막은 끝세로줄.
 * 넓은 화면은 한 줄에 4마디씩 2줄, 좁은 상자(휴대폰 등)는 2마디씩 4줄로 그려 8마디가 가로 스크롤 없이 한 번에 보입니다.
 * 마디 위에 마디 번호와 화음 기호를 빨간색으로 적고, 연주 중인 마디에 색을 칠합니다.
 *
 * render(container, choices, opts)
 *   choices: 1~7마디 주사위 눈(1~6 또는 null) — 8마디는 '도'로 고정
 *   opts.activeBar   지금 연주 중인 마디(0~7) 또는 null
 *   opts.dimMelody   선율을 흐리게 (반주만 듣기)
 *   opts.settings    { mode: 'major'|'relminor'|'cminor'|'minor', acc: 'waltz'|'sustain'|'arp'|'march'|'tremolo'|'none',
 *                      art: 'normal'|'staccato'|'legato' }
 *                    가단조는 음을 3도 아래로(딸림화음 마디의 솔♯), 다단조는 미♭·라♭·시♭, 예전 단조는 미♭·라♭.
 *                    스타카토는 점, 레가토는 이음줄
 */
import {
  Renderer, Stave, StaveNote, GhostNote, Voice, Formatter, Beam, Dot, Accidental,
  StaveConnector, BarlineType, Fraction, Tremolo, Articulation, Curve,
} from 'vexflow/bravura'
import { CHORDS, CHORD_TONES, FRAGMENTS, DEFAULT_SETTINGS, modeMap, FINAL_BAR, FINAL_MELODY, FINAL_BASS } from './music.js'

const NS = 'http://www.w3.org/2000/svg'
const NARROW = 560 // 상자 너비가 이보다 좁으면 한 줄에 2마디
const perRowFor = (container) => {
  const w = container.clientWidth
  return w && w < NARROW ? 2 : 4
}
const BAR_W = 180 // 마디 너비
const FIRST_EXTRA = [78, 46] // 줄 첫 마디: 음자리표(+박자표) 자리
const LEFT = 22 // 큰보표 괄호 자리
const ROW_H = 250
const TREBLE_Y = 34 // 줄 안에서 높은음자리 오선의 시작
const BASS_GAP = 100 // 두 오선 사이

/* ---------- 음 이름 ---------- */
// 이 곡에 나오는 음: 다장조 음 + 단조로 바꿀 때 미♭·라♭·시♭, 가단조의 솔♯
const NAMES = ['c', 'c#', 'd', 'eb', 'e', 'f', 'f#', 'g', 'ab', 'a', 'bb', 'b']
const NAMES_REL = ['c', 'c#', 'd', 'd#', 'e', 'f', 'f#', 'g', 'g#', 'a', 'bb', 'b']
let names = NAMES // 그리는 동안 조성에 맞는 이름표
const keyOf = (midi) => `${names[((midi % 12) + 12) % 12]}/${Math.floor(midi / 12) - 1}`
const DUR = { 0.5: '8', 1: 'q', 1.5: 'qd', 2: 'h', 3: 'hd' }

function note(keys, beats, clef) {
  const d = DUR[beats]
  const n = new StaveNote({ keys, duration: d.replace('d', ''), clef, autoStem: true })
  if (d.endsWith('d')) Dot.buildAndAttach([n], { all: true })
  return n
}

/* ---------- 마디 하나의 음표 ---------- */
function melodyNotes(bar, pick, tr) {
  if (bar === FINAL_BAR) return [note([keyOf(tr(FINAL_MELODY))], 3, 'treble')] // 도 점2분음표 (고정)
  if (!pick) return [new GhostNote('q'), new GhostNote('q'), new GhostNote('q')]
  return FRAGMENTS[bar][pick - 1].map(([m, d]) => note([keyOf(tr(m))], d, 'treble'))
}

function bassNotes(bar, acc, tr) {
  const ch = CHORD_TONES[CHORDS[bar]]
  const bass = keyOf(tr(ch.bass))
  const tones = ch.tones.map((t) => keyOf(tr(t)))
  // 반주 없음: 온쉼표(마디 쉼표)는 위에서 둘째 줄(낮은음자리 F3)에 매달림
  if (acc === 'none') return [new StaveNote({ keys: ['f/3'], duration: 'wr', clef: 'bass', alignCenter: true })]
  // 8마디: 반주 형태와 상관없이 낮은 도 점2분음표 하나
  if (bar === FINAL_BAR) return [note([keyOf(tr(FINAL_BASS))], 3, 'bass')]
  if (acc === 'sustain') return [note([bass, ...tones], 3, 'bass')]
  if (acc === 'tremolo') {
    // 트레몰로: 점2분음표 화음에 떨림 빗금 3개
    const n = note([bass, ...tones], 3, 'bass')
    n.addModifier(new Tremolo(3), 0)
    return [n]
  }
  // 행진곡풍: 쿵(근음) - 짝(화음) - 쿵(5음)
  if (acc === 'march') return [note([bass], 1, 'bass'), note(tones, 1, 'bass'), note([keyOf(tr(ch.bass) + 7)], 1, 'bass')]
  if (acc === 'arp') {
    const seq = [bass, tones[0], tones[1], tones[2], tones[1], tones[0]]
    return seq.map((k) => note([k], 0.5, 'bass'))
  }
  // 쿵-짝-짝 (왈츠)
  return [note([bass], 1, 'bass'), note(tones, 1, 'bass'), note(tones, 1, 'bass')]
}

function voiceOf(notes) {
  const v = new Voice({ numBeats: 3, beatValue: 4 }).setMode(Voice.Mode.SOFT)
  v.addTickables(notes)
  return v
}

// 8분음표는 한 박(4분음표)씩 묶음. 박 위치를 알아야 하므로 마디의 음표 전체를 넘김
const beamsOf = (notes) =>
  notes.some((n) => n.getDuration() === '8') ? Beam.generateBeams(notes, { groups: [new Fraction(1, 4)] }) : []

/* ---------- SVG 도우미 ---------- */
function svgEl(name, attrs, parent, before) {
  const e = document.createElementNS(NS, name)
  for (const k in attrs) e.setAttribute(k, attrs[k])
  if (parent) parent.insertBefore(e, before || null)
  return e
}

// 폰트(Bravura)가 준비되기 전에 그리면 기호 자리가 틀어지므로, 준비되면 한 번 더 그림
const fontsReady = document.fonts && document.fonts.load
  ? Promise.all([document.fonts.load('30px Bravura'), document.fonts.load('12px Academico')]).catch(() => {})
  : Promise.resolve()
let fontsLoaded = false
fontsReady.then(() => { fontsLoaded = true })

/* ---------- 그리기 ---------- */
export function render(container, choices, opts = {}) {
  const s = { ...DEFAULT_SETTINGS, ...(opts.settings || {}) }
  const PER_ROW = perRowFor(container)
  const ROWS = 8 / PER_ROW
  watchWidth(container, choices, opts)
  const key = JSON.stringify([choices, s.mode, s.acc, s.art, !!opts.dimMelody, fontsLoaded, PER_ROW])
  names = s.mode === 'relminor' ? NAMES_REL : NAMES
  // 같은 악보면 다시 그리지 않고 연주 중인 마디 색만 바꿈 (재생 중 매 마디 호출됨)
  if (container._staffKey === key && container.querySelector('svg')) {
    setActive(container, opts.activeBar)
    return container.querySelector('svg')
  }
  if (!fontsLoaded) fontsReady.then(() => { if (container._staffKey === key) render(container, choices, opts) })

  container.innerHTML = ''
  container._staffKey = key
  const width = LEFT + FIRST_EXTRA[0] + PER_ROW * BAR_W + 12
  const height = ROWS * ROW_H
  const renderer = new Renderer(container, Renderer.Backends.SVG)
  renderer.resize(width, height)
  container.style.width = '' // VexFlow가 상자 너비를 px로 고정하므로 풀어서 화면 폭에 맞춤
  const ctx = renderer.getContext()
  const svg = container.querySelector('svg')
  svg.setAttribute('viewBox', `0 0 ${width} ${height}`)
  svg.removeAttribute('width')
  svg.removeAttribute('height')
  svg.style.width = ''
  svg.style.height = ''
  svg.setAttribute('class', 'staff-svg' + (PER_ROW === 2 ? ' narrow' : ''))
  svg.setAttribute('role', 'img')
  const modeName = { relminor: '가단조', cminor: '다단조', minor: '단조' }[s.mode] || '다장조'
  svg.setAttribute('aria-label', `미뉴에트 큰보표 악보 (${modeName}, 3/4박자, 8마디)`)

  const mm = modeMap(s.mode) // 악보는 원래 음역으로 적음 (선율 높이는 소리만)
  const bars = []

  for (let r = 0; r < ROWS; r++) {
    let x = LEFT
    // 두 줄의 오른쪽 끝이 맞도록, 둘째 줄은 박자표가 없는 만큼 마디를 넓힘
    const extra = FIRST_EXTRA[r === 0 ? 0 : 1]
    const barW = BAR_W + (FIRST_EXTRA[0] - extra) / PER_ROW
    for (let i = 0; i < PER_ROW; i++) {
      const bar = r * PER_ROW + i
      const first = i === 0
      const w = barW + (first ? extra : 0)
      const y = r * ROW_H + TREBLE_Y
      const treble = new Stave(x, y, w)
      const bass = new Stave(x, y + BASS_GAP, w)
      if (first) {
        treble.addClef('treble')
        bass.addClef('bass')
        if (r === 0) {
          treble.addTimeSignature('3/4')
          bass.addTimeSignature('3/4')
        }
      }
      if (bar === 7) {
        treble.setEndBarType(BarlineType.END)
        bass.setEndBarType(BarlineType.END)
      }
      treble.setContext(ctx).draw()
      bass.setContext(ctx).draw()

      if (first) {
        new StaveConnector(treble, bass).setType('brace').setContext(ctx).draw()
        new StaveConnector(treble, bass).setType('singleLeft').setContext(ctx).draw()
      }
      new StaveConnector(treble, bass).setType(bar === 7 ? 'boldDoubleRight' : 'singleRight').setContext(ctx).draw()

      // 음표
      const pick = bar === FINAL_BAR ? 1 : choices[bar]
      const tr = (m) => mm(m, bar)
      const mel = melodyNotes(bar, pick, tr)
      // 스타카토: 선율 음표마다 점 (마지막 마디 '도'는 그대로)
      if (s.art === 'staccato' && pick && bar !== FINAL_BAR) mel.forEach((n) => n.addModifier(new Articulation('a.').setPosition(n.getStemDirection() === 1 ? 4 : 3), 0)) // 4=아래, 3=위: 음표 머리 쪽
      const acc = bassNotes(bar, s.acc, tr)
      const vMel = voiceOf(mel)
      const vAcc = voiceOf(acc)
      // 단조로 바꾼 음에 ♭ (같은 마디 안에서는 한 번만, 규칙대로)
      Accidental.applyAccidentals([vMel], 'C')
      Accidental.applyAccidentals([vAcc], 'C')
      const melBeams = beamsOf(mel)
      const accBeams = beamsOf(acc)
      // 위아래 오선의 같은 박이 세로로 맞도록 함께 배치
      new Formatter().joinVoices([vMel]).joinVoices([vAcc]).formatToStave([vMel, vAcc], treble)

      const gMel = ctx.openGroup('mel')
      vMel.draw(ctx, treble)
      melBeams.forEach((b) => b.setContext(ctx).draw())
      // 레가토: 마디 안의 선율을 이음줄로 묶음
      if (s.art === 'legato' && pick && bar !== FINAL_BAR && mel.length > 1) {
        new Curve(mel[0], mel[mel.length - 1], {}).setContext(ctx).draw()
      }
      ctx.closeGroup()
      if (opts.dimMelody) gMel.classList.add('dim')
      vAcc.draw(ctx, bass)
      accBeams.forEach((b) => b.setContext(ctx).draw())

      bars.push({ bar, treble, bass, pick, x, w })
      x += w
    }
  }

  // 마디 배경(연주 중 색칠), 마디 번호와 화음 기호
  const bgLayer = svgEl('g', { class: 'bar-bgs' }, svg, svg.firstChild)
  bars.forEach(({ bar, treble, bass, pick, x, w }) => {
    const top = treble.getYForLine(0) - 46
    const bottom = bass.getYForLine(4) + 30
    const rect = svgEl('rect', { x: x + 2, y: top, width: w - 4, height: bottom - top, rx: 8, class: 'bar-bg' }, bgLayer)
    rect.dataset.bar = bar
    const lx = treble.getNoteStartX() + 2
    const ly = treble.getYForLine(0) - 30
    const label = svgEl('text', { x: lx, y: ly, class: 'bar-label' }, svg)
    svgEl('tspan', { class: 'bar-num' }, label).textContent = String(bar + 1)
    svgEl('tspan', { class: 'chord-sym', dx: 6 }, label).textContent = CHORDS[bar]
    if (!pick) {
      const q = svgEl('text', { x: (treble.getNoteStartX() + treble.getNoteEndX()) / 2, y: treble.getYForLine(2) + 8, class: 'empty-bar' }, svg)
      q.textContent = '?'
    }
  })
  setActive(container, opts.activeBar)
  return svg
}

// 상자 너비가 바뀌어 한 줄 마디 수가 달라지면 마지막 상태 그대로 다시 그림
function watchWidth(container, choices, opts) {
  container._last = [choices, opts]
  if (container._ro || typeof ResizeObserver === 'undefined') return
  container._ro = new ResizeObserver(() => {
    if (!container.isConnected) { container._ro.disconnect(); return }
    const svg = container.querySelector('svg.staff-svg')
    if (!svg) return
    const now = svg.classList.contains('narrow') ? 2 : 4
    if (perRowFor(container) !== now) render(container, ...container._last)
  })
  container._ro.observe(container)
}

function setActive(container, activeBar) {
  container.querySelectorAll('.bar-bg').forEach((r) => {
    r.classList.toggle('active', activeBar != null && +r.dataset.bar === activeBar)
  })
}

/* 마디 조각 하나의 작은 악보 (1차시 마디 조각표)
 * 높은음자리표 한 마디와 오른쪽 위 화음 기호(빨간색)
 */
export function renderFragment(container, bar, pick) {
  const key = JSON.stringify([bar, pick, fontsLoaded])
  if (container._staffKey === key && container.querySelector('svg')) return
  if (!fontsLoaded) fontsReady.then(() => { if (container._staffKey === key) renderFragment(container, bar, pick) })
  container.innerHTML = ''
  container._staffKey = key
  const W = 160
  const H = 104
  const renderer = new Renderer(container, Renderer.Backends.SVG)
  renderer.resize(W, H)
  container.style.width = '' // VexFlow가 상자 너비를 px로 고정하므로 풀어서 화면 폭에 맞춤
  const ctx = renderer.getContext()
  const svg = container.querySelector('svg')
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`)
  svg.removeAttribute('width')
  svg.removeAttribute('height')
  svg.style.width = ''
  svg.style.height = ''
  svg.setAttribute('class', 'frag-svg')
  svg.setAttribute('aria-hidden', 'true')

  const stave = new Stave(2, 8, W - 6)
  stave.addClef('treble')
  stave.setContext(ctx).draw()
  const notes = melodyNotes(bar, pick, (m) => m)
  const v = voiceOf(notes)
  const beams = beamsOf(notes)
  new Formatter().joinVoices([v]).formatToStave([v], stave)
  v.draw(ctx, stave)
  beams.forEach((b) => b.setContext(ctx).draw())

  const label = svgEl('text', { x: W - 8, y: 16, class: 'bar-label', 'text-anchor': 'end' }, svg)
  svgEl('tspan', { class: 'chord-sym' }, label).textContent = CHORDS[bar]
}
