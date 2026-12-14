/* Firebase 설정: 값은 .env의 VITE_FIREBASE_* 에서 불러옵니다 (.env.example 참고).
 * Vite는 VITE_로 시작하는 환경 변수만 브라우저 코드에 넣어 줍니다.
 * 이 값들은 배포된 페이지에서 누구나 볼 수 있는 공개 식별자이므로, 데이터 보호는 Firestore 규칙으로 합니다.
 */
const env = import.meta.env

export const firebaseConfig = {
  apiKey: env.VITE_FIREBASE_API_KEY,
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: env.VITE_FIREBASE_APP_ID,
}

// 교사 화면에 들어올 수 있는 Google 계정 UID 목록 (쉼표로 구분)
export const adminUids = String(env.VITE_ADMIN_UIDS || '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean)

// apiKey와 projectId가 있어야 Firestore에 연결합니다.
export const hasFirebaseConfig = Boolean(firebaseConfig.apiKey && firebaseConfig.projectId)
