# Firebase Live Classroom Rollout Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** `우리 반 통계청`을 GitHub Pages 공개 앱으로 배포하고, 수업 활용 polish와 Firebase 기반 다중 기기 실시간 투표를 구현한 뒤 Hong's Vibe Coding Lab 등록까지 완료한다.

**Architecture:** 기존 React/Vite 클라이언트 앱은 로컬 모드를 계속 지원한다. Firebase 환경변수(`VITE_FIREBASE_*`)가 있으면 Firestore의 `pollRooms/{roomId}` 문서를 실시간 구독하고, 투표/질문 수정/초기화는 transaction 또는 document update로 동기화한다. 교사용 preset과 공유 링크 UI는 Firebase가 없어도 작동하며, 공개 배포와 HVC 등록은 실제 URL 확인을 완료 기준으로 삼는다.

**Tech Stack:** React 19, TypeScript, Vite, Chart.js, Firebase Web SDK Firestore, Vitest, Testing Library, Playwright, GitHub Pages.

---

## File Structure

- Create `src/data/pollPresets.ts`: 수업용 질문/선택지 preset과 적용 helper를 둔다.
- Create `src/services/firebaseConfig.ts`: Vite 환경변수에서 Firebase 설정을 읽고 설정 여부를 판별한다.
- Create `src/services/pollRoomService.ts`: Firestore `pollRooms` CRUD, realtime listener, transaction 기반 투표/편집 API를 둔다.
- Create `src/hooks/useClassroomPoll.ts`: 로컬 모드와 Firebase 실시간 모드를 같은 UI contract로 제공한다.
- Create `src/components/RoomPanel.tsx`: 방 코드, 공유 링크, 연결 상태, Firebase 설정 안내를 보여준다.
- Modify `src/App.tsx`: 기존 로컬 상태 관리를 hook으로 옮기고 room/preset/live status를 연결한다.
- Modify `src/components/TeacherPanel.tsx`: preset 적용, room reset 안내, 기존 질문/선택지 편집 유지.
- Modify `src/components/PollBooth.tsx`: Firebase 연결/저장 중 상태에서도 투표 UX가 흔들리지 않게 한다.
- Modify `src/App.css`: room panel, preset controls, connection status, mobile layout polish를 추가한다.
- Modify `src/App.test.tsx`, `tests/poll-flow.spec.ts`: 로컬 fallback, preset, room panel, 기존 투표/그래프 흐름을 보호한다.
- Modify `README.md`: Firebase 설정, Firestore rules, GitHub Pages, 수업 사용법, HVC 공개 정보까지 반영한다.
- Create `.env.example`: Firebase 공개 config 변수 이름을 문서화한다.
- Create `firebase.json` and `firestore.rules`: 배포자가 바로 Firestore rules를 적용할 수 있게 한다.

---

## Task 1: GitHub Pages Release Readiness

**Files:**
- Modify: `README.md`
- Verify: `.github/workflows/deploy-pages.yml`

- [ ] **Step 1: Confirm current repository state**

Run:

```bash
git status --short --branch
git remote -v
```

Expected:

```text
## codex/firebase-classroom-backend
```

If `git remote -v` is empty, create or connect `origin` before final deployment.

- [ ] **Step 2: Verify Pages workflow exists**

Run:

```bash
sed -n '1,220p' .github/workflows/deploy-pages.yml
```

Expected: workflow builds with `GITHUB_PAGES=true npm run build` and deploys `dist`.

- [ ] **Step 3: Keep Pages base behavior documented**

Add README deployment notes:

```markdown
## 배포

GitHub Pages에서는 `GITHUB_PAGES=true npm run build`가 `/live-class-poll-graph-maker/` base path로 빌드합니다.
Firebase 환경변수는 GitHub Actions repository variables 또는 secrets에 같은 `VITE_FIREBASE_*` 이름으로 등록합니다.
```

- [ ] **Step 4: After implementation, push and verify**

Run:

```bash
git push -u origin codex/firebase-classroom-backend
```

Then merge or push to `main`, watch GitHub Actions, and verify:

```bash
curl -I https://wbmaker2.github.io/live-class-poll-graph-maker/
curl -L https://wbmaker2.github.io/live-class-poll-graph-maker/
```

