/* 교사 화면 (teacherMonitor.html)
 * Google 로그인 → VITE_ADMIN_UIDS에 있는 UID만 학생 기록을 봅니다.
 * 채점하는 심사위원은 선생님이 만든 임시 입장 코드로 들어와 보기·CSV만 합니다 (아래 '로그인' 참고).
 * 편곡 이유, 퀴즈 이유, 모둠 분석, 성찰을 반별 표로 보여 주고 CSV로 내려받습니다.
 * 학생 이름은 roster 컬렉션(관리자만 읽기)에서 읽어 '1모둠-2번 (이름)'처럼 붙입니다.
 */
import './style.css'
import './teacher.css'
import { getAuth, GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signInWithRedirect, signInAnonymously, signOut } from 'firebase/auth'
import { collection, getDocs, doc, getDoc, setDoc, deleteDoc, serverTimestamp, Timestamp } from 'firebase/firestore'
import { app, db } from './firebase.js'
import { adminUids } from './firebaseConfig.js'
import { $, esc, toast } from './ui.js'
import { sceneOf, elOf, settingShort, changedKeys } from './labels.js'
import { ARR_ELEMENTS } from './music.js'

const main = $('#main')
const COLS = ['arrangements', 'guesses', 'feedback', 'analyses', 'reflections', 'experiments']
let data = null // { 컬렉션: [기록] } — 모든 반
let classCode = null
let rosterError = null // roster를 읽지 못했을 때 (예: Firestore 규칙 미적용)

/* ---------- 로그인 ----------
 * 선생님: Google 로그인 + VITE_ADMIN_UIDS
 * 심사위원: 선생님이 만든 8자리 입장 코드 (Firebase 익명 로그인 + Firestore 규칙이 코드·기한을 확인)
 *   reviewAccess/current { code, expiresAt, showNames, ts }  ← 선생님만 만들고 지움
 *   reviewers/{익명 UID} { code, ts }                         ← 심사위원이 맞는 코드를 넣으면 만들어짐
 *   심사위원은 보기와 CSV만 가능, 이름은 선생님이 '이름 보여 주기'를 켰을 때만 보임
 */
const CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789' // 헷갈리는 0·O·1·I·L은 뺌
const DAYS = [1, 3, 7]
let auth = null
let role = null // 'admin' | 'reviewer'
let access = null // 선생님: 지금 입장 코드, 심사위원: 기한·이름 공개 여부
let reviewerCount = 0
let entering = false // 코드로 입장하는 중 (로그인 직후 상태 변화는 입장 함수가 처리)
let expiryTimer = null
let notice = '' // 로그아웃시킨 이유 (로그인 화면이 다시 그려져도 남김)

function showMessage(html) {
  main.innerHTML = `<div class="card center narrow">${html}</div>`
}
const normCode = (s) => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '')
const showCode = (c) => `${c.slice(0, 4)}-${c.slice(4)}`
const dateText = (ms) =>
  new Date(ms).toLocaleString('ko-KR', { month: 'long', day: 'numeric', weekday: 'short', hour: '2-digit', minute: '2-digit' })
function newCode() {
  const r = new Uint32Array(8)
  crypto.getRandomValues(r)
  return [...r].map((n) => CODE_CHARS[n % CODE_CHARS.length]).join('')
}

// 심사위원을 내보내고 이유를 로그인 화면에 보여 줌
async function kick(msg) {
  notice = msg
  loginScreen(msg)
  await signOut(auth).catch(() => {})
}

function loginScreen(note = '') {
  $('#account').innerHTML = ''
  data = null
  role = null
  showMessage(`${note ? `<p class="warn-box">${note}</p>` : ''}
    <h3>👩‍🏫 선생님</h3><p class="muted">교사 Google 계정으로 로그인하세요.</p>
    <div class="btn-row center"><button class="btn primary" id="loginBtn" type="button">Google로 로그인</button></div>
    <hr class="split">
    <h3>🔑 심사위원 입장</h3><p class="muted">선생님께 받은 입장 코드 8자리를 넣어 주세요. 기록을 보고 CSV로 받을 수만 있어요.</p>
    <form id="codeForm" class="code-form">
      <label for="codeIn" class="sr-only">입장 코드</label>
      <input id="codeIn" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="12" placeholder="예: K7QX-M2PA">
      <button class="btn" id="codeBtn" type="submit">입장하기</button>
    </form>`)
  $('#loginBtn').onclick = loginGoogle
  $('#codeForm').onsubmit = (e) => { e.preventDefault(); enterWithCode($('#codeIn').value) }
}

