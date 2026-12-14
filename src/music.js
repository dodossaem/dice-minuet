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
    { v: 'mid', label: '보통 (♩=100)' }, { v: 'slow', label: '느리게 (♩=60)' }, { v: 'fast', label: '빠르게 (♩=160)' }] },
  { key: 'mode', name: '조성', icon: '🎼', options: [
    { v: 'major', label: '장조' }, { v: 'minor', label: '단조' }] },
  { key: 'dyn', name: '셈여림', icon: '🔊', options: [
    { v: 'mf', label: '메조 포르테 (mf)' }, { v: 'p', label: '여리게 (p)' }, { v: 'f', label: '세게 (f)' }] },
  { key: 'reg', name: '음역', icon: '↕', options: [
    { v: 'mid', label: '원래 음높이' }, { v: 'low', label: '한 옥타브 낮게' }, { v: 'high', label: '한 옥타브 높게' }] },
  { key: 'timbre', name: '음색', icon: '🎹', options: [
    { v: 'piano', label: '피아노' }, { v: 'musicbox', label: '오르골' }, { v: 'strings', label: '현악기' }, { v: 'chip', label: '8비트 전자음' }] },
  { key: 'acc', name: '반주 형태', icon: '🥁', options: [
    { v: 'waltz', label: '쿵짝짝 (왈츠)' }, { v: 'sustain', label: '길게 지속' }, { v: 'arp', label: '분산화음 (아르페지오)' }, { v: 'none', label: '반주 없음' }] }
];

export const DEFAULT_SETTINGS = {};
ELEMENTS.forEach(e => { DEFAULT_SETTINGS[e.key] = e.options[0].v; });

export const TEMPO_BPM = { slow: 60, mid: 100, fast: 160 };
export const DYN_GAIN = { p: 0.32, mf: 0.65, f: 1.0 };
export const REG_SHIFT = { low: -12, mid: 0, high: 12 };

export const SCENES = [
  { id: 'chase',   emoji: '🏃', name: '추격 장면',      desc: '골목길에서 도둑을 쫓는 주인공. 숨이 차고 발걸음이 점점 빨라진다.' },
  { id: 'horror',  emoji: '👻', name: '공포 장면',      desc: '불 꺼진 학교 복도. 끝에서 누군가 천천히 다가오는 발소리가 들린다.' },
  { id: 'morning', emoji: '🌅', name: '평화로운 아침',  desc: '햇살이 들어오는 창가, 새소리와 함께 천천히 하루가 시작된다.' },
  { id: 'farewell',emoji: '🚉', name: '슬픈 이별',      desc: '기차역 플랫폼. 떠나는 친구에게 마지막 인사를 건넨다.' },
  { id: 'festival',emoji: '🎉', name: '신나는 축제',    desc: '학교 축제 날 운동장. 모두가 웃고 뛰어다니며 들떠 있다.' },
  { id: 'mystery', emoji: '🌲', name: '신비로운 숲',    desc: '안개 낀 숲속, 반짝이는 빛을 따라 조심스럽게 걸어 들어간다.' }
];

// 단조 변환: 미 → 미♭, 라 → 라♭ (시는 이끔음으로 유지 = 화성 단음계)
export function toMinor(midi) {
  const pc = ((midi % 12) + 12) % 12;
  if (pc === 4 || pc === 9) return midi - 1;
  return midi;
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
  const shift = REG_SHIFT[s.reg] || 0;
  const tr = m => (s.mode === 'minor' ? toMinor(m) : m) + shift;
  const events = [];
  for (let bar = 0; bar < 8; bar++) {
    const start = bar * 3;
    if (p.melody) {
      const pick = bar === 7 ? 1 : choices[bar];
      if (pick) {
        let b = start;
        FRAGMENTS[bar][pick - 1].forEach(([m, d]) => {
          events.push({ beat: b, dur: d, midi: tr(m), part: 'mel', bar });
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
      }
    }
  }
  return { events, totalBeats: 24, bpm: TEMPO_BPM[s.tempo] || 100, settings: s };
}

export function optionLabel(key, v) {
  const el = ELEMENTS.find(e => e.key === key);
  const op = el && el.options.find(o => o.v === v);
  return op ? op.label : v;
}
