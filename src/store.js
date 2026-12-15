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
import { ARR_DEFAULTS, randomChoices } from './music.js'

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
  const D = ARR_DEFAULTS;

  const plans = {
    musicbox:    { emotion: '신비로운', settings: { tempo: 132, dyn: 'p', art: 'staccato', melReg: 'high', timbre: 'musicbox', accTimbre: 'marimba', rev: 'room' },
      reasons: { tempo: '빠르게 해서 인형이 빙글빙글 도는 느낌을 냈다.', art: '스타카토로 끊으니 태엽 인형이 톡톡 움직이는 것 같았다.', melReg: '한 옥타브 위로 하니 작고 귀여운 느낌이 났다.', timbre: '오르골 소리 그대로가 장면에 딱 맞았다.', accTimbre: '마림바 반주가 통통 튀는 태엽 소리 같았다.', rev: '작은 방 울림으로 상자 안에서 울리는 느낌을 냈다.' } },
    rainbye:     { emotion: '슬픈', settings: { tempo: 76, dyn: 'mf', dynChange: 'dim', art: 'legato', mode: 'relminor', timbre: 'flute', accTimbre: 'organ', acc: 'sustain', rev: 'room' },
      reasons: { tempo: '느리게 해서 천천히 걸어가는 느낌을 냈다.', dynChange: '점점 여리게 해서 친구가 멀어지는 것 같게 했다.', art: '레가토로 이어서 아쉬운 마음이 이어지게 했다.', mode: '가단조로 하니 슬퍼졌다.', timbre: '플루트 소리가 쓸쓸했다.' } },
    ball:        { emotion: '웅장한', settings: { tempo: 132, dyn: 'ff', timbre: 'trumpet', accTimbre: 'organ', rev: 'hall' },
      reasons: { tempo: '빠르게 해서 춤추는 발걸음처럼 했다.', dyn: '아주 세게 해서 화려한 느낌을 냈다.', timbre: '트럼펫이 궁전 연주 같았다.', accTimbre: '오르간 반주가 궁전 홀처럼 웅장했다.', rev: '큰 홀 울림으로 넓은 궁전을 표현했다.' } },
    mansion:     { emotion: '무서운', settings: { tempo: 50, dyn: 'pp', mode: 'cminor', melReg: 'low', timbre: 'organ', accTimbre: 'organ', acc: 'sustain', rev: 'cave' },
      reasons: { mode: '다단조로 바꾸면 어두워졌다.', dyn: '아주 여리게 해서 몰래 걷는 느낌을 냈다.', melReg: '한 옥타브 아래로 하면 무겁고 무서워졌다.', timbre: '오르간 소리가 낡은 저택 같았다.', rev: '동굴 울림이 텅 빈 복도처럼 들렸다.' } },
    latemorning: { emotion: '긴장된', settings: { tempo: 184, dyn: 'p', dynChange: 'cresc', art: 'staccato', timbre: 'xylo', accTimbre: 'marimba' },
      reasons: { tempo: '아주 빠르게 해서 허둥지둥 뛰는 느낌을 냈다.', dynChange: '점점 세게 해서 점점 급해지게 했다.', art: '스타카토가 종종걸음처럼 들렸다.', timbre: '실로폰 소리가 통통 튀었다.', accTimbre: '마림바 반주가 발걸음 같았다.' } },
    snowforest:  { emotion: '평화로운', settings: { tempo: 76, dyn: 'p', art: 'legato', melReg: 'high', timbre: 'glock', accTimbre: 'piano', acc: 'arp', rev: 'hall' },
      reasons: { tempo: '느리게 해서 조용히 걷는 느낌을 냈다.', dyn: '여리게 해서 고요하게 했다.', melReg: '높은 음이 눈송이처럼 들렸다.', timbre: '글로켄슈필 소리가 눈 내리는 것 같았다.', acc: '펼침화음이 눈이 사르르 내리는 것 같았다.', rev: '울림을 넣어 넓은 숲을 표현했다.' } }
  };
  // 헷갈리기 쉬운 장면과, 그때 듣는 사람이 남기는 이유
  const confuse = {
    musicbox:    { alt: 'snowforest', p: 0.3, fb: [['timbre', '오르골 소리가 눈송이 내리는 것처럼 들렸다.'], ['melReg', '높은 음이 반짝여서 겨울 숲 같았다.'], ['rev', '울림이 있어서 넓은 곳처럼 느껴졌다.']] },
    rainbye:     { alt: 'mansion', p: 0.3, fb: [['mode', '단조라서 슬프기보다 으스스했다.'], ['timbre', '플루트 소리가 무섭게 들렸다.'], ['timbre', '나는 공포 영화를 자주 봐서 관악기 소리만 길게 나와도 무섭게 느껴진다.']] },
    ball:        { alt: 'award', p: 0.35, fb: [['dyn', '아주 세고 화려해서 시상식 같았다.'], ['rev', '큰 홀 울림이 체육관 같았다.'], ['tempo', '빨라서 신나는 축하 장면 같았다.']] },
    mansion:     { alt: 'rainbye', p: 0.25, fb: [['tempo', '느려서 무섭기보다 슬펐다.'], ['timbre', '오르간이 슬픈 노래 같았다.']] },
    latemorning: { alt: 'award', p: 0.3, fb: [['tempo', '아주 빨라서 운동회 같았다.'], ['dynChange', '점점 세져서 응원하는 느낌이었다.']] },
    snowforest:  { alt: 'hammock', p: 0.4, fb: [['tempo', '느리고 조용해서 잠드는 장면 같았다.'], ['timbre', '글로켄슈필 소리가 자장가처럼 들렸다.'], ['acc', '펼침화음이 해먹이 흔들리는 것 같았다.']] }
  };

  const recs = { arrangements: [], guesses: [], feedback: [] };
  const scenes = Object.keys(plans);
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
