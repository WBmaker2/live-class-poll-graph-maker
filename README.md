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

## GitHub Pages 배포 준비

이 앱은 `.github/workflows/deploy-pages.yml`에서 `main` 브랜치 푸시 또는 수동 실행(`workflow_dispatch`)으로 Pages 빌드를 수행합니다.

빌드 설정은 다음 규칙을 따릅니다.

- `GITHUB_PAGES=true npm run build` 실행 시 `vite.config.ts`의 `base`가 `/live-class-poll-graph-maker/`로 변경됩니다.
- `VITE_FIREBASE_*`는 클라이언트 번들에 노출되는 공개 설정값이므로 민감한 비밀키를 넣지 않습니다.
- GitHub Actions의 repository `Variables` 또는 `Secrets`에 `VITE_FIREBASE_*` 접두사의 환경변수를 등록해 빌드 시점에 주입합니다. 현재 워크플로는 아래와 같이 `vars`를 우선하고, 값이 없으면 `secrets`를 대체하도록 매핑합니다.

현재 매핑 예시(워크플로에 반영됨):

- `VITE_FIREBASE_API_KEY: ${{ vars.VITE_FIREBASE_API_KEY || secrets.VITE_FIREBASE_API_KEY }}`
- `VITE_FIREBASE_AUTH_DOMAIN: ${{ vars.VITE_FIREBASE_AUTH_DOMAIN || secrets.VITE_FIREBASE_AUTH_DOMAIN }}`
- `VITE_FIREBASE_PROJECT_ID: ${{ vars.VITE_FIREBASE_PROJECT_ID || secrets.VITE_FIREBASE_PROJECT_ID }}`
- `VITE_FIREBASE_STORAGE_BUCKET: ${{ vars.VITE_FIREBASE_STORAGE_BUCKET || secrets.VITE_FIREBASE_STORAGE_BUCKET }}`
- `VITE_FIREBASE_MESSAGING_SENDER_ID: ${{ vars.VITE_FIREBASE_MESSAGING_SENDER_ID || secrets.VITE_FIREBASE_MESSAGING_SENDER_ID }}`
- `VITE_FIREBASE_APP_ID: ${{ vars.VITE_FIREBASE_APP_ID || secrets.VITE_FIREBASE_APP_ID }}`

등록 권장 항목:

- `VITE_FIREBASE_API_KEY`
- `VITE_FIREBASE_AUTH_DOMAIN`
- `VITE_FIREBASE_PROJECT_ID`
- `VITE_FIREBASE_STORAGE_BUCKET`
- `VITE_FIREBASE_MESSAGING_SENDER_ID`
- `VITE_FIREBASE_APP_ID`

배포 완료 확인 기준:

- GitHub Pages 워크플로우가 `build`, `deploy` 작업을 모두 성공하는 것
- 배포 페이지 접속 URL에서 앱이 `base` 경로를 고려해 정상 렌더링되는 것
- 기본 화면 진입 및 투표/그래프 보기 동작이 표시되는 것

## 검증

```bash
npm test
npm run build
npm run e2e
```

## 현재 범위

이 버전은 한 교실 기기 또는 스마트칠판 중심의 클라이언트 앱입니다. 학생 각자 기기에서 접속해 동시에 투표하는 기능은 Firebase, Supabase, 또는 별도 서버가 필요한 후속 기능입니다.
