/* Firebase 앱과 Firestore를 한 번만 만들어 학생 앱과 교사 화면이 함께 씁니다.
 * 설정이 없거나 연결에 실패하면 app, db는 null입니다.
 */
import { initializeApp } from 'firebase/app'
import { initializeFirestore } from 'firebase/firestore'
import { firebaseConfig, hasFirebaseConfig } from './firebaseConfig.js'

export let app = null
export let db = null

if (hasFirebaseConfig) {
  try {
    app = initializeApp(firebaseConfig)
    // 값이 undefined인 칸은 빼고 저장 (예: 예상하기를 하지 않은 2차시 기록)
    db = initializeFirestore(app, { ignoreUndefinedProperties: true })
  } catch (e) {
    console.warn('Firebase 연결 실패', e)
    app = null
    db = null
  }
} else {
  console.warn('Firebase 설정(.env의 VITE_FIREBASE_*)이 없습니다.')
}
