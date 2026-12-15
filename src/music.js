/* 음악 데이터: 마디 조각, 화음, 요소 설정, 장면 카드
 * 선율 조각 42개와 반주는 이 수업을 위해 새로 작곡한 것입니다.
 * 음 표기: [MIDI 번호, 박 길이]  (60 = 가온 다, 1 = 4분음표)
 */
export const C4 = 60;

// 마디별 화음 (8마디, 3/4박자)
export const CHORDS = ['I', 'V', 'I', 'V', 'I', 'IV', 'V7', 'I'];

export const CHORD_TONES = {
  I:  { bass: 48, tones: [52, 55, 60] },
  V:  { bass: 43, tones: [55, 59, 62] },
  IV: { bass: 41, tones: [53, 57, 60] },
  V7: { bass: 43, tones: [53, 59, 62] }
};

// 1~7마디: 주사위 눈 1~6에 해당하는 선율 후보, 8마디: 고정(으뜸음 도)
export const FRAGMENTS = [
  [ // 1마디 (I)
    [[76, 1], [72, 1], [67, 1]],
    [[72, 1], [76, 1], [79, 1]],
    [[79, 2], [76, 1]],
    [[72, .5], [74, .5], [76, 1], [72, 1]],
    [[76, 1.5], [74, .5], [72, 1]],
    [[67, 1], [72, 1], [76, 1]]
  ],
  [ // 2마디 (V)
    [[74, 1], [71, 1], [67, 1]],
    [[71, 2], [74, 1]],
    [[79, 1], [77, .5], [76, .5], [74, 1]],
    [[74, .5], [72, .5], [71, 1], [67, 1]],
    [[67, 1], [71, 1], [74, 1]],
    [[74, 1.5], [72, .5], [71, 1]]
  ],
  [ // 3마디 (I)
    [[72, 1], [67, 1], [64, 1]],
    [[76, .5], [77, .5], [79, 1], [76, 1]],
    [[72, 2], [76, 1]],
    [[79, 1], [76, 1], [72, 1]],
    [[76, .5], [74, .5], [72, 1], [76, 1]],
    [[72, 1], [76, .5], [74, .5], [72, 1]]
  ],
  [ // 4마디 (V, 반종지)
    [[74, 3]],
    [[71, 3]],
    [[67, 3]],
    [[71, 1], [74, 2]],
    [[74, .5], [72, .5], [71, 2]],
    [[79, 1], [74, 2]]
  ],
  [ // 5마디 (I)
    [[76, 1], [79, 1], [76, 1]],
    [[72, 1.5], [74, .5], [76, 1]],
    [[79, .5], [77, .5], [76, 1], [72, 1]],
    [[76, 2], [72, 1]],
    [[72, .5], [76, .5], [79, 1], [84, 1]],
    [[67, .5], [69, .5], [72, 1], [76, 1]]
  ],
  [ // 6마디 (IV)
    [[77, 1], [81, 1], [77, 1]],
    [[72, 1], [77, 1], [81, 1]],
    [[81, 2], [77, 1]],
    [[77, .5], [76, .5], [77, 1], [72, 1]],
    [[69, 1], [72, 1], [77, 1]],
    [[84, 1], [81, 1], [77, 1]]
  ],
  [ // 7마디 (V7)
    [[74, 1], [77, 1], [71, 1]],
    [[79, 1], [77, 1], [74, 1]],
    [[71, 2], [74, 1]],
    [[77, .5], [76, .5], [74, 1], [71, 1]],
    [[67, 1], [71, 1], [77, 1]],
    [[74, 1.5], [72, .5], [71, 1]]
  ],
  [ // 8마디 (I, 완전종지) 고정
    [[72, 3]]
  ]
];

