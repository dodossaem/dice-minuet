/* 데이터 저장소
 * - .env에 Firebase 설정이 있으면 Firestore에 저장합니다 (반 전체 공유 모드).
 * - 설정이 없으면 이 브라우저에만 저장하는 '체험 모드'로 동작합니다 (예시 모둠 A~F 기록 포함).
 * 컬렉션 (reference/README.md '저장하는 데이터'), 모든 기록에 classCode·group·who·ts가 들어갑니다.
 *   minuets       1차시 주사위 결과
 *   experiments   2차시 요소 기록 (원곡 느낌, 예상, 바꾼 곡 느낌)
 *   arrangements  3차시 모둠 편곡 (장면, 전달할 감정, 설정, 요소별 이유)
 *   guesses       장면 퀴즈 답 (고른 장면, 의도와 같은지)
 *   feedback      다르게 고른 경우 이유 (요소, 어떻게 들렸는지, 의도와 비교)
 *   analyses      모둠별 분석 (받은 이유 분류, 탐구 질문 ①~③)
 *   reflections   "작곡가는 누구인가" 성찰
 */
import { collection, addDoc, getDocs, query, where } from 'firebase/firestore'
import { db } from './firebase.js'
import { DEFAULT_SETTINGS, SCENES, randomChoices } from './music.js'

/* ---------- Firestore (db가 없으면 체험 모드) ---------- */
export function mode() {
  return db ? 'firebase' : 'local'
}

export async function add(col, data) {
  const rec = { ts: Date.now(), ...data }
  if (db) {
    const ref = await addDoc(collection(db, col), rec)
    return { ...rec, id: ref.id }
  }
  rec.id = uid()
  ;(mem[col] = mem[col] || []).push(rec)
  write(mem)
  return rec
}

export async function list(col, classCode) {
  if (db) {
    const snap = await getDocs(query(collection(db, col), where('classCode', '==', classCode)))
    return snap.docs.map((d) => ({ ...d.data(), id: d.id })).sort((a, b) => a.ts - b.ts)
  }
  return (mem[col] || []).filter((r) => r.classCode === classCode)
}

/* ---------- 체험 모드 (localStorage) ---------- */
const LS_KEY = 'dsm-data-v2'

function read() {
  try {
    return JSON.parse(localStorage.getItem(LS_KEY)) || {}
  } catch (e) {
    return {}
  }
}

function write(d) {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(d))
  } catch (e) {
    /* 저장 공간이 없거나 막혀 있으면 무시 */
  }
}

const mem = read()
function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7)
}