Expected: HTTP 200, built HTML includes Vite asset links, page text includes `우리 반 통계청`.

---

## Task 2: Classroom Polish

**Files:**
- Create: `src/data/pollPresets.ts`
- Modify: `src/components/TeacherPanel.tsx`
- Modify: `src/components/ResultDashboard.tsx`
- Modify: `src/App.css`
- Modify: `src/App.test.tsx`
- Modify: `README.md`

- [ ] **Step 1: Add preset data**

Create `src/data/pollPresets.ts`:

```ts
import type { PollState } from "../domain/poll";

export type PollPreset = {
  id: string;
  title: string;
  question: string;
  optionLabels: [string, string, string, string];
};

export const pollPresets: PollPreset[] = [
  {
    id: "pe-activity",
    title: "체육 활동 정하기",
    question: "다음 주 체육 시간에 하고 싶은 활동은?",
    optionLabels: ["축구", "피구", "줄넘기", "발야구"],
  },
  {
    id: "field-trip",
    title: "현장체험학습 장소",
    question: "현장체험학습으로 가고 싶은 곳은?",
    optionLabels: ["과학관", "박물관", "생태공원", "도서관"],
  },
  {
    id: "class-meeting",
    title: "학급회의 안건",
    question: "우리 반에서 먼저 정하면 좋을 안건은?",
    optionLabels: ["자리 바꾸기", "학급 규칙", "놀이 시간", "청소 역할"],
  },
];

export function applyPollPreset(poll: PollState, preset: PollPreset): PollState {
  return {
    question: preset.question,
    options: poll.options.map((option, index) => ({
      ...option,
      label: preset.optionLabels[index] ?? option.label,
      votes: 0,
    })),
  };
}
```

- [ ] **Step 2: Add preset control to TeacherPanel**

Extend `TeacherPanelProps` with:

```ts
presets: PollPreset[];
onApplyPreset: (presetId: string) => void;
```

Render a select/button group labelled `수업 주제 불러오기`. Applying a preset must reset votes through the parent action and keep blank-input validation.

- [ ] **Step 3: Add lesson prompt polish**

In `ResultDashboard`, keep the existing result summary and add a compact `수업 토론 순서` list:

```text
1. 막대그래프에서 가장 많은 선택지를 찾기
2. 원그래프에서 전체 중 차지하는 비율 말하기
3. 띠그래프에서 비슷한 비율끼리 비교하기
```

- [ ] **Step 4: Test classroom polish**

Add tests:

```ts
it("applies a classroom preset and resets previous votes", async () => {
  const user = userEvent.setup();
  render(<App />);

  await user.click(screen.getByRole("button", { name: /피자에 투표/ }));
  await user.selectOptions(screen.getByLabelText("수업 주제 불러오기"), "field-trip");
  await user.click(screen.getByRole("button", { name: "주제 적용" }));

  expect(screen.getByRole("heading", { name: "현장체험학습으로 가고 싶은 곳은?" })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: /과학관에 투표/ })).toBeInTheDocument();
  expect(screen.getByText("총 0표")).toBeInTheDocument();
});
```

---

## Task 3: Firebase Realtime Backend

**Files:**
- Create: `.env.example`
- Create: `firebase.json`
- Create: `firestore.rules`
- Create: `src/services/firebaseConfig.ts`
- Create: `src/services/pollRoomService.ts`
- Create: `src/hooks/useClassroomPoll.ts`
- Create: `src/components/RoomPanel.tsx`
- Modify: `src/App.tsx`
- Modify: `src/App.test.tsx`
- Modify: `package.json`, `package-lock.json`
- Modify: `README.md`

- [ ] **Step 1: Install Firebase SDK**

Run:

```bash
npm install firebase
```

Expected: `package.json` includes `"firebase"` and lockfile updates.

- [ ] **Step 2: Add Firebase env template**

Create `.env.example`:

```bash
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_PROJECT_ID=
VITE_FIREBASE_STORAGE_BUCKET=
VITE_FIREBASE_MESSAGING_SENDER_ID=
VITE_FIREBASE_APP_ID=
```

- [ ] **Step 3: Add Firebase config helper**

Create `src/services/firebaseConfig.ts` with:

