/* 음악 고양이 친구들: 이 앱만의 마스코트 4마리 (SVG를 직접 그림, 외부 그림 없음)
 *   도레 (치즈 고양이)  앞을 보고 앉아 주사위를 꼭 안고 있음. 대표 캐릭터
 *   미파 (검은 고양이, 흰 양말)  옆으로 앉아 한 손으로 지휘봉을 들고 있음, 목에 나비넥타이
 *   솔라 (삼색 고양이)  무릎에 오르골을 올려 두고, 꼬리를 세움, 머리에 벚꽃 한 송이
 *   시도 (회색 고양이)  반대쪽을 보고 앉아 작은 북을 메고 북채를 듦, 동그란 안경
 * 그림체: 단순한 손그림. 가는 실선, 점 눈(미파는 노란 눈), 수염.
 * 표정: smile(기본) · wow(놀람) · clap(박수: 눈웃음) · think(고민: 고개를 갸웃)
 * 가끔 눈을 깜빡이고 꼬리를 흔듦(움직임 줄이기면 멈춤).
 * 색은 모두 game.css의 토큰(.cat-dore 등)으로 칠하므로 여기에는 색 값이 없습니다.
 * 그림은 꾸밈이라 화면 읽기 프로그램에는 숨깁니다(aria-hidden).
 */

export const CATS = {
  dore: '도레',
  mifa: '미파',
  sola: '솔라',
  sido: '시도',
}

// 머리: (60, 40)을 가운데로 그린 뒤 고양이마다 옮겨 씀
const EARS = 'M38 33L37 6l18 15zM82 33l1-27-18 15z'
const EAR_IN = 'M41 26l-1-12 9 7.5zM79 26l1-12-9 7.5z'
const HEAD = 'M36 42c-1-14 9-24 24-24s25 10 24 24c-1 13-11 20-24 20s-23-7-24-20z'
const WHISKERS = 'M46 47l-20-4M46 50l-19 3M74 47l19-4M74 50l18 3'

function face(name, mood) {
  if (mood === 'clap')
    return '<path class="k-face" d="M49 42q3-3.5 6 0M65 42q3-3.5 6 0"/><path class="k-face" d="M58 49q2 3 4 0"/>'
  const [dx, dy] = mood === 'think' ? [-1.2, -1.6] : [0, 0]
  const wow = mood === 'wow'
  const one = (x) =>
    name === 'mifa'
      ? `<circle class="k-eye" cx="${x}" cy="41" r="${wow ? 4 : 3.4}"/><circle class="k-pupil" cx="${x + dx}" cy="${41 + dy}" r="${wow ? 2.2 : 1.7}"/>`
      : `<circle class="k-dot" cx="${x + dx}" cy="${41 + dy}" r="${wow ? 2.6 : 2}"/>`
  const glasses = name === 'sido' ? '<circle class="k-glass" cx="52" cy="41" r="6.5"/><circle class="k-glass" cx="68" cy="41" r="6.5"/><path class="k-glass" d="M58.5 40q1.5-1.6 3 0"/>' : ''
  return `<g class="k-eyes">${one(52)}${one(68)}</g>${glasses}` + (wow ? '<circle class="k-face" cx="60" cy="51.5" r="1.6"/>' : '')
}

function head(name, mood, x, y, extra = '') {
  const tilt = mood === 'think' ? ' rotate(-8 60 58)' : ''
  return `<g transform="translate(${x - 60} ${y - 40})${tilt}">
      <path class="k-fur" d="${EARS}"/><path class="k-ear" d="${EAR_IN}"/>
      <path class="k-fur" d="${HEAD}"/>${HEAD_MARKS[name]}
      ${face(name, mood)}
      <path class="k-nose" d="M58.4 46h3.2L60 48z"/>
      <path class="k-whisker" d="${WHISKERS}"/>${extra}
    </g>`
}

// 머리 무늬 (머리 모양 안쪽에만 그림)
const HEAD_MARKS = {
  dore: '<path class="k-stripe" d="M53 21l2 6M60 19v7M67 21l-2 6"/>',
  mifa: '',
  sola: '<path class="k-patch" d="M37 36c0-10 7-17 16-18 2 5 0 12-5 16-4 3-8 3-11 2z"/><path class="k-patch-2" d="M70 19c8 2 13 8 14 16-6 1-12-2-14-8z"/>',
  sido: '<path class="k-stripe" d="M54 21l1.5 5M60 19.5v6M66 21l-1.5 5"/>',
}

