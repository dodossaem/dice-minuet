/* 교사 화면 (teacherMonitor.html)
 * Google 로그인 → VITE_ADMIN_UIDS에 있는 UID만 학생 기록을 봅니다.
 * 편곡 이유, 퀴즈 이유, 모둠 분석, 성찰을 반별 표로 보여 주고 CSV로 내려받습니다.
 * 학생 이름은 roster 컬렉션(관리자만 읽기)에서 읽어 '1모둠-2번 (이름)'처럼 붙입니다.
 */
import './style.css'
import './teacher.css'
import { getAuth, GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signInWithRedirect, signOut } from 'firebase/auth'
import { collection, getDocs } from 'firebase/firestore'
import { app, db } from './firebase.js'
import { adminUids } from './firebaseConfig.js'
import { $, esc, toast } from './ui.js'
import { sceneOf, elOf, short, changedKeys } from './labels.js'

const main = $('#main')
const COLS = ['arrangements', 'guesses', 'feedback', 'analyses', 'reflections', 'experiments']
let data = null // { 컬렉션: [기록] } — 모든 반
let classCode = null
let rosterError = null // roster를 읽지 못했을 때 (예: Firestore 규칙 미적용)

/* ---------- 로그인 ---------- */
function showMessage(html) {
  main.innerHTML = `<div class="card center narrow">${html}</div>`
}

if (!app || !db) {
  showMessage('<h3>Firebase 설정이 없어요</h3><p class="muted">프로젝트 맨 위 폴더의 .env에 VITE_FIREBASE_* 값을 넣고 다시 실행해 주세요.</p>')
} else {
  const auth = getAuth(app)
  const provider = new GoogleAuthProvider()
  provider.setCustomParameters({ prompt: 'select_account' })

  const login = async () => {
    try {
      await signInWithPopup(auth, provider)
    } catch (e) {
      // 팝업이 막힌 브라우저에서는 페이지 이동 방식으로 로그인
      if (e.code === 'auth/popup-blocked') return signInWithRedirect(auth, provider)
      if (e.code !== 'auth/popup-closed-by-user' && e.code !== 'auth/cancelled-popup-request') {
        console.error(e)
        toast('로그인하지 못했어요. (' + e.code + ')')
      }
    }
  }

  onAuthStateChanged(auth, (user) => {
    const acc = $('#account')
    if (!user) {
      acc.innerHTML = ''
      data = null
      showMessage(`<h3>👩‍🏫 교사 로그인</h3><p class="muted">교사 Google 계정으로 로그인하세요.</p>
        <div class="btn-row center"><button class="btn primary" id="loginBtn" type="button">Google로 로그인</button></div>`)
      $('#loginBtn').onclick = login
      return
    }
    acc.innerHTML = `${user.photoURL ? `<img src="${esc(user.photoURL)}" alt="" referrerpolicy="no-referrer">` : ''}<span>${esc(user.email || user.displayName || '')}</span>
      <button class="btn sm ghost" id="logoutBtn" type="button">로그아웃</button>`
    $('#logoutBtn').onclick = () => signOut(auth)

    if (!adminUids.includes(user.uid)) {
      showMessage(`<h3>🚫 교사 계정이 아닙니다</h3>
        <p class="muted">이 계정의 UID를 복사해 프로젝트 맨 위 폴더 .env의 <b>VITE_ADMIN_UIDS</b>에 넣고 다시 실행(배포)하세요. 여러 명이면 쉼표로 구분해요.</p>
        <p class="uid" id="uidText">${esc(user.uid)}</p>
        <div class="btn-row center"><button class="btn" id="copyUid" type="button">UID 복사</button></div>`)
      $('#copyUid').onclick = async () => {
        try {
          await navigator.clipboard.writeText(user.uid)
          toast('UID를 복사했어요.')
        } catch (e) {
          toast('복사하지 못했어요. 글자를 직접 선택해 복사해 주세요.')
        }
      }
      return
    }
    loadAndRender()
  })
}

