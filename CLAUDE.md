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
src/style.css    디자인 (단계마다 필요한 규칙을 reference/css에서 옮겨 옴)
src/state.js     공용 상태 (반·모둠·번호, 주사위 결과, 불러온 기록)
src/ui.js        공통 도구 ($, esc, toast, 연주 버튼, 주사위 그림)
src/labels.js    요소·장면 이름, 짧은 표기, 감정 목록, 편곡 의도 표시
src/data.js      기록 불러오기·저장하기, 내 미뉴에트, 반·모둠 확인
src/me.js        반 코드·모둠·번호 입력 (로그인 없음, 이름 저장 안 함), 체험 모드 표시
src/store.js     저장소: Firestore (설정이 없으면 이 기기에만 저장하는 체험 모드 + 예시 모둠 A~F)
src/firebaseConfig.js  .env의 VITE_FIREBASE_* 값과 교사 UID 목록(VITE_ADMIN_UIDS)
src/firebase.js  Firebase 앱·Firestore를 한 번만 만들어 두 페이지가 함께 씀
teacherMonitor.html, src/teacher.js, src/teacher.css
                 교사 화면: Google 로그인 + VITE_ADMIN_UIDS 확인, 반별 기록 표와 CSV
                 (페이지가 두 개라 vite.config.js의 build.rolldownOptions.input에 둘 다 등록)
src/compose.js   1차시 주사위 작곡
src/mood.js      2차시 분위기 바꾸기 (감정 지도, 나의 요소 기록)
src/scene.js     3차시 장면 음악 (모둠 편곡과 이유 제출)
src/quiz.js      3차시 장면 퀴즈 (개인)
src/result.js    3차시 우리 반 결과 (모둠 분석, 성찰)
src/music.js     선율 조각, 화음, 요소 설정, 장면 카드 (reference에서 옮김)
src/audio.js     Web Audio 소리 엔진 (reference에서 옮김)
src/notation.js  SVG 악보 (reference에서 옮김)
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
