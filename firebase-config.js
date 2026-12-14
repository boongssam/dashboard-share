// Firebase 콘솔 → 프로젝트 설정 → 내 앱(웹 앱 </>) → "SDK 설정 및 구성"의 값을 아래에 붙여 넣으세요.
// 이 값은 공개돼도 되는 값이에요. 데이터는 firestore.rules(보안 규칙)가 지켜 줍니다.
window.FIREBASE_CONFIG = {
  apiKey: 'YOUR_API_KEY',
  authDomain: 'YOUR_PROJECT_ID.firebaseapp.com',
  projectId: 'YOUR_PROJECT_ID',
  appId: 'YOUR_APP_ID',
};