// 음악 요소와 선택값. 첫 번째 값이 '원곡' 설정입니다.
export const ELEMENTS = [
  { key: 'tempo', name: '빠르기', icon: '⏱', options: [
    { v: 'mid', label: '보통 (♩=80)' }, { v: 'slow', label: '느리게 (♩=60)' }, { v: 'fast', label: '빠르게 (♩=132)' }] },
  { key: 'mode', name: '조성', icon: '🎼', options: [
    { v: 'major', label: '장조' }, { v: 'minor', label: '단조' }] },
  { key: 'dyn', name: '셈여림', icon: '🔊', options: [
    { v: 'mf', label: '메조 포르테 (mf)' }, { v: 'p', label: '여리게 (p)' }, { v: 'f', label: '세게 (f)' }] },
  { key: 'reg', name: '음역', icon: '↕', options: [
    { v: 'mid', label: '원래 음높이' }, { v: 'low', label: '한 옥타브 낮게' }, { v: 'high', label: '한 옥타브 높게' }] },
  { key: 'timbre', name: '음색', icon: '🎹', options: [
    { v: 'piano', label: '피아노' }, { v: 'musicbox', label: '오르골' }, { v: 'flute', label: '플루트' }, { v: 'chip', label: '8비트 전자음' }] },
  { key: 'acc', name: '반주 형태', icon: '🥁', options: [
    { v: 'waltz', label: '쿵짝짝 (왈츠)' }, { v: 'sustain', label: '길게 지속' }, { v: 'arp', label: '분산화음 (아르페지오)' }, { v: 'none', label: '반주 없음' }] }
];

export const DEFAULT_SETTINGS = {};
ELEMENTS.forEach(e => { DEFAULT_SETTINGS[e.key] = e.options[0].v; });

export const TEMPO_BPM = { slow: 60, mid: 80, fast: 132 };
export const DYN_GAIN = { pp: 0.18, p: 0.32, mf: 0.65, f: 1.0, ff: 1.3 };
export const REG_SHIFT = { low: -12, mid: 0, high: 12 };

/* 3차시 장면 음악(편곡)에서만 쓰는 요소 10개. 2차시는 위의 ELEMENTS(6개) 그대로.
 * 빠르기는 숫자(♩=52~168, 다섯 단계). 예전 기록의 'slow'·'mid'·'fast'나 슬라이더 숫자도 그대로 읽음.
 * q: 요소 이름 아래 작은 질문, sub: 선택지 옆 작은 설명
 */