/* ---------- 불러오기 ---------- */
async function loadAndRender() {
  showMessage('<p class="muted">학생 기록을 불러오는 중…</p>')
  try {
    const lists = await Promise.all(COLS.map((c) => getDocs(collection(db, c))))
    data = {}
    COLS.forEach((c, i) => {
      data[c] = lists[i].docs.map((d) => ({ ...d.data(), id: d.id })).sort((a, b) => (a.ts || 0) - (b.ts || 0))
    })
    // 이름 명단은 따로: 읽지 못해도 나머지 기록은 보여 줌
    rosterError = null
    try {
      data.roster = (await getDocs(collection(db, 'roster'))).docs.map((d) => d.data())
    } catch (e) {
      console.error(e)
      rosterError = e.code || e.message
      data.roster = []
    }
  } catch (e) {
    console.error(e)
    showMessage(`<h3>기록을 불러오지 못했어요</h3><p class="muted">${esc(e.code || e.message)}</p>
      <div class="btn-row center"><button class="btn" id="retry" type="button">다시 시도</button></div>`)
    $('#retry').onclick = loadAndRender
    return
  }
  const codes = classCodes()
  if (!codes.includes(classCode)) classCode = codes[0] || null
  render()
}

function classCodes() {
  const set = new Set()
  COLS.concat('roster').forEach((c) => data[c].forEach((r) => r.classCode && set.add(r.classCode)))
  return [...set].sort((a, b) => a.localeCompare(b, 'ko', { numeric: true }))
}

/* ---------- 표 만들기 ---------- */
const byClass = (col) => data[col].filter((r) => r.classCode === classCode)
const byWho = (a, b) => a.localeCompare(b, 'ko', { numeric: true })

// 지금 반의 who → 등록된 이름들 (중복 없이, 등록한 순서)
function rosterNames() {
  const m = {}
  byClass('roster').forEach((r) => {
    const name = String(r.name || '').trim()
    if (!r.who || !name) return
    const list = (m[r.who] = m[r.who] || [])
    if (!list.includes(name)) list.push(name)
  })
  return m
}
let names = {}
const label = (w) => (w && names[w] && names[w].length ? `${w} (${names[w].join(' / ')})` : w || '')

// 모둠마다 가장 최근에 제출한 편곡
function latestArrangements() {
  const m = {}
  byClass('arrangements').forEach((a) => {
    if (!m[a.group] || (m[a.group].version || 0) <= (a.version || 0)) m[a.group] = a
  })
  return Object.values(m).sort((a, b) => a.group.localeCompare(b.group, 'ko', { numeric: true }))
}

const reasonsText = (a) =>
  changedKeys(a.settings || {})
    .map((k) => `${elOf(k).name}=${short(k, a.settings[k])}${a.reasons && a.reasons[k] ? ': ' + a.reasons[k] : ' (이유 없음)'}`)
    .join(' / ')

function buildRows() {
  names = rosterNames()
  const arrs = latestArrangements()
  const guesses = byClass('guesses')
  const arrRows = arrs.map((a) => {
    const g = guesses.filter((x) => x.arrId === a.id)
    return [a.group, label(a.who), sceneOf(a.scene).name, a.emotion, reasonsText(a), `${g.filter((x) => x.correct).length}/${g.length}`]
  })

  const fbRows = byClass('feedback').map((f) => [label(f.who), f.arrGroup, sceneOf(f.guess).name, elOf(f.element).name, f.heard, f.compare])

  const ans = {}
  byClass('analyses').forEach((x) => { ans[x.group] = x }) // 모둠마다 마지막 저장
  const anRows = Object.values(ans)
    .sort((a, b) => a.group.localeCompare(b.group, 'ko', { numeric: true }))
    .map((x) => {
      const v = Object.values(x.labels || {})
      return [x.group, label(x.who), v.filter((y) => y === 'setting').length, v.filter((y) => y === 'listener').length, x.q1, x.q2, x.q3]
    })

  const refl = {}
  byClass('reflections').forEach((x) => { refl[x.who] = x })
  const expCount = {}
  byClass('experiments').forEach((e) => { expCount[e.who] = (expCount[e.who] || 0) + 1 })
  // 이름만 등록하고 아직 활동하지 않은 학생도 보이게 roster를 포함
  const people = [...new Set(Object.keys(expCount).concat(Object.keys(refl), Object.keys(names)))].sort(byWho)
  const reRows = people.map((w) => [label(w), expCount[w] || 0, refl[w] ? refl[w].answer : '', refl[w] ? refl[w].why : ''])

  return {
    arr: { file: '편곡', head: ['모둠', '제출한 학생', '장면', '전달할 감정', '바꾼 요소와 이유', '퀴즈 전달'], rows: arrRows, wrap: [4] },
    fb: { file: '퀴즈이유', head: ['학생', '들은 모둠', '고른 장면', '요소', '어떻게 들렸나', '의도와 비교'], rows: fbRows, wrap: [4, 5] },
    an: { file: '모둠분석', head: ['모둠', '저장한 학생', '음악의 설정', '듣는 사람의 기준', '① 전달·헷갈린 장면', '② 요소와 우리 설정', '③ 판단'], rows: anRows, wrap: [4, 5, 6] },
    re: { file: '성찰', head: ['학생', '2차시 기록 수', '작곡가는?', '이유'], rows: reRows, wrap: [3] },
  }
}