const paw = (x, y, r = 0, c = 'k-fur') => `<ellipse class="${c}" cx="${x}" cy="${y}" rx="7" ry="5.5" transform="rotate(${r} ${x} ${y})"/>`

// 고양이마다 다른 자세 (꼬리 → 몸 → 소품 → 앞발 → 머리 순서로 겹침)
const POSE = {
  // 도레: 앞을 보고 앉아 주사위를 두 팔로 안음, 꼬리는 오른쪽 바닥에 말림
  dore: (mood) => `
    <g class="k-tail" style="--tail-o: 88px 118px"><path class="k-fur" d="M86 119c14 2 28-4 27-16-1-6-7-6-7 0 0 7-8 10-20 9z"/></g>
    <path class="k-fur" d="M60 56c-20 0-31 22-31 44 0 17 10 25 31 25s31-8 31-25c0-22-11-44-31-44z"/>
    <path class="k-stripe" d="M31 92h7M30 101h7M89 92h-7M90 101h-7"/>
    <ellipse class="k-fur" cx="47" cy="124" rx="8" ry="4.5"/><ellipse class="k-fur" cx="73" cy="124" rx="8" ry="4.5"/>
    <g transform="rotate(-8 60 100)"><rect class="k-cream" x="46" y="86" width="28" height="28" rx="6"/>
      <circle class="k-pip" cx="53" cy="93" r="2.6"/><circle class="k-pip" cx="60" cy="100" r="2.6"/><circle class="k-pip" cx="67" cy="107" r="2.6"/></g>
    ${mood === 'clap' ? paw(52, 80, 30) + paw(68, 80, -30) : paw(44, 100, 20) + paw(76, 96, -20)}
    ${head('dore', mood, 60, 40)}`,
  // 미파: 오른쪽을 보고 옆으로 앉음, 한 손에 지휘봉, 목에 나비넥타이, 흰 양말
  mifa: (mood) => `
    <g class="k-tail" style="--tail-o: 46px 120px"><path class="k-fur" d="M50 110C30 96 3 99 2 116c-1 13 16 17 34 14 8-1 14-3 18-6z"/></g>
    <path class="k-fur" d="M58 54C40 60 27 78 27 98c0 14 8 25 22 26h47c4 0 5-3 3-7-2-18 0-40-8-60z"/>
    <path class="k-line" d="M42 123c-6-14 0-30 15-31 10 0 14 10 12 31M84 96c-2 10-2 19 0 27"/>
    <ellipse class="k-white" cx="50" cy="123" rx="7" ry="3.6"/><ellipse class="k-white" cx="79" cy="123" rx="5.5" ry="3.4"/><ellipse class="k-white" cx="91" cy="123" rx="5.5" ry="3.4"/>
    <path class="k-baton" d="M101 54l15-27"/><circle class="k-cream" cx="116" cy="27" r="2.4"/>
    <path class="k-fur" d="M82 76c6-7 12-15 15-22 2-4 9-2 8 3-2 7-9 17-15 23z"/><circle class="k-white" cx="101" cy="54" r="5"/>
    ${head('mifa', mood, 72, 40, '<path class="k-bow" d="M60 64l-8-4.5v9zM60 64l8-4.5v9z"/><circle class="k-bow" cx="60" cy="64" r="2.2"/>')}`,
  // 솔라: 앞을 보고 앉아 무릎에 오르골, 꼬리는 왼쪽에 세움, 머리에 벚꽃
  sola: (mood) => `
    <g class="k-tail" style="--tail-o: 36px 112px"><path class="k-fur" d="M36 113c-15-4-23-23-15-41 3-7 10-4 8 2-5 12-1 26 9 31z"/></g>
    <path class="k-fur" d="M60 54c-19 0-30 20-30 42 0 18 10 28 30 28s30-10 30-28c0-22-11-42-30-42z"/>
    <path class="k-patch" d="M78 66c8 6 12 18 11 30-8-2-14-10-15-20 0-4 1-8 4-10z"/>
    <path class="k-patch-2" d="M33 100c6-2 12 2 13 9-4 5-10 6-14 3z"/>
    <ellipse class="k-fur" cx="46" cy="123" rx="8" ry="4.5"/><ellipse class="k-fur" cx="74" cy="123" rx="8" ry="4.5"/>
    <rect class="k-wood" x="43" y="95" width="34" height="21" rx="3"/><rect class="k-lid" x="41" y="89" width="38" height="8" rx="3"/>
    <path class="k-line" d="M49 106h22"/><path class="k-line" d="M77 106h6"/><circle class="k-lid" cx="85" cy="106" r="2.6"/>
    ${mood === 'clap' ? paw(52, 78, 30) + paw(68, 78, -30) : paw(50, 89) + paw(70, 89)}
    ${head('sola', mood, 60, 39, `<g transform="translate(84 16) scale(.8)">${[0, 72, 144, 216, 288].map((r) => `<ellipse class="k-blossom" cx="0" cy="-5.5" rx="4" ry="5" transform="rotate(${r})"/>`).join('')}<circle class="k-lid" cx="0" cy="0" r="2.4"/></g>`)}`,
  // 시도: 왼쪽을 보고 옆으로 앉음, 작은 북을 메고 북채를 듦, 동그란 안경
  sido: (mood) => `
    <g transform="translate(120 0) scale(-1 1)">
      <g class="k-tail" style="--tail-o: 46px 120px"><path class="k-fur" d="M50 110C30 96 3 99 2 116c-1 13 16 17 34 14 8-1 14-3 18-6z"/></g>
      <path class="k-fur" d="M58 54C40 60 27 78 27 98c0 14 8 25 22 26h47c4 0 5-3 3-7-2-18 0-40-8-60z"/>
      <path class="k-line" d="M42 123c-6-14 0-30 15-31 10 0 14 10 12 31"/>
    </g>
    <path class="k-strap" d="M62 60L46 96"/>
    <path class="k-drum" d="M22 98h32v14c0 3-7 6-16 6s-16-3-16-6z"/><ellipse class="k-cream" cx="38" cy="98" rx="16" ry="4.4"/>
    <path class="k-cord" d="M24 103l4 10 4-10 5 10 5-10 4 10 4-10"/>
    <path class="k-baton" d="M64 86L44 94"/><circle class="k-cream" cx="44" cy="94" r="2.6"/>
    ${paw(64, 86, -20)}
    ${head('sido', mood, 48, 40)}`,
}