export const TEMPO_MIN = 50;
export const TEMPO_MAX = 200;
export const ARR_ELEMENTS = [
  { key: 'tempo', name: '빠르기', q: '얼마나 빠르게?', icon: '⏱', options: [
    { v: 50, label: '아주 느리게', sub: 'Largo ♩=50' }, { v: 72, label: '느리게', sub: 'Andante ♩=72' },
    { v: 80, label: '보통', sub: 'Moderato ♩=80' }, { v: 132, label: '빠르게', sub: 'Allegro ♩=132' },
    { v: 184, label: '아주 빠르게', sub: 'Presto ♩=184' }] },
  { key: 'dyn', name: '셈여림', q: '얼마나 세게?', icon: '🔊', options: [
    { v: 'pp', label: 'pp', sub: '아주 여리게' }, { v: 'p', label: 'p', sub: '여리게' }, { v: 'mf', label: 'mf', sub: '조금 세게' },
    { v: 'f', label: 'f', sub: '세게' }, { v: 'ff', label: 'ff', sub: '아주 세게' }] },
  { key: 'dynChange', name: '셈여림 변화', q: '곡이 흐르는 동안', icon: '📈', options: [
    { v: 'none', label: '그대로' }, { v: 'cresc', label: '점점 세게', sub: 'cresc.' }, { v: 'dim', label: '점점 여리게', sub: 'dim.' }] },
  { key: 'mode', name: '조성', q: '밝게? 어둡게?', icon: '🎼', options: [
    { v: 'major', label: '장조', sub: '다장조 · 밝은 느낌' },
    { v: 'relminor', label: '단조: 가단조', sub: '나란한조 · 선율 전체를 3도 아래로' },
    { v: 'cminor', label: '단조: 다단조', sub: '같은으뜸음조 · 미·라·시를 반음 내림' }] },
  { key: 'acc', name: '반주 형태', q: '왼손이 하는 일', icon: '🥁', options: [
    { v: 'waltz', label: '쿵짝짝', sub: '왈츠' }, { v: 'arp', label: '펼침화음', sub: '흐르듯' },
    { v: 'sustain', label: '길게 누르기', sub: '화음을 길게' }, { v: 'none', label: '반주 없이', sub: '선율만' }] },
  { key: 'timbre', name: '선율 악기', q: '오른손 선율의 음색', icon: '🎹', options: [
    { v: 'piano', label: '피아노' }, { v: 'glock', label: '글로켄슈필' }, { v: 'xylo', label: '실로폰' }, { v: 'marimba', label: '마림바' },
    { v: 'musicbox', label: '오르골' }, { v: 'flute', label: '플루트' }, { v: 'clarinet', label: '클라리넷' }, { v: 'trumpet', label: '트럼펫' },
    { v: 'organ', label: '오르간' }] },
  { key: 'accTimbre', name: '반주 악기', q: '왼손 반주의 음색', icon: '🎻', options: [
    { v: 'piano', label: '피아노' }, { v: 'marimba', label: '마림바' },
    { v: 'organ', label: '오르간' }] },
  { key: 'melReg', name: '선율 높이', q: '오른손 선율을 어디서?', icon: '↕', options: [
    { v: 'low', label: '한 옥타브 아래' }, { v: 'mid', label: '원래 높이' }, { v: 'high', label: '한 옥타브 위' }] },
  { key: 'art', name: '아티큘레이션', q: '끊을까? 이을까?', icon: '✂️', options: [
    { v: 'normal', label: '보통' }, { v: 'staccato', label: '스타카토', sub: '짧게 끊기' }, { v: 'legato', label: '레가토', sub: '부드럽게 잇기' }] },
  { key: 'rev', name: '울림', q: '어디서 연주할까?', icon: '🏛️', options: [
    { v: 'none', label: '없음' }, { v: 'room', label: '작은 방' }, { v: 'hall', label: '큰 홀' }, { v: 'cave', label: '동굴' }] },
];
// 원곡 설정 (편곡을 시작할 때, '원곡으로 되돌리기')
export const ARR_DEFAULTS = {
  tempo: 80, dyn: 'mf', dynChange: 'none', mode: 'major', acc: 'waltz',
  timbre: 'piano', accTimbre: 'piano', melReg: 'mid', art: 'normal', rev: 'none',
};

export const tempoBpm = v => {
  if (typeof v === 'number' && isFinite(v)) return v;
  if (TEMPO_BPM[v]) return TEMPO_BPM[v];
  const n = Number(v);
  return isFinite(n) && n > 0 ? n : 80;
};
/* 2차시·예전 형식 설정도 지금 3차시 형식으로 (없는 요소는 원곡 값)
 *  예전 셈여림 'cresc'(p→f)·'decresc'(f→p) → 셈여림 + 셈여림 변화
 *  예전 '단조'(미·라만 내림) → 다단조, 예전 음역(reg) → 선율 높이, 예전 한 가지 음색 → 반주 악기에도 (반주 악기에 있으면)
 */