function tableHTML(t) {
  const body = t.rows.length
    ? t.rows.map((r) => `<tr>${r.map((v, i) => `<td${t.wrap.includes(i) ? ' class="wrap"' : ''}>${esc(v)}</td>`).join('')}</tr>`).join('')
    : `<tr><td colspan="${t.head.length}" class="muted">아직 없어요</td></tr>`
  return `<div class="table-wrap"><table class="cmp"><thead><tr>${t.head.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${body}</tbody></table></div>`
}

/* ---------- CSV ---------- */
function csvCell(v) {
  let s = String(v == null ? '' : v)
  // 학생이 쓴 글이 엑셀에서 수식으로 실행되지 않도록
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s
  return `"${s.replace(/"/g, '""')}"`
}
function downloadCSV(name, rows) {
  const csv = rows.map((r) => r.map(csvCell).join(',')).join('\r\n')
  const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' }) // BOM: 엑셀에서 한글이 깨지지 않게
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}

/* ---------- 화면 ---------- */
function render() {
  const codes = classCodes()
  if (!codes.length) {
    main.innerHTML = `<div class="card center"><h3>아직 학생 기록이 없어요</h3><p class="muted">학생들이 반 코드를 입력하고 활동하면 여기에 모여요.</p>
      <div class="btn-row center"><button class="btn" id="reload" type="button">🔄 새로 불러오기</button></div></div>`
    $('#reload').onclick = loadAndRender
    return
  }
  const T = buildRows()
  const dups = Object.entries(names).filter(([, list]) => list.length > 1).sort(([x], [y]) => byWho(x, y))
  const warnings = []
  if (rosterError) {
    warnings.push(`학생 이름 명단(roster)을 읽지 못해 이름 없이 보여 줘요. Firestore 규칙의 관리자 UID를 확인해 주세요. <span class="muted small">(${esc(rosterError)})</span>`)
  }
  if (dups.length) {
    warnings.push(`같은 반·모둠·번호에 이름이 두 개 이상 등록됐어요. 학생이 번호를 잘못 골랐는지 확인해 주세요.
      <ul>${dups.map(([w, list]) => `<li><b>${esc(w)}</b>: ${list.map(esc).join(', ')}</li>`).join('')}</ul>`)
  }
  const card = (key, title) => `<div class="card">
      <div class="card-head"><h3>${title} <span class="pill">${T[key].rows.length}</span></h3>
        <button class="btn sm" type="button" data-csv="${key}">⬇ CSV</button></div>
      ${tableHTML(T[key])}</div>`

  main.innerHTML = `
    <div class="hero"><div><h2>👩‍🏫 학생 기록 모아 보기</h2><p>평가 근거가 되는 학생 기록을 반별로 봐요. 느낌과 정답 여부는 평가하지 않아요.</p></div>
      <div class="toolbar">
        <label>반 코드 <select id="classSel">${codes.map((c) => `<option ${c === classCode ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select></label>
        <button class="btn" id="reload" type="button">🔄 새로 불러오기</button>
        <button class="btn primary" id="csvAll" type="button">⬇ CSV 모두 받기</button>
      </div></div>
    ${warnings.map((w) => `<div class="warn-box" role="alert">⚠️ ${w}</div>`).join('')}
    ${card('arr', '🎬 편곡 설정과 이유 (모둠)')}
    ${card('fb', '🕵️ 퀴즈에서 쓴 이유 (개인)')}
    ${card('an', '🔎 이유 분석과 판단 (모둠)')}
    ${card('re', '🎲 성찰과 2차시 기록 수 (개인)')}`

  $('#classSel').onchange = (e) => { classCode = e.target.value; render() }
  $('#reload').onclick = loadAndRender
  const dl = (key) => downloadCSV(`${T[key].file}_${classCode}.csv`, [T[key].head].concat(T[key].rows))
  main.querySelectorAll('[data-csv]').forEach((b) => { b.onclick = () => dl(b.dataset.csv) })
  $('#csvAll').onclick = () => ['arr', 'fb', 'an', 're'].forEach((k, i) => setTimeout(() => dl(k), i * 300))
}