async function loginGoogle() {
  const provider = new GoogleAuthProvider()
  provider.setCustomParameters({ prompt: 'select_account' })
  notice = ''
  try {
    if (auth.currentUser && auth.currentUser.isAnonymous) await signOut(auth)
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

async function enterWithCode(raw) {
  const code = normCode(raw)
  notice = ''
  if (code.length !== 8) { toast('입장 코드 8자리를 넣어 주세요.'); $('#codeIn').focus(); return }
  const btn = $('#codeBtn')
  btn.disabled = true
  entering = true
  try {
    const user = auth.currentUser && auth.currentUser.isAnonymous ? auth.currentUser : (await signInAnonymously(auth)).user
    await setDoc(doc(db, 'reviewers', user.uid), { code, ts: serverTimestamp() })
    await startReviewer(user)
  } catch (e) {
    console.error(e)
    const msg = e.code === 'auth/operation-not-allowed' || e.code === 'auth/admin-restricted-operation'
      ? '심사위원 입장이 아직 켜져 있지 않아요. 선생님께 알려 주세요. (Firebase 익명 로그인 꺼짐)'
      : '입장 코드가 맞지 않거나 기한이 지났어요. 선생님께 코드를 다시 확인해 주세요.'
    await kick(msg)
  } finally {
    entering = false
  }
}

async function startReviewer(user) {
  let snap
  try {
    snap = await getDoc(doc(db, 'reviewAccess', 'current'))
  } catch (e) {
    snap = null
  }
  if (!snap || !snap.exists()) {
    await kick('입장 기한이 지났거나 선생님이 입장을 끝냈어요. 새 입장 코드를 받아 주세요.')
    return
  }
  const a = snap.data()
  role = 'reviewer'
  access = { expiresAt: a.expiresAt.toMillis(), showNames: !!a.showNames }
  $('#account').innerHTML = `<span class="role-tag">🔑 심사위원 보기 · ${esc(dateText(access.expiresAt))}까지</span>
    <button class="btn sm ghost" id="logoutBtn" type="button">나가기</button>`
  $('#logoutBtn').onclick = async () => {
    await deleteDoc(doc(db, 'reviewers', user.uid)).catch(() => {})
    await signOut(auth)
  }
  // 기한이 되면 화면을 닫음 (Firestore 규칙도 그때부터 막음)
  clearTimeout(expiryTimer)
  const left = access.expiresAt - Date.now()
  if (left < 2 ** 31 - 1) {
    expiryTimer = setTimeout(async () => {
      await kick('입장 기한이 끝났어요. 더 봐야 하면 선생님께 새 입장 코드를 받아 주세요.')
    }, Math.max(0, left))
  }
  loadAndRender()
}

function startAdmin(user) {
  role = 'admin'
  $('#account').innerHTML = `${user.photoURL ? `<img src="${esc(user.photoURL)}" alt="" referrerpolicy="no-referrer">` : ''}<span>${esc(user.email || user.displayName || '')}</span>
    <button class="btn sm ghost" id="logoutBtn" type="button">로그아웃</button>`
  $('#logoutBtn').onclick = () => signOut(auth)
  loadAndRender()
}

if (!app || !db) {
  showMessage('<h3>Firebase 설정이 없어요</h3><p class="muted">프로젝트 맨 위 폴더의 .env에 VITE_FIREBASE_* 값을 넣고 다시 실행해 주세요.</p>')
} else {
  auth = getAuth(app)
  onAuthStateChanged(auth, (user) => {
    clearTimeout(expiryTimer)
    if (!user) { loginScreen(notice); return }
    if (user.isAnonymous) {
      if (!entering) startReviewer(user) // 새로 고침해도 기한 안이면 그대로 입장
      return
    }
    if (!adminUids.includes(user.uid)) {
      $('#account').innerHTML = `<span>${esc(user.email || '')}</span> <button class="btn sm ghost" id="logoutBtn" type="button">로그아웃</button>`
      $('#logoutBtn').onclick = () => signOut(auth)
      showMessage(`<h3>🚫 교사 계정이 아닙니다</h3>
        <p class="muted">이 계정의 UID를 복사해 프로젝트 맨 위 폴더 .env의 <b>VITE_ADMIN_UIDS</b>에 넣고 다시 실행(배포)하세요. 여러 명이면 쉼표로 구분해요.
        심사위원이라면 로그아웃한 뒤 선생님께 받은 입장 코드로 들어오세요.</p>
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
    startAdmin(user)
  })
}

/* ---------- 심사위원 입장 코드 (선생님만) ---------- */
async function loadAccess() {
  access = null
  reviewerCount = 0
  try {
    const snap = await getDoc(doc(db, 'reviewAccess', 'current'))
    if (snap.exists()) {
      const a = snap.data()
      access = { code: a.code, expiresAt: a.expiresAt.toMillis(), showNames: !!a.showNames }
      const rs = await getDocs(collection(db, 'reviewers'))
      reviewerCount = rs.docs.filter((d) => d.data().code === a.code).length
    }
  } catch (e) {
    console.error(e) // 규칙을 아직 올리지 않았으면 카드에 안내
    access = { error: e.code || e.message }
  }
}

function accessCardHTML() {
  if (access && access.error) {
    return `<div class="card access-card"><h3>🔑 심사위원 임시 입장</h3>
      <p class="muted">입장 코드를 읽지 못했어요. 새 Firestore 규칙(firestore.rules)을 올렸는지 확인해 주세요. <span class="small">(${esc(access.error)})</span></p></div>`
  }
  const live = access && access.expiresAt > Date.now()
  if (live) {
    return `<div class="card access-card on">
      <div class="card-head"><h3>🔑 심사위원 임시 입장 <span class="pill">켜짐</span></h3>
        <span class="muted small">들어온 심사위원 ${reviewerCount}명</span></div>
      <div class="access-row">
        <div><div class="muted small">입장 코드</div><div class="access-code" id="accessCode">${showCode(access.code)}</div></div>
        <div><div class="muted small">기한</div><b>${esc(dateText(access.expiresAt))}까지</b></div>
        <div><div class="muted small">학생 이름</div><b>${access.showNames ? '보여 줌' : '숨김 (모둠·번호만)'}</b></div>
      </div>
      <p class="muted small">이 주소와 코드를 심사위원께 전해 주세요. 심사위원은 보기와 CSV 받기만 할 수 있어요.</p>
      <div class="btn-row">
        <button class="btn" id="copyAccess" type="button">📋 주소와 코드 복사</button>
        <button class="btn" id="renewAccess" type="button">🔄 새 코드로 바꾸기</button>
        <button class="btn ghost" id="endAccess" type="button">⛔ 지금 입장 끝내기</button>
      </div>
      <p class="muted small">새 코드로 바꾸거나 입장을 끝내면, 들어와 있던 심사위원도 바로 볼 수 없게 돼요.</p></div>`
  }
  return `<div class="card access-card">
    <h3>🔑 심사위원 임시 입장 ${access ? '<span class="pill">기한 지남</span>' : ''}</h3>
    <p class="muted">Google 계정 없이, 입장 코드만으로 이 화면을 볼 수 있게 해요. 기한이 지나면 저절로 막혀요.</p>
    <div class="access-row">
      <label>기한 <select id="accessDays">${DAYS.map((d) => `<option value="${d}" ${d === 3 ? 'selected' : ''}>${d}일</option>`).join('')}</select></label>
      <label class="switch"><input type="checkbox" id="accessNames"> 심사위원에게 학생 이름도 보여 주기</label>
    </div>
    <div class="btn-row"><button class="btn primary" id="makeAccess" type="button">입장 코드 만들기</button></div></div>`
}

async function saveAccess(days, showNames) {
  const code = newCode()
  await setDoc(doc(db, 'reviewAccess', 'current'), {
    code, showNames, ts: serverTimestamp(), expiresAt: Timestamp.fromMillis(Date.now() + days * 86400000),
  })
}

function bindAccessCard() {
  const run = async (fn, okMsg) => {
    try {
      await fn()
      toast(okMsg)
    } catch (e) {
      console.error(e)
      toast('바꾸지 못했어요. (' + (e.code || e.message) + ')')
    }
    await loadAccess()
    render()
  }
  if ($('#makeAccess')) {
    $('#makeAccess').onclick = () => run(() => saveAccess(+$('#accessDays').value, $('#accessNames').checked), '입장 코드를 만들었어요.')
  }
  if ($('#renewAccess')) {
    $('#renewAccess').onclick = () => {
      if (!confirm('새 코드로 바꾸면 지금 들어와 있는 심사위원은 바로 나가게 돼요. 바꿀까요?')) return
      const days = Math.max(1, Math.round((access.expiresAt - Date.now()) / 86400000))
      run(() => saveAccess(days, access.showNames), '새 입장 코드를 만들었어요.')
    }
  }
  if ($('#endAccess')) {
    $('#endAccess').onclick = () => {
      if (!confirm('심사위원 입장을 지금 끝낼까요? 들어와 있는 심사위원도 바로 볼 수 없게 돼요.')) return
      run(() => deleteDoc(doc(db, 'reviewAccess', 'current')), '심사위원 입장을 끝냈어요.')
    }
  }
  if ($('#copyAccess')) {
    $('#copyAccess').onclick = async () => {
      const url = location.origin + location.pathname
      const text = `주사위 미뉴에트 교사 화면(심사위원 보기)\n${url}\n입장 코드: ${showCode(access.code)}\n기한: ${dateText(access.expiresAt)}까지`
      try {
        await navigator.clipboard.writeText(text)
        toast('주소와 코드를 복사했어요.')
      } catch (e) {
        toast('복사하지 못했어요. 코드를 직접 적어 전해 주세요.')
      }
    }
  }
}

/* ---------- 불러오기 ---------- */
async function loadAndRender() {
  showMessage('<p class="muted">학생 기록을 불러오는 중…</p>')
  try {
    if (role === 'reviewer') {
      const ok = await getDoc(doc(db, 'reviewAccess', 'current')) // 기한이 지났거나 끝났으면 여기서 막힘
      if (!ok.exists()) throw new Error('access ended')
    }
    const lists = await Promise.all(COLS.map((c) => getDocs(collection(db, c))))
    data = {}
    COLS.forEach((c, i) => {
      data[c] = lists[i].docs.map((d) => ({ ...d.data(), id: d.id })).sort((a, b) => (a.ts || 0) - (b.ts || 0))
    })
    // 이름 명단은 따로: 읽지 못해도 나머지 기록은 보여 줌. 이름을 숨긴 심사위원은 읽지 않음
    rosterError = null
    data.roster = []
    if (role === 'admin' || (access && access.showNames)) {
      try {
        data.roster = (await getDocs(collection(db, 'roster'))).docs.map((d) => d.data())
      } catch (e) {
        console.error(e)
        rosterError = e.code || e.message
      }
    }
    if (role === 'admin') await loadAccess()
  } catch (e) {
    console.error(e)
    if (role === 'reviewer') {
      await kick('입장 기한이 지났거나 선생님이 입장을 끝냈어요. 새 입장 코드를 받아 주세요.')
      return
    }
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

// 편곡의 10요소 설정 전체 (예전 기록은 없는 요소를 원곡 값으로)
const settingsText = (a) => ARR_ELEMENTS.map((e) => `${e.name} ${settingShort(a.settings || {}, e.key)}`).join(' · ')

const reasonsText = (a) =>
  changedKeys(a.settings || {})
    .map((k) => `${elOf(k).name}=${settingShort(a.settings, k)}${a.reasons && a.reasons[k] ? ': ' + a.reasons[k] : ' (이유 없음)'}`)
    .join(' / ')

function buildRows() {
  names = rosterNames()
  const arrs = latestArrangements()
  const guesses = byClass('guesses')
  const arrRows = arrs.map((a) => {
    const g = guesses.filter((x) => x.arrId === a.id)
    return [a.group, label(a.who), sceneOf(a.scene).name, a.minuetTitle ? `${a.minuetTitle}${a.minuetWho ? ' — ' + label(a.minuetWho) : ''}` : '', a.emotion, settingsText(a), reasonsText(a), `${g.filter((x) => x.correct).length}/${g.length}`]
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
    arr: { file: '편곡', head: ['모둠', '제출한 학생', '장면', '모둠 곡 (만든 학생)', '전달할 감정', '설정 (10요소)', '바꾼 요소와 이유', '퀴즈 전달'], rows: arrRows, wrap: [3, 5, 6] },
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
    main.innerHTML = `${role === 'admin' ? accessCardHTML() : ''}<div class="card center"><h3>아직 학생 기록이 없어요</h3><p class="muted">학생들이 반 코드를 입력하고 활동하면 여기에 모여요.</p>
      <div class="btn-row center"><button class="btn" id="reload" type="button">🔄 새로 불러오기</button></div></div>`
    $('#reload').onclick = loadAndRender
    if (role === 'admin') bindAccessCard()
    return
  }
  const T = buildRows()
  const dups = Object.entries(names).filter(([, list]) => list.length > 1).sort(([x], [y]) => byWho(x, y))
  const warnings = []
  if (rosterError && role === 'admin') {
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

  const reviewerNote = role === 'reviewer'
    ? `<div class="card access-note">🔑 심사위원 보기예요. 기록을 보고 CSV로 받을 수 있어요.${access && access.showNames ? '' : ' 학생 이름은 숨기고 모둠·번호로만 보여 줘요.'}</div>`
    : ''
  main.innerHTML = `
    ${role === 'admin' ? accessCardHTML() : reviewerNote}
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

  if (role === 'admin') bindAccessCard()
  $('#classSel').onchange = (e) => { classCode = e.target.value; render() }
  $('#reload').onclick = loadAndRender
  const dl = (key) => downloadCSV(`${T[key].file}_${classCode}.csv`, [T[key].head].concat(T[key].rows))
  main.querySelectorAll('[data-csv]').forEach((b) => { b.onclick = () => dl(b.dataset.csv) })
  $('#csvAll').onclick = () => ['arr', 'fb', 'an', 're'].forEach((k, i) => setTimeout(() => dl(k), i * 300))
}