export const normalizeSettings = s => {
  const src = Object.assign({}, s || {});
  if (src.dyn === 'cresc') { src.dyn = 'p'; src.dynChange = src.dynChange || 'cresc'; }
  if (src.dyn === 'decresc') { src.dyn = 'f'; src.dynChange = src.dynChange || 'dim'; }
  if (src.mode === 'minor') src.mode = 'cminor';
  if (src.reg && !src.melReg) src.melReg = src.reg;
  // 뺀 악기(바이올린·하프·현악)로 저장된 예전 기록은 비슷한 악기로 바꿔 들려줌
  const MEL_SUB = { violin: 'flute', harp: 'piano', strings: 'flute', cello: 'organ' }, ACC_SUB = { harp: 'piano', strings: 'organ', violin: 'organ', cello: 'organ' };
  if (MEL_SUB[src.timbre]) src.timbre = MEL_SUB[src.timbre];
  if (ACC_SUB[src.accTimbre]) src.accTimbre = ACC_SUB[src.accTimbre];
  delete src.reg;
  if (!src.accTimbre && src.timbre) {
    const acc = ARR_ELEMENTS.find(e => e.key === 'accTimbre').options;
    src.accTimbre = acc.some(o => o.v === src.timbre) ? src.timbre : 'piano';
  }
  const n = Object.assign({}, ARR_DEFAULTS, src);
  // 예전 빠르기 단계(52·76·100·168)는 새 표준 빠르기로 맞춤
  const OLD_TEMPO = { 52: 50, 76: 72, 100: 80, 168: 184 };
  if (OLD_TEMPO[n.tempo]) n.tempo = OLD_TEMPO[n.tempo];
  n.tempo = Math.max(TEMPO_MIN, Math.min(TEMPO_MAX, Math.round(tempoBpm(n.tempo))));
  return n;
};

/* 8마디(완전종지)는 항상 '도-도'로 끝납니다.
 * 선율: 높은음자리표 도(C5) 점2분음표, 반주: 낮은음자리표 낮은 도(C3) 점2분음표 하나.
 * 주사위·반주 형태와 상관없이 고정 ('반주 없음'이면 선율 도만). 음역·음색·셈여림·빠르기는 똑같이 적용되고,
 * 도는 단조로 바꿔도 그대로입니다. 마지막 음은 FINAL_TAIL초만큼 더 울리며 사라집니다.
 */
export const FINAL_BAR = 7
export const FINAL_MELODY = 72 // C5
export const FINAL_BASS = 48 // C3
export const FINAL_TAIL = 1.6

// 3차시 장면 카드 8장 (그림은 sceneArt.js)
export const SCENES = [
  { id: 'musicbox',  emoji: '🎎', name: '오르골 속 작은 인형의 춤',       desc: '오르골 뚜껑을 열자 작은 인형이 빙글빙글 돌며 춤을 춘다.' },
  { id: 'rainbye',   emoji: '☔', name: '비 오는 날 친구와 헤어지는 길',  desc: '우산을 쓰고 걷던 길 끝에서 친구와 손을 흔들며 헤어진다.' },
  { id: 'ball',      emoji: '👑', name: '화려한 궁전 무도회',            desc: '샹들리에가 빛나는 궁전에서 사람들이 짝을 지어 춤을 춘다.' },
  { id: 'mansion',   emoji: '🕯️', name: '한밤중 낡은 저택의 복도',       desc: '촛불 하나를 들고 삐걱거리는 복도를 조심조심 걸어간다.' },
  { id: 'latemorning', emoji: '⏰', name: '늦잠 자서 허둥지둥 등굣길',   desc: '눈을 떠 보니 이미 늦었다! 빵을 물고 학교까지 뛰어간다.' },
  { id: 'hammock',   emoji: '🌌', name: '별이 쏟아지는 밤 해먹에서 잠들기', desc: '해먹이 살랑살랑 흔들리고, 하늘 가득한 별을 보다 스르르 잠든다.' },
  { id: 'award',     emoji: '🏆', name: '체육대회 우승 시상식',          desc: '우리 반이 우승! 시상대에 올라 트로피를 높이 든다.' },
  { id: 'snowforest', emoji: '❄️', name: '눈 내리는 조용한 숲',          desc: '소리 없이 눈이 쌓이는 숲, 발자국만 하나둘 남는다.' },
];
// 예전에 쓰던 장면 (이전 기록을 보여 줄 때만 씀. 고르기 화면에는 나오지 않음)
export const LEGACY_SCENES = [
  { id: 'chase',   emoji: '🏃', name: '추격 장면',      desc: '골목길에서 도둑을 쫓는 주인공. 숨이 차고 발걸음이 점점 빨라진다.' },
  { id: 'horror',  emoji: '👻', name: '공포 장면',      desc: '불 꺼진 학교 복도. 끝에서 누군가 천천히 다가오는 발소리가 들린다.' },
  { id: 'morning', emoji: '🌅', name: '평화로운 아침',  desc: '햇살이 들어오는 창가, 새소리와 함께 천천히 하루가 시작된다.' },
  { id: 'farewell',emoji: '🚉', name: '슬픈 이별',      desc: '기차역 플랫폼. 떠나는 친구에게 마지막 인사를 건넨다.' },
  { id: 'festival',emoji: '🎉', name: '신나는 축제',    desc: '학교 축제 날 운동장. 모두가 웃고 뛰어다니며 들떠 있다.' },
  { id: 'mystery', emoji: '🌲', name: '신비로운 숲',    desc: '안개 낀 숲속, 반짝이는 빛을 따라 조심스럽게 걸어 들어간다.' }
];