/** 고양이 한 마리 SVG. name: dore|mifa|sola|sido, mood: smile|wow|clap|think */
export function cat(name = 'dore', mood = 'smile', cls = '') {
  return `<svg class="cat cat-${name} mood-${mood} ${cls}" viewBox="0 0 120 132" aria-hidden="true" focusable="false">${POSE[name](mood)}</svg>`
}

/** 네 마리가 함께 박수 (정답 공개·제출 완료) */
export function catParade(cls = '') {
  return `<div class="cat-parade ${cls}" aria-hidden="true">${Object.keys(CATS).map((n) => cat(n, 'clap')).join('')}</div>`
}

/** 말풍선과 함께 서 있는 고양이 */
export function catSay(name, mood, text, cls = '') {
  return `<div class="cat-say ${cls}">${cat(name, mood)}<p class="bubble">${text}</p></div>`
}

/** 빈 화면(기록 없음): 도레가 고민하는 얼굴 + 안내 문구 */
export function emptyHTML(text) {
  return `<div class="empty">${cat('dore', 'think')}<p class="muted">${text}</p></div>`
}

/** 1차시 배경 읽기: 18세기 악보 앞에서 설명하는 미파와 주사위 두 개 */
export function historyArt() {
  const staff = (y) => [0, 1, 2, 3, 4].map((i) => `M18 ${y + i * 6}h124`).join('')
  const notes = (y, xs) => xs.map(([x, d]) => `<ellipse class="k-ink" cx="${x}" cy="${y + d}" rx="3.6" ry="2.8" transform="rotate(-20 ${x} ${y + d})"/><path class="k-stem" d="M${x + 3.2} ${y + d}v-15"/>`).join('')
  const die = (x, y, r, pips) =>
    `<g transform="rotate(${r} ${x + 14} ${y + 14})"><rect class="k-cream" x="${x}" y="${y}" width="28" height="28" rx="7"/>${pips.map(([a, b]) => `<circle class="k-pip" cx="${x + a}" cy="${y + b}" r="2.6"/>`).join('')}</g>`
  return `<div class="history-art" aria-hidden="true">
    <svg class="old-score" viewBox="0 0 160 150" focusable="false">
      <path class="k-paper" d="M10 8q40-6 70 0t70-2q4 34 0 66t2 70q-36 6-70 0t-72 2q-4-34 0-68T10 8z"/>
      <path class="k-staff" d="${staff(30)}${staff(82)}"/>
      <path class="k-ink-line" d="M24 54c-6-10 8-22 6-10-2 10-10 18-6 26 3 6 10 2 8-4"/>
      ${notes(30, [[50, 18], [66, 12], [82, 6], [100, 12], [118, 18]])}
      ${notes(82, [[40, 12], [58, 6], [76, 12], [94, 18], [112, 6], [128, 12]])}
    </svg>
    <svg class="art-dice" viewBox="0 0 80 50" focusable="false">${die(6, 14, -12, [[8, 8], [20, 20]])}${die(42, 8, 10, [[8, 8], [14, 14], [20, 20], [8, 20], [20, 8]])}</svg>
    ${cat('mifa', 'smile', 'art-cat')}
  </div>`
}