```ts
import { initializeApp, type FirebaseApp } from "firebase/app";
import { getFirestore, type Firestore } from "firebase/firestore";

export type FirebaseRuntime = {
  configured: boolean;
  app: FirebaseApp | null;
  db: Firestore | null;
  missingKeys: string[];
};
```

The helper must return `configured: false` when any required env value is missing.

- [ ] **Step 4: Add Firestore room service**

Create transaction-safe functions:

```ts
listenToPollRoom(roomId, fallbackPoll, onValue, onError)
ensurePollRoom(roomId, fallbackPoll)
castRemoteVote(roomId, optionId)
updateRemoteQuestion(roomId, question)
updateRemoteOptionLabel(roomId, optionId, label)
applyRemotePreset(roomId, presetPoll)
resetRemoteVotes(roomId)
setRemoteResultsVisible(roomId, visible)
```

Each mutation must preserve concurrent vote counts unless the action is explicitly preset/reset.

- [ ] **Step 5: Add local/remote hook**

Create `useClassroomPoll(initialPoll)` returning:

```ts
{
  poll,
  showResults,
  total,
  roomId,
  roomUrl,
  mode,
  isConnecting,
  statusMessage,
  errorMessage,
  vote,
  updateQuestion,
  updateOptionLabel,
  applyPreset,
  resetVotes,
  setResultsVisible,
  changeRoom,
}
```

When Firebase is not configured, all actions must use existing local helpers and show `로컬 모드`.

- [ ] **Step 6: Add room panel UI**

Create `RoomPanel` with:

```text
실시간 방
방 코드 input
공유 링크
Firebase 실시간 모드 / 로컬 모드 상태
링크 복사 button
```

Copy uses `navigator.clipboard.writeText` when available and reports success/failure through `aria-live`.

- [ ] **Step 7: Test Firebase fallback and room UI**

Because test env has no Firebase values, tests must assert local fallback:

```ts
expect(screen.getByText(/로컬 모드/)).toBeInTheDocument();
expect(screen.getByLabelText("방 코드")).toHaveValue("classroom");
```

Also keep existing vote/result tests passing.

- [ ] **Step 8: Add Firestore rules**

Create `firestore.rules`:

```text
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /pollRooms/{roomId} {
      allow read, write: if roomId.matches('^[a-z0-9-]{3,32}$');
    }
  }
}
```

This MVP rule is intentionally simple for classroom demos; README must tell teachers to use short-lived room codes and reset rooms after class.

---

## Task 4: HVC Registration And Public Verification

**Files:**
- Modify: `README.md`
- Possibly modify: `/Users/kimhongnyeon/Dev/codex/vibecoding-lab` admin/static data, depending on the current HVC registration workflow.

- [ ] **Step 1: Prepare public metadata**

Use this metadata:

```yaml
title: 우리 반 통계청: 뚝딱 실시간 투표 & 그래프
englishTitle: Live Class Poll & Graph Maker
category: 수학/창체 융합
gradeBand: 5~6학년군
subjects: 수학, 창의적 체험활동
tags: 통계, 그래프, 학급회의, Firebase, 실시간 투표
achievementStandards:
  - [6수04-03] 주어진 자료를 띠그래프와 원그래프로 나타낼 수 있다.
  - [6수04-04] 실생활 자료를 수집하여 목적에 알맞은 그래프로 나타내고, 그 의미를 해석할 수 있다.
publicUrl: https://wbmaker2.github.io/live-class-poll-graph-maker/
```

- [ ] **Step 2: Capture thumbnail after public deploy**

Capture the deployed app first viewport showing the voting screen and room panel. Save it as a static PNG accepted by HVC registration.

- [ ] **Step 3: Register or update HVC card**

Use the existing HVC admin/static-gallery workflow. Avoid duplicate cards; update existing app by slug if present.

- [ ] **Step 4: Verify admin and public gallery**

Confirm both the admin entry and public gallery card point to the live URL and show the new thumbnail.

---

## Final Verification

- [ ] Run `npm test`.
- [ ] Run `npm run build`.
- [ ] Run `npm run e2e`.
- [ ] Run `git diff --check`.
- [ ] Push the branch.
- [ ] Verify GitHub Actions and Pages public URL.
- [ ] Verify HVC public card.