// 단조 변환: 미 → 미♭, 라 → 라♭ (시는 이끔음으로 유지 = 화성 단음계). 2차시 '단조'와 예전 기록
export function toMinor(midi) {
  const pc = ((midi % 12) + 12) % 12;
  if (pc === 4 || pc === 9) return midi - 1;
  return midi;
}
// 다단조(같은으뜸음조): 미·라·시를 반음 내림 (자연 단음계)
export function toCMinor(midi) {
  const pc = ((midi % 12) + 12) % 12;
  return pc === 4 || pc === 9 || pc === 11 ? midi - 1 : midi;
}
/* 가단조(나란한조): 다장조 음을 음계에서 3도 아래로 (도→라, 레→시, 미→도 …, 조표는 그대로 없음).
 * 딸림화음(V, V7) 마디에서는 솔을 솔♯으로 올려 가단조의 이끔음을 살림 (화성 단음계)
 */
const REL_DOWN = { 0: 3, 2: 3, 4: 4, 5: 3, 7: 3, 9: 4, 11: 4 };
export function toRelMinor(midi, bar) {
  const pc = ((midi % 12) + 12) % 12;
  const m = midi - (REL_DOWN[pc] || 3);
  const dominant = bar != null && (CHORDS[bar] === 'V' || CHORDS[bar] === 'V7');
  return dominant && ((m % 12) + 12) % 12 === 7 ? m + 1 : m;
}
// 조성 설정에 따라 음 하나를 바꿈 (소리와 악보가 함께 씀)
export function modeMap(mode) {
  if (mode === 'minor') return (m) => toMinor(m);
  if (mode === 'cminor') return (m) => toCMinor(m);
  if (mode === 'relminor') return (m, bar) => toRelMinor(m, bar);
  return (m) => m;
}

export function randomChoices() {
  return FRAGMENTS.slice(0, 7).map(() => 1 + Math.floor(Math.random() * 6));
}

/* 곡 데이터를 시간 순서의 음 목록으로 바꿉니다.
 * choices: 1~7마디 주사위 눈(1~6) 배열, null이면 그 마디는 비어 있음
 * 반환: { events:[{beat, dur, midi, part, bar}], totalBeats, bpm }
 */
