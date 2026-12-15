# 프로젝트 작업 규칙

이 프로젝트는 Vanilla JavaScript를 사용하는 Vite 프로젝트입니다.
GitHub에 업로드한 후 Netlify와 연동하여 배포합니다.
코드 작업 전에 반드시 아래 규칙을 확인하세요.

## 작업 규칙

1. HTML, CSS, JavaScript 코드는 각각 분리된 파일로 작성합니다.
2. `index.html`은 프로젝트 루트에, 애플리케이션의 CSS와 JavaScript 파일은 `src` 폴더에 작성합니다. `vite.config.js` 등 설정 파일은 프로젝트 루트에 둡니다.
3. JavaScript는 모듈 방식(`<script type="module">`)으로 연결하고, CSS는 JavaScript 진입 파일(`src/main.js`)에서 `import`하여 Vite 빌드에 포함되도록 합니다.
4. 외부 JavaScript 라이브러리는 `npm install`로 설치하고 `import`하여 사용합니다. CDN 방식은 사용하지 않습니다.
5. 기존 파일과 설정이 있다면 먼저 확인하고 필요한 부분만 수정합니다.

## 앱 구조

중3 음악 수업용 웹앱 '주사위 미뉴에트, 장면의 음악이 되다'. 참고용 완성본은 `reference/`에 있습니다(`reference/README.md`). 이를 단계별로 `src/`의 ES 모듈로 옮기는 중입니다.

