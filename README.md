# 학급 대시보드 (Firebase 버전)

선생님마다 **자기 Firebase 프로젝트**에 올려서 쓰는 학급 대시보드입니다.
**Firebase App Hosting**(GitHub 저장소를 자동 배포) + **Authentication**(구글 로그인) + **Firestore**(데이터 저장)를 씁니다.

> App Hosting과 Firestore 사용에는 프로젝트를 **Blaze(종량제) 요금제**로 올려야 합니다. 학급 하나 규모는 무료 사용량 안에 들어가지만 결제 수단 등록은 필요해요. `apphosting.yaml` 에서 인스턴스를 최대 1개로 제한해 두었습니다.

## 내 Firebase에 올리는 순서

1. 이 저장소를 **내 GitHub로 포크(또는 복사)** 합니다.
2. [Firebase 콘솔](https://console.firebase.google.com)에서 **프로젝트 추가** → Blaze 요금제로 업그레이드.
3. **빌드 → Authentication → 시작하기 → Google** 사용 설정.
4. **빌드 → Firestore Database → 데이터베이스 만들기** (프로덕션 모드, 서울 리전 `asia-northeast3` 권장).
5. **빌드 → App Hosting → 시작하기** → GitHub 계정 연결 → 내 저장소·`main` 브랜치 선택 → 백엔드 만들기. (처음 만들 때 웹 앱이 자동으로 연결되고, `firebase-config.js` 값은 서버가 알아서 채워 줍니다. 직접 붙여 넣을 필요 없음.)
6. 터미널에서 보안 규칙을 배포합니다. (**처음 로그인한 계정**이 선생님 목록을 만들고, 다른 선생님은 설정(⚙️)의 "함께 쓰는 선생님"에 이메일을 추가하면 같은 데이터를 쓸 수 있어요.)
   ```
   npm i -g firebase-tools
   firebase login
   firebase deploy --only firestore:rules --project 내프로젝트ID
   ```
7. App Hosting이 만들어 준 주소(`https://….hosted.app`)에 접속 → **바로 본인이 먼저** 구글 로그인(처음 로그인한 계정이 선생님 목록의 첫 사람이 됩니다) → 학교·교사 이름 입력.
   로그인이 막히면 **Authentication → 설정 → 승인된 도메인**에 그 주소를 추가하세요.

이후에는 GitHub `main`에 푸시할 때마다 자동으로 다시 배포됩니다.

## 사용

- 처음 로그인하면 **학교 이름·학년·반·교사 이름**을 묻습니다. 학교 이름을 정확히 쓰면 NEIS에서 자동으로 찾아 **급식·학사일정**이 연결됩니다.
- 학생 화면(QR): 설정(⚙️)에 나오는 `…?student` 주소를 학생에게 보여 주세요. 시간표·공지·D-Day·온도계·랭킹·바로가기만 공개되고, 전화번호·알레르기·생일·출결·학생 기록은 올라가지 않습니다.
- 예전 폴더 버전(`db.json`)을 쓰셨다면 설정(⚙️)의 **db.json 가져오기**로 한 번 옮길 수 있습니다.
- 구경만 하고 싶다면 주소 끝에 `?mock=1` — Firebase 없이 가짜 데이터로 동작합니다.

## 계정 역할

- **교사**: 설정(⚙️) → "함께 쓰는 선생님"에 구글 이메일 추가 (같은 학급 데이터를 함께 사용).
- **학생**: 학생이 학생 화면의 **활동** 탭에서 구글 로그인을 한 번 하면, 설정(⚙️) → "가입한 계정" 목록에 나타나요. 거기서 "학생 ○번 이름"을 골라 연결해요. 등록된 학생은 학생 화면의 **활동** 탭에서 로그인해 "끝냈어요"와 투표를 보낼 수 있어요. 선생님 앱이 켜져 있으면 15초 안에 반영됩니다.
- 학생 화면 보기(시간표·공지·급식 등)는 로그인 없이도 돼요. 로그인이 필요한 건 활동 완료·투표뿐입니다.

## 알아둘 점

- Gemini·Google API 키는 내 Firestore(`db/settings`)에 저장되며, 보안 규칙상 내 계정만 읽을 수 있습니다.
- 데이터 항목(학생, 출결 등) 하나가 Firestore 문서 하나(최대 1MB)입니다. 학급 하나 규모에는 충분합니다.
- 로그인 팝업은 `https://` 배포 주소나 `localhost` 에서만 동작합니다. 내 컴퓨터에서 시험하려면 `node server.js` 후 `http://localhost:8080` (이때는 `firebase-config.js` 에 설정값을 직접 붙여 넣어야 합니다). 파일을 더블클릭해서(`file://`) 열면 로그인할 수 없습니다.

## 파일 구성

- `server.js`, `package.json`, `apphosting.yaml` — App Hosting 이 실행하는 작은 정적 파일 서버와 설정
- `index.html` — 진입점 (React·엑셀·Firebase SDK를 CDN에서 불러옴)
- `firebase-config.js` — 로컬 시험용 설정값 자리 (배포 환경에서는 서버가 자동으로 대신 내줌)
- `firebase.js` — 로그인 + Firestore 읽기/쓰기
- `firestore.rules` — 보안 규칙, `firebase.json` — 규칙 배포 설정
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