export function buildSong(choices, settings, parts) {
  const s = Object.assign({}, DEFAULT_SETTINGS, settings || {});
  const p = Object.assign({ melody: true, acc: true }, parts || {});
  // reg: 2차시·예전 기록의 음역(선율과 반주 모두), melReg: 3차시 선율 높이(선율만)
  const shift = REG_SHIFT[s.reg] || 0;
  const melShift = shift + (REG_SHIFT[s.melReg] || 0);
  const mm = modeMap(s.mode);
  let bar = 0;
  const tr = m => mm(m, bar) + shift;
  const trMel = m => mm(m, bar) + melShift;
  const events = [];
  for (bar = 0; bar < 8; bar++) {
    const start = bar * 3;
    if (bar === FINAL_BAR) {
      // 도-도 마침: 반주 형태와 상관없이 고정, 음역(shift)은 적용
      if (p.melody) events.push({ beat: start, dur: 3, midi: trMel(FINAL_MELODY), part: 'mel', bar, final: true });
      if (p.acc && s.acc !== 'none') events.push({ beat: start, dur: 3, midi: tr(FINAL_BASS), part: 'acc', bar, final: true });
      continue;
    }
    if (p.melody) {
      const pick = choices[bar];
      if (pick) {
        let b = start;
        FRAGMENTS[bar][pick - 1].forEach(([m, d]) => {
          events.push({ beat: b, dur: d, midi: trMel(m), part: 'mel', bar });
          b += d;
        });
      }
    }
    if (p.acc && s.acc !== 'none') {
      const ch = CHORD_TONES[CHORDS[bar]];
      const tones = ch.tones.map(tr), bass = tr(ch.bass);
      if (s.acc === 'waltz') {
        events.push({ beat: start, dur: 1, midi: bass, part: 'acc', bar });
        [1, 2].forEach(k => tones.forEach(t => events.push({ beat: start + k, dur: .9, midi: t, part: 'acc', bar })));
      } else if (s.acc === 'sustain') {
        events.push({ beat: start, dur: 3, midi: bass, part: 'acc', bar });
        tones.forEach(t => events.push({ beat: start, dur: 3, midi: t, part: 'acc', bar }));
      } else if (s.acc === 'arp') {
        const seq = [bass, tones[0], tones[1], tones[2], tones[1], tones[0]];
        seq.forEach((t, i) => events.push({ beat: start + i * .5, dur: .5, midi: t, part: 'acc', bar }));
      } else if (s.acc === 'march') {
        // 행진곡풍: 쿵(근음) - 짝(화음) - 쿵(5음), 짧게 끊어 또박또박
        events.push({ beat: start, dur: 1, midi: bass, part: 'acc', bar, crisp: true, accent: true });
        tones.forEach(t => events.push({ beat: start + 1, dur: 1, midi: t, part: 'acc', bar, crisp: true }));
        events.push({ beat: start + 2, dur: 1, midi: bass + 7, part: 'acc', bar, crisp: true });
      } else if (s.acc === 'tremolo') {
        // 트레몰로: 화음을 마디 내내 떨듯이 (소리 엔진이 빠르게 떨리게 함)
        [bass].concat(tones).forEach(t => events.push({ beat: start, dur: 3, midi: t, part: 'acc', bar, trem: true }));
      }
    }
  }
  return { events, totalBeats: 24, bpm: tempoBpm(s.tempo), settings: s };
}

/* 마디 조각 하나만 반주와 함께 (1차시 마디 조각표에서 칸을 눌러 듣기)
 * buildSong으로 곡을 만든 뒤 그 마디만 잘라 0박부터 시작하게 옮깁니다.
 */
export function buildFragment(bar, pick, settings) {
  const choices = [null, null, null, null, null, null, null];
  choices[bar] = pick;
  const song = buildSong(choices, settings);
  const events = song.events.filter(e => e.bar === bar).map(e => Object.assign({}, e, { beat: e.beat - bar * 3, bar: 0 }));
  return Object.assign({}, song, { events, totalBeats: 3 });
}

export function optionLabel(key, v) {
  const el = ELEMENTS.find(e => e.key === key);
  const op = el && el.options.find(o => o.v === v);
  return op ? op.label : v;
}
