# 학급 대시보드 (Firebase 버전)

선생님마다 **자기 Firebase 프로젝트**에 올려서 쓰는 학급 대시보드입니다.
서버 코드는 없고, 정적 파일(Firebase Hosting) + 구글 로그인(Auth) + 데이터 저장(Firestore)만 씁니다. 모두 무료(Spark) 요금제 범위입니다.

## 내 Firebase에 올리는 순서

1. [Firebase 콘솔](https://console.firebase.google.com)에서 **프로젝트 추가**.
2. **빌드 → Authentication → 시작하기 → Google** 사용 설정.
3. **빌드 → Firestore Database → 데이터베이스 만들기** (프로덕션 모드, 서울 리전 `asia-northeast3` 권장).
4. **프로젝트 설정 → 내 앱 → 웹 앱(`</>`) 추가** → 나오는 `firebaseConfig` 값을 `firebase-config.js`에 붙여 넣기.
5. `firestore.rules` 의 `YOUR_EMAIL@gmail.com` 두 곳을 **내 구글 이메일**로 바꾸기. (이 이메일만 학급 데이터를 읽고 쓸 수 있습니다.)
6. 터미널에서:
   ```
   npm i -g firebase-tools
   firebase login
   firebase use --add        # 내 프로젝트 선택
   firebase deploy           # Hosting + Firestore 규칙 배포
   ```
7. 배포된 주소(`https://프로젝트ID.web.app`)에 접속 → 구글 로그인 → 학교·교사 이름 입력.

## 사용

- 처음 로그인하면 **학교 이름·학년·반·교사 이름**을 묻습니다. 학교 이름을 정확히 쓰면 NEIS에서 자동으로 찾아 **급식·학사일정**이 연결됩니다.
- 학생 화면(QR): 설정(⚙️)에 나오는 `…?student` 주소를 학생에게 보여 주세요. 시간표·공지·D-Day·온도계·랭킹·바로가기만 공개되고, 전화번호·알레르기·생일·출결·학생 기록은 올라가지 않습니다.
- 예전 폴더 버전(`db.json`)을 쓰셨다면 설정(⚙️)의 **db.json 가져오기**로 한 번 옮길 수 있습니다.
- 구경만 하고 싶다면 주소 끝에 `?mock=1` — Firebase 없이 가짜 데이터로 동작합니다.

## 알아둘 점

- Gemini·Google API 키는 내 Firestore(`db/settings`)에 저장되며, 보안 규칙상 내 계정만 읽을 수 있습니다.
- 데이터 항목(학생, 출결 등) 하나가 Firestore 문서 하나(최대 1MB)입니다. 학급 하나 규모에는 충분합니다.
- 로그인 팝업은 `https://` 배포 주소나 `localhost` 에서만 동작합니다. 파일을 더블클릭해서(`file://`) 열면 로그인할 수 없습니다.

## 파일 구성

- `index.html` — 진입점 (React·엑셀·Firebase SDK를 CDN에서 불러옴)
- `firebase-config.js` — 내 Firebase 설정값 (직접 채우는 파일)
- `firebase.js` — 로그인 + Firestore 읽기/쓰기
- `firestore.rules` — 보안 규칙, `firebase.json` — 배포 설정
- `local.js` — NEIS(급식·학사일정·학교 검색), Gemini, 엑셀, 날짜 등 유틸
- `student-snapshot.js` — 학생 화면에 공개할 항목만 고르는 함수
- `app.jsx` — 화면/로직 원본, `app.js` — 그것을 미리 컴파일한 결과(브라우저가 실제로 읽음)
- `styles.css`, `theme.css` — 스타일

### app.jsx를 수정했다면

`app.js`로 다시 컴파일해야 반영됩니다.

```bash
npx --yes --package=@babel/core@7.26.0 --package=@babel/cli@7.25.9 --package=@babel/preset-react@7.25.9 \
  babel app.jsx --presets=@babel/preset-react --no-babelrc --out-file app.js
```
(`preset-react`를 못 찾는다는 오류가 나면 위 세 패키지를 설치한 폴더에서 실행하세요.)