```
src/main.js      진입 파일: CSS import, 탭 전환, 시작
src/style.css    기본 디자인 (학생·교사 화면 공통)
src/game.css     학생 화면 전용 디자인 '파스텔 하늘과 잔디'(구름·잔디 언덕, 흰 카드에 차시 색 띠, main.js에서만 import, 교사 화면에는 안 들어감).
                 고양이 그림의 색도 여기 토큰으로 칠함. 3D 주사위(.cube)·구름·고양이 깜빡임은 움직임 줄이기면 멈춤
                 글꼴은 npm 패키지: 제목 @fontsource/jua, 본문 pretendard (CDN 아님)
src/board.js     차시 메뉴(돌다리 5칸)의 벚꽃 도장과 지금 칸 위의 도레: 불러온 기록으로 마친 활동을 판단, 이 기기에 dsm-board-* 기억.
                 마디 조각표는 상단 오른쪽 버튼, 교사 화면은 바닥글의 '선생님 화면' 링크(탭 아님)
src/celebrate.js 짧은 축하 효과(퀴즈 정답 공개, 장면 음악 제출): 벚꽃잎 + 고양이 4마리 박수. 움직임 줄이기면 꽃잎 없음
src/characters.js 음악 고양이 친구들 SVG(실선 손그림, 자세·소품이 다름: 도레 치즈색+주사위, 미파 검은 고양이+지휘봉·나비넥타이,
                 솔라 삼색+오르골·벚꽃, 시도 회색+작은 북·안경. 표정 smile/wow/clap/think),
                 빈 화면 안내, 배경 읽기 그림, 구름·잔디·벚꽃 가지·떨어지는 꽃잎(skyHTML, 글 뒤쪽)
src/state.js     공용 상태 (반·모둠·번호, 주사위 결과, 불러온 기록)
src/ui.js        공통 도구 ($, esc, toast, 연주 버튼, 주사위 그림, 1차시 3D 주사위 dice3D)
src/labels.js    요소·장면 이름, 짧은 표기, 감정 목록, 편곡 의도 표시
src/data.js      기록 불러오기·저장하기, 내 미뉴에트, 반·모둠 확인
src/me.js        반 코드·모둠·번호 입력 (로그인 없음, 이름 저장 안 함), 체험 모드 표시. 좁은 휴대폰에서는 버튼에 '1모둠-1번'만 보임
src/store.js     저장소: Firestore (설정이 없으면 이 기기에만 저장하는 체험 모드 + 예시 모둠 A~F)
src/firebaseConfig.js  .env의 VITE_FIREBASE_* 값과 교사 UID 목록(VITE_ADMIN_UIDS)
src/firebase.js  Firebase 앱·Firestore를 한 번만 만들어 두 페이지가 함께 씀
teacherMonitor.html, src/teacher.js, src/teacher.css
                 교사 화면: Google 로그인 + VITE_ADMIN_UIDS 확인, 반별 기록 표와 CSV
                 심사위원 임시 입장: 선생님이 8자리 입장 코드(기한 1·3·7일, 학생 이름 공개 여부)를 만들면
                 심사위원은 코드만으로(Firebase 익명 로그인) 보기·CSV만 가능. 코드를 바꾸거나 끝내거나 기한이 지나면 바로 막힘
                 (reviewAccess/current, reviewers/{uid}. Firebase 콘솔에서 Authentication > 익명 로그인을 켜야 함)
                 (페이지가 두 개라 vite.config.js의 build.rolldownOptions.input에 둘 다 등록)
src/compose.js   1차시 주사위 작곡: ①배경 읽기 ②규칙 확인(화음표·반주만 듣기) ③주사위 ④듣고 저장(minuets에 title, comment)
src/fragments.js 🧩 마디 조각표 (참고 탭, 저장 없음): 마디별 화음표 + 42조각 듣기. 화음표는 ②에서도 씀
src/mood.js      2차시 분위기 바꾸기 (감정 지도, 나의 요소 기록)
src/scene.js     3차시 장면 음악 4단계: ①장면 정하기 ②우리 모둠 곡(모둠원 minuets 중 고르기) ③감정·10요소 편곡(요소마다 한 줄)
                 ④이유(바뀐 요소 2개 이상) 제출. arrangements에 minuetId·minuetTitle·minuetWho 추가.
                 제출 뒤에는 모둠의 최근 제출을 '제출 완료' 카드로 보여 줌(같은 모둠 다른 기기도)
src/sceneArt.js  장면 카드 그림 (SVG 직접 그림, 외부 이미지 없음)
src/quiz.js      3차시 장면 퀴즈 (개인, 선택지도 장면 그림 카드)
src/result.js    3차시 우리 반 결과 (모둠 분석, 성찰)
src/music.js     선율 조각, 화음, 요소 설정, 장면 카드
                 ELEMENTS(6개)=2차시 그대로, ARR_ELEMENTS(10개)=3차시 편곡 전용: 빠르기 5단계(♩=52~168), 셈여림 pp~ff,
                 셈여림 변화(cresc./dim.), 조성(장조·가단조=3도 아래+딸림화음 솔♯·다단조=미·라·시♭), 반주 형태 4,
                 선율 악기 11, 반주 악기 5, 선율 높이, 아티큘레이션, 울림. 예전 기록(빠르기 'slow'·슬라이더 숫자, dyn cresc,
                 mode minor, reg, 예전 장면 id)은 normalizeSettings·LEGACY_SCENES로 읽음. 8마디는 으뜸음으로 마침(가단조는 라)
src/audio.js     Web Audio 소리 엔진 (음색 합성, 선율·반주 악기 따로, 아티큘레이션, 트레몰로, ConvolverNode 울림, 마지막 리미터)
src/notation.js  VexFlow 큰보표 악보 (vexflow/bravura: 폰트가 빌드에 포함됨). 작곡·장면 음악 화면에서 사용.
                 상자가 560px보다 좁으면 2마디씩 4줄로 그려 8마디가 가로 스크롤 없이 보임(너비가 바뀌면 다시 그림)
```

## Firebase 환경 변수

- `.env.example`을 복사해 `.env`를 만들고 `VITE_FIREBASE_*` 값을 넣습니다. `.env`는 Git에 올리지 않습니다.
- Netlify에는 Site configuration > Environment variables에 같은 이름으로 넣습니다 (빌드할 때 코드에 들어감).
- 컬렉션은 `reference/README.md`의 '저장하는 데이터' 표를 따릅니다. Firestore 규칙은 루트의 `firestore.rules`(관리자 UID 자리 표시 포함)를 씁니다.
- **학생 이름은 `roster` 컬렉션에만** 저장합니다 (필드: classCode, group, num, who, name, ts). 누구나 추가, 읽기는 관리자만.
  다른 컬렉션과 `state.me`, localStorage에는 이름을 넣지 않고 `who`('1모둠-2번')만 씁니다. 학생 화면에는 이름을 보여 주지 않습니다.
- 교사 화면은 roster로 `1모둠-2번 (이름)`을 붙이고, 같은 반·모둠·번호에 이름이 여럿이면 위쪽에 경고합니다.

## 빌드 및 배포

- 개발 서버: `npm run dev`
- 빌드: `npm run build` (출력 폴더: `dist`)
- Netlify 설정
  - Build command: `npm run build`
  - Publish directory: `dist`