// 벚꽃 한 송이 (다섯 잎)
const bloom = (x, y, r = 1) =>
  `<g transform="translate(${x} ${y}) scale(${r})">${[0, 72, 144, 216, 288].map((d) => `<ellipse class="k-bloom" cx="0" cy="-6" rx="4.6" ry="6" transform="rotate(${d})"/>`).join('')}<circle class="k-bloom-c" r="2.2"/></g>`

/** 파스텔 하늘의 구름과 아래쪽 잔디 언덕, 오른쪽 위 벚꽃 가지와 천천히 떨어지는 꽃잎 몇 장
 *  (모두 글 뒤쪽에 있어 글을 가리지 않음, 화면 읽기에서는 숨김) */
export function skyHTML() {
  const cloud = (cls) =>
    `<svg class="cloud ${cls}" viewBox="0 0 160 70" focusable="false"><path class="k-cloud" d="M24 62c-13 0-20-8-18-17 2-8 10-12 18-10 2-12 14-20 27-17 6-10 20-14 32-8 9 4 14 11 14 19 10-4 24 0 27 11 12 0 22 8 20 15-1 5-6 7-12 7z"/></svg>`
  const branch = `<svg class="branch" viewBox="0 0 240 150" focusable="false">
      <path class="k-branch" d="M244 18C200 22 160 34 118 58 92 72 66 92 40 120"/>
      <path class="k-branch thin" d="M160 36c-6-12-4-22 4-30M118 58c2 14 0 26-8 38M80 86c-12-2-22 2-30 10"/>
      ${bloom(164, 8, 0.9)}${bloom(196, 28)}${bloom(140, 48, 0.85)}${bloom(108, 96, 0.9)}${bloom(86, 76)}${bloom(50, 96, 0.8)}${bloom(40, 122, 0.95)}
      <ellipse class="k-bloom" cx="226" cy="14" rx="3.4" ry="4.6"/><ellipse class="k-bloom" cx="66" cy="104" rx="3.2" ry="4.2"/>
    </svg>`
  const petals = [1, 2, 3, 4, 5].map((n) => `<i class="petal p${n}"></i>`).join('')
  return `<div class="sky" aria-hidden="true">${cloud('c1')}${cloud('c2')}${cloud('c3')}
    ${branch}${petals}
    <svg class="hills" viewBox="0 0 1440 160" preserveAspectRatio="none" focusable="false">
      <path class="k-hill-back" d="M0 70c180-50 360-50 560-10s420 30 620-10 220-20 260-10v120H0z"/>
      <path class="k-hill-front" d="M0 110c240-40 460-30 700 0s500 20 740-20v70H0z"/>
    </svg></div>`
}