/* 체험 모드용 예시 데이터: 가상의 예시 모둠 A~F (실제 모둠 1~8모둠과 겹치지 않음) */
export function seedDemo(classCode) {
  const flag = 'seeded:' + classCode;
  if (mem[flag]) return false;
  let seed = 11;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const groups = ['A모둠', 'B모둠', 'C모둠', 'D모둠', 'E모둠', 'F모둠'];
  const members = [1, 2, 3, 4];
  const t0 = Date.now() - 86400000;
  const base = { classCode, sample: true };
  const D = DEFAULT_SETTINGS;

  const plans = {
    chase:    { emotion: '긴장된', settings: { tempo: 'fast', mode: 'minor', dyn: 'f', reg: 'mid', timbre: 'strings', acc: 'arp' },
      reasons: { tempo: '내 기록에서 빠르게 했을 때 가장 긴장되는 쪽으로 움직였다.', mode: '단조로 바꾸니 쫓기는 불안한 느낌이 났다.', dyn: '세게 하면 숨이 차는 느낌이 커졌다.', timbre: '현악기 소리가 영화 추격 장면 같았다.', acc: '분산화음이 발걸음처럼 계속 움직였다.' } },
    horror:   { emotion: '무서운', settings: { tempo: 'mid', mode: 'minor', dyn: 'p', reg: 'low', timbre: 'strings', acc: 'sustain' },
      reasons: { mode: '단조로 바꾸면 어두워졌다.', dyn: '여리게 해서 몰래 다가오는 느낌을 냈다.', reg: '낮게 하면 무겁고 무서워졌다.', timbre: '현악기가 으스스했다.', acc: '반주를 길게 끌어서 긴장이 풀리지 않게 했다.' } },
    morning:  { emotion: '평화로운', settings: { tempo: 'mid', mode: 'major', dyn: 'p', reg: 'high', timbre: 'musicbox', acc: 'arp' },
      reasons: { dyn: '여리게 해서 조용한 아침 같았다.', reg: '높은 음이 햇살처럼 밝았다.', timbre: '오르골 소리가 편안했다.', acc: '분산화음이 새소리처럼 들렸다.' } },
    farewell: { emotion: '슬픈', settings: { tempo: 'slow', mode: 'minor', dyn: 'p', reg: 'mid', timbre: 'piano', acc: 'sustain' },
      reasons: { tempo: '느리게 하니 천천히 걸어가는 느낌이었다.', mode: '단조로 하니 슬퍼졌다.', dyn: '여리게 해서 조용히 인사하는 느낌을 냈다.', acc: '반주를 길게 해서 여운이 남게 했다.' } },
    festival: { emotion: '신나는', settings: { tempo: 'fast', mode: 'major', dyn: 'f', reg: 'mid', timbre: 'chip', acc: 'waltz' },
      reasons: { tempo: '빠르게 하니 뛰어다니는 느낌이었다.', dyn: '세게 해서 들뜬 분위기를 냈다.', timbre: '8비트 소리가 게임처럼 신났다.' } },
    mystery:  { emotion: '신비로운', settings: { tempo: 'slow', mode: 'major', dyn: 'p', reg: 'high', timbre: 'musicbox', acc: 'sustain' },
      reasons: { tempo: '느리게 해서 조심스럽게 걷는 느낌을 냈다.', reg: '높게 하니 반짝이는 빛 같았다.', timbre: '오르골 소리가 신비로웠다.', acc: '반주를 길게 해서 안개처럼 퍼지게 했다.' } }
  };
  // 헷갈리기 쉬운 장면과, 그때 듣는 사람이 남기는 이유
  const confuse = {
    chase:    { alt: 'horror', p: 0.35, fb: [['mode', '단조라서 쫓긴다기보다 무서운 느낌이 먼저 들었다.'], ['timbre', '현악기 소리가 공포 영화 같았다.'], ['timbre', '나는 공포 영화를 자주 봐서 현악기만 나오면 무섭게 느껴진다.'], ['acc', '분산화음이 발소리보다 누가 몰래 다가오는 소리 같았다.']] },
    horror:   { alt: 'farewell', p: 0.4, fb: [['dyn', '여리고 조용해서 무섭다기보다 슬프게 들렸다.'], ['acc', '길게 끄는 반주가 이별 장면처럼 들렸다.'], ['reg', '낮은 소리가 나한테는 무섭기보다 차분하게 느껴졌다.']] },
    morning:  { alt: 'mystery', p: 0.35, fb: [['timbre', '오르골 소리가 신비로운 숲 같았다.'], ['reg', '높은 음이 반짝여서 신비롭게 들렸다.'], ['timbre', '오르골은 동화 속 장면이 떠올라서 아침보다 신비로웠다.']] },
    farewell: { alt: 'horror', p: 0.2, fb: [['mode', '단조가 어두워서 무섭게 들렸다.'], ['acc', '반주가 계속 끌려서 불안했다.']] },
    festival: { alt: 'chase', p: 0.15, fb: [['tempo', '너무 빨라서 쫓기는 느낌이 들었다.'], ['timbre', '8비트 소리가 게임에서 도망칠 때 음악 같았다.']] },
    mystery:  { alt: 'morning', p: 0.3, fb: [['mode', '장조라서 신비롭다기보다 밝은 아침 같았다.'], ['reg', '높은 음이 상쾌해서 아침처럼 들렸다.']] }
  };

  const recs = { arrangements: [], guesses: [], feedback: [] };
  const scenes = SCENES.map(s => s.id);
  const fbTurn = {};   // 이유를 돌아가며 골라 같은 문장이 반복되지 않게 함
  groups.forEach((g, gi) => {
    const sc = scenes[gi], pl = plans[sc];
    recs.arrangements.push(Object.assign({ id: uid(), ts: t0 + gi, group: g, who: g + '-1번', scene: sc, version: 1,
      emotion: pl.emotion, choices: randomChoices(), settings: Object.assign({}, D, pl.settings), reasons: pl.reasons }, base));
  });
  recs.arrangements.forEach(a => {
    groups.forEach(g => {
      if (g === a.group) return;
      members.forEach(m => {
        const c = confuse[a.scene];
        const wrong = rnd() < c.p;
        const guess = wrong ? c.alt : a.scene;
        const who = `${g}-${m}번`;
        const gid = uid();
        recs.guesses.push(Object.assign({ id: gid, ts: t0 + 5000, group: g, who, arrId: a.id, arrGroup: a.group,
          scene: a.scene, guess, correct: !wrong }, base));
        if (wrong) {
          const turn = fbTurn[a.id] = (fbTurn[a.id] || 0) + 1;
          const [element, heard] = c.fb[(turn - 1) % c.fb.length];
          recs.feedback.push(Object.assign({ id: uid(), ts: t0 + 6000, group: g, who, arrId: a.id, arrGroup: a.group,
            guessId: gid, guess, element, heard, compare: '' }, base));
        }
      });
    });
  });
  Object.keys(recs).forEach(k => { mem[k] = (mem[k] || []).concat(recs[k]); });
  mem[flag] = true;
  write(mem);
  return true;
}

export function clearSamples(classCode) {
  Object.keys(mem).forEach(k => {
    if (Array.isArray(mem[k])) mem[k] = mem[k].filter(r => !(r.sample && r.classCode === classCode));
  });
  mem['seeded:' + classCode] = true;
  write(mem);
}
