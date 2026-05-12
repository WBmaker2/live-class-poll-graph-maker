# 우리 반 통계청: 뚝딱 실시간 투표 & 그래프

영어 프로젝트명: **Live Class Poll & Graph Maker**

5-6학년군 수학 `자료와 가능성`과 창의적 체험활동 `학급회의`를 연결한 교실용 투표/그래프 웹앱입니다. 학급의 실제 의사결정 주제로 투표를 진행하고, 결과를 막대그래프, 원그래프, 띠그래프로 바꾸어 보며 그래프의 장점과 해석 방법을 토론합니다.

## 성취기준

- `[6수04-03]` 주어진 자료를 띠그래프와 원그래프로 나타낼 수 있다.
- `[6수04-04]` 실생활 자료를 수집하여 목적에 알맞은 그래프로 나타내고, 그 의미를 해석할 수 있다.

## 수업 흐름

1. 교사가 질문과 선택지를 정합니다.
2. 학생들이 스마트칠판 또는 공유 기기에서 선택지 버튼을 눌러 투표합니다.
3. 교사가 `결과 보기`를 눌러 막대그래프, 원그래프, 띠그래프를 함께 보여줍니다.
4. 학생들은 어떤 그래프가 1등 찾기, 비율 설명, 전체 비교에 더 알맞은지 이야기합니다.

수업 주제는 미리 준비한 preset(체육 활동/현장체험학습/학급회의 안건)로 바로 불러올 수 있어 10분 수업에 맞춰 빠르게 도입할 수 있습니다.

- 1분: preset를 골라 `주제 적용`으로 주제를 바꿉니다.
- 2~4분: 학생들이 투표를 진행합니다.
- 5~7분: `결과 보기`로 세 가지 그래프를 확인합니다.
- 8~10분: `수업 토론 순서`를 따라 1등 찾기/비율 말하기/비교 토론을 진행합니다.

## 실행

```bash
npm install
npm run dev
```

## 실행 모드

이 앱은 Firebase 설정이 없으면 기본적으로 **로컬 모드**로 동작합니다.

- 로컬 모드: 브라우저 내 상태로 즉시 반영되는 단일 기기/수업 세션 모드
- Firebase 모드: `VITE_FIREBASE_*` 환경변수가 모두 충족되면 실시간 방 코드(pollRooms) 동기화 모드

## Firebase 설정

현재 배포용 Firebase 프로젝트는 `live-class-poll-wbmaker2`입니다. `.firebaserc`의 기본 프로젝트도 이 값으로 맞춰 두었습니다.

`.env.example`을 복사해 환경 파일을 만들고, 다음 값들을 설정하세요.

```bash
cp .env.example .env.local
```

```bash
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_PROJECT_ID=
VITE_FIREBASE_STORAGE_BUCKET=
VITE_FIREBASE_MESSAGING_SENDER_ID=
VITE_FIREBASE_APP_ID=
```

GitHub Pages 같은 배포 빌드에서도 동일 키를 전달해야 Firebase 모드가 활성화됩니다.

현재 워크플로 매핑 예시는 아래와 같고, `vars`를 우선해서 `secrets`를 보완값으로 사용합니다.

- `VITE_FIREBASE_API_KEY: ${{ vars.VITE_FIREBASE_API_KEY || secrets.VITE_FIREBASE_API_KEY }}`
- `VITE_FIREBASE_AUTH_DOMAIN: ${{ vars.VITE_FIREBASE_AUTH_DOMAIN || secrets.VITE_FIREBASE_AUTH_DOMAIN }}`
- `VITE_FIREBASE_PROJECT_ID: ${{ vars.VITE_FIREBASE_PROJECT_ID || secrets.VITE_FIREBASE_PROJECT_ID }}`
- `VITE_FIREBASE_STORAGE_BUCKET: ${{ vars.VITE_FIREBASE_STORAGE_BUCKET || secrets.VITE_FIREBASE_STORAGE_BUCKET }}`
- `VITE_FIREBASE_MESSAGING_SENDER_ID: ${{ vars.VITE_FIREBASE_MESSAGING_SENDER_ID || secrets.VITE_FIREBASE_MESSAGING_SENDER_ID }}`
- `VITE_FIREBASE_APP_ID: ${{ vars.VITE_FIREBASE_APP_ID || secrets.VITE_FIREBASE_APP_ID }}`

## Firestore 규칙

루트의 `firestore.rules`는 실서비스 최소 동기화 규칙을 적용합니다.

```bash
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /pollRooms/{roomId} {
      allow read, write: if roomId.matches('^[a-z0-9-]{3,32}$');
    }
  }
}
```

`firebase.json`은 `firestore.rules`를 가리키도록 구성되어 있습니다.

배포 시 다음 중 하나를 사용하세요.

- Firebase CLI: `firebase deploy --only firestore:rules`
- Firebase Console: 규칙 탭에 동일 내용을 반영

현재 프로젝트(`live-class-poll-wbmaker2`)에는 기본 Firestore 데이터베이스와 위 규칙이 배포되어 있습니다.

## 보안 주의

- 이 규칙은 데모/학급 수준의 간단 제약입니다. 인증(`request.auth`) 기반 쓰기 제한은 아직 넣지 않았습니다.
- 방 코드는 공유 링크로 노출되므로 수업 외 유출 위험이 있습니다. 수업 종료 후 `투표 초기화` 또는 방 코드 변경으로 정리하세요.
- 교육용으로 실제 수강생 기기까지 확장할 때는 인증, 교사 권한 체크, 삭제·재설정 가드 등을 추가해 주세요.
- Firebase 키는 민감 정보가 아니더라도 레포 공개 시 과도한 오남용을 막기 위해 규칙·도메인 제한을 별도로 강화해 주세요.

## GitHub Pages 배포 준비

이 앱은 `.github/workflows/deploy-pages.yml`에서 `main` 브랜치 푸시 또는 수동 실행(`workflow_dispatch`)으로 Pages 빌드를 수행합니다.

빌드 설정은 다음 규칙을 따릅니다.

- `GITHUB_PAGES=true npm run build` 실행 시 `vite.config.ts`의 `base`가 `/live-class-poll-graph-maker/`로 변경됩니다.
- `VITE_FIREBASE_*`는 클라이언트 번들에 노출되는 공개 설정값입니다.
- GitHub Actions의 `vars` 또는 `secrets`로 위 키를 주입하면 배포 페이지에서도 실시간 모드가 바로 동작합니다.

배포 완료 확인 기준:

- GitHub Pages 워크플로우가 `build`, `deploy` 작업을 모두 성공
- 배포 URL이 `/live-class-poll-graph-maker/`에서 정상 렌더링
- 기본 화면(투표/그래프/방 코드/공유 링크) 표시

## 검증

```bash
npm test
npm run build
npm run e2e
```

## 현재 범위

- Firebase 설정 시: 다중 기기 실시간 방 모드로 동작
- Firebase 설정 미설정 시: 로컬 모드로 동작
