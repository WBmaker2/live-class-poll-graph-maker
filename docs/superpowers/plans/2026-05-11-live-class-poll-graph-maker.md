# Live Class Poll & Graph Maker Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a Korean classroom web app where a teacher can run a four-choice class poll and show the collected votes as a bar graph, pie graph, and strip graph for grade 5-6 data interpretation discussion.

**Architecture:** Use a client-only Vite + React + TypeScript app for the MVP, aimed at smartboard or one shared classroom device voting. Keep poll math in pure domain helpers, render Chart.js graphs through focused components, and verify the actual teacher/student flow with unit tests plus browser smoke tests. Multi-device voting needs a backend or realtime database and should be handled in a separate follow-up plan.

**Tech Stack:** Vite, React, TypeScript, Chart.js, react-chartjs-2, Vitest, React Testing Library, Playwright, GitHub Pages.

---

## Current Repo State

- Path: `/Users/kimhongnyeon/Dev/codex/live-class-poll-graph-maker`
- Current files: empty directory except this plan after creation.
- Git state: no `.git` repository yet.
- Implementation assumption: start from an empty greenfield folder and initialize Git during Task 1.
- AGENTS note: if executing this with subagents, worker subagents should use `GPT-5.3-Codex-Spark` when available; orchestrator and review remain on the main model.

## MVP Scope

This plan builds:

- Korean classroom-first UI for the project `우리 반 통계청`.
- Default poll question and four options: `피자`, `치킨`, `떡볶이`, `햄버거`.
- Teacher-editable question and option labels before or during a session.
- Large voting buttons for smartboard/class device use.
- Hidden results until the teacher presses `결과 보기`.
- Live vote count updates.
- Three result views: Chart.js bar graph, Chart.js pie graph, CSS strip graph.
- Teacher discussion prompts connected to graph choice and interpretation.
- Reset with confirmation to protect class data.
- Accessible live status feedback for vote changes.
- Unit tests for poll math and chart models.
- UI flow tests and Playwright smoke tests for desktop/mobile.

This plan does not build:

- Multi-device realtime voting from student phones/tablets.
- Login, class roster, or per-student identity.
- Server-side storage.

If multi-device voting becomes required, create a separate Firebase/Supabase realtime plan after this MVP is working.

## File Structure

- Create: `package.json` - npm scripts and dependencies.
- Create: `.gitignore` - keep dependencies, build output, and generated TypeScript artifacts out of Git.
- Create: `index.html` - Vite app entry shell and Korean metadata.
- Create: `vite.config.ts` - React/Vitest configuration and GitHub Pages base path.
- Create: `tsconfig.json` - TypeScript project references.
- Create: `tsconfig.app.json` - app and test TypeScript config.
- Create: `tsconfig.node.json` - Vite and Playwright config TypeScript config.
- Create: `playwright.config.ts` - browser smoke config.
- Create: `src/main.tsx` - React root entry.
- Create: `src/App.tsx` - app state, teacher controls, voting flow.
- Create: `src/App.css` - responsive classroom UI styling.
- Create: `src/App.smoke.test.tsx` - scaffold smoke test so the baseline test command passes.
- Create: `src/domain/poll.ts` - pure poll state helpers.
- Create: `src/domain/poll.test.ts` - poll helper tests.
- Create: `src/domain/chartModels.ts` - pure graph data helpers.
- Create: `src/domain/chartModels.test.ts` - graph model tests.
- Create: `src/data/presetPoll.ts` - default classroom question/options/colors.
- Create: `src/components/TeacherPanel.tsx` - question and option editing, reset control.
- Create: `src/components/PollBooth.tsx` - student-facing voting buttons and counts.
- Create: `src/components/ResultDashboard.tsx` - bar, pie, strip graph rendering.
- Create: `src/test/setup.tsx` - Vitest setup and Chart.js component mocks.
- Create: `src/App.test.tsx` - teacher/student journey tests.
- Create: `tests/poll-flow.spec.ts` - Playwright desktop/mobile smoke test.
- Create: `README.md` - lesson context, local commands, classroom use guide.
- Create: `.github/workflows/deploy-pages.yml` - GitHub Pages CI/deploy workflow.

## Task 1: Scaffold The Greenfield React App

**Files:**
- Create: `package.json`
- Create: `.gitignore`
- Create: `index.html`
- Create: `vite.config.ts`
- Create: `tsconfig.json`
- Create: `tsconfig.app.json`
- Create: `tsconfig.node.json`
- Create: `src/main.tsx`
- Create: `src/App.tsx`
- Create: `src/App.css`
- Create: `src/App.smoke.test.tsx`
- Create: `src/test/setup.tsx`

- [ ] **Step 1: Initialize Git**

Run:

```bash
git init
```

Expected:

```text
Initialized empty Git repository
```

- [ ] **Step 2: Create `package.json`**

Create `package.json`:

```json
{
  "name": "live-class-poll-graph-maker",
  "private": true,
  "version": "0.1.0",
  "type": "module",
  "scripts": {
    "dev": "vite --host 127.0.0.1",
    "build": "tsc -b && vite build",
    "preview": "vite preview --host 127.0.0.1",
    "test": "vitest run",
    "test:watch": "vitest",
    "e2e": "playwright test"
  },
  "dependencies": {
    "chart.js": "^4.5.0",
    "react": "^19.0.0",
    "react-chartjs-2": "^5.3.0",
    "react-dom": "^19.0.0"
  },
  "devDependencies": {
    "@playwright/test": "^1.56.0",
    "@testing-library/jest-dom": "^6.6.0",
    "@testing-library/react": "^16.1.0",
    "@testing-library/user-event": "^14.6.0",
    "@types/node": "^22.10.0",
    "@types/react": "^19.0.0",
    "@types/react-dom": "^19.0.0",
    "@vitejs/plugin-react": "^5.0.0",
    "jsdom": "^25.0.0",
    "typescript": "^5.7.0",
    "vite": "^6.0.0",
    "vitest": "^2.1.0"
  }
}
```

- [ ] **Step 3: Install dependencies**

Run:

```bash
npm install
```

Expected:

```text
added ... packages
```

- [ ] **Step 4: Create `index.html`**

Create `.gitignore`:

```gitignore
node_modules/
dist/
*.tsbuildinfo
vite.config.js
vite.config.d.ts
```

- [ ] **Step 5: Create `index.html`**

Create `index.html`:

```html
<!doctype html>
<html lang="ko">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta
      name="description"
      content="5-6학년 자료와 가능성 수업을 위한 실시간 투표 및 그래프 만들기 웹앱"
    />
    <title>우리 반 통계청 | Live Class Poll & Graph Maker</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

- [ ] **Step 6: Create TypeScript and Vite config**

Create `tsconfig.json`:

```json
{
  "files": [],
  "references": [
    { "path": "./tsconfig.app.json" },
    { "path": "./tsconfig.node.json" }
  ]
}
```

Create `tsconfig.app.json`:

```json
{
  "compilerOptions": {
    "target": "ES2020",
    "useDefineForClassFields": true,
    "lib": ["DOM", "DOM.Iterable", "ES2020"],
    "allowJs": false,
    "skipLibCheck": true,
    "esModuleInterop": true,
    "allowSyntheticDefaultImports": true,
    "strict": true,
    "forceConsistentCasingInFileNames": true,
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "noEmit": true,
    "jsx": "react-jsx",
    "types": ["vitest/globals"]
  },
  "include": ["src", "tests"]
}
```

Create `tsconfig.node.json`:

```json
{
  "compilerOptions": {
    "composite": true,
    "tsBuildInfoFile": "./node_modules/.tmp/tsconfig.node.tsbuildinfo",
    "skipLibCheck": true,
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "allowSyntheticDefaultImports": true,
    "strict": true,
    "noEmit": true,
    "types": ["node"]
  },
  "include": ["vite.config.ts", "playwright.config.ts"]
}
```

Create `vite.config.ts`:

```ts
/// <reference types="vitest" />

import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  base: process.env.GITHUB_PAGES === "true" ? "/live-class-poll-graph-maker/" : "/",
  plugins: [react()],
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: "./src/test/setup.tsx",
    css: true,
  },
});
```

- [ ] **Step 7: Create a minimal React app**

Create `src/main.tsx`:

```tsx
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import "./App.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
```

Create `src/App.tsx`:

```tsx
export default function App() {
  return (
    <main className="app-shell">
      <section className="app-hero" aria-labelledby="app-title">
        <p className="app-kicker">수학 · 창체 융합</p>
        <h1 id="app-title">우리 반 통계청</h1>
        <p>투표 결과를 막대그래프, 원그래프, 띠그래프로 바꾸어 비교합니다.</p>
      </section>
    </main>
  );
}
```

Create `src/App.css`:

```css
:root {
  color: #172033;
  background: #f6f7fb;
  font-family:
    Inter, Pretendard, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI",
    sans-serif;
}

* {
  box-sizing: border-box;
}

body {
  margin: 0;
  min-width: 320px;
  min-height: 100vh;
}

button,
input {
  font: inherit;
}

.app-shell {
  min-height: 100vh;
  padding: 24px;
}

.app-hero {
  margin: 0 auto;
  max-width: 1120px;
}

.app-kicker {
  margin: 0 0 8px;
  color: #0f766e;
  font-weight: 800;
}

h1 {
  margin: 0 0 12px;
  font-size: clamp(2rem, 5vw, 4rem);
  letter-spacing: 0;
}
```

Create `src/test/setup.tsx`:

```tsx
import "@testing-library/jest-dom/vitest";
import type { ReactNode } from "react";
import { vi } from "vitest";

vi.mock("react-chartjs-2", () => ({
  Bar: ({ children }: { children?: ReactNode }) => (
    <div data-testid="bar-chart" role="img" aria-label="막대그래프">
      {children}
    </div>
  ),
  Pie: ({ children }: { children?: ReactNode }) => (
    <div data-testid="pie-chart" role="img" aria-label="원그래프">
      {children}
    </div>
  ),
}));
```

- [ ] **Step 8: Create a scaffold smoke test**

Create `src/App.smoke.test.tsx`:

```tsx
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import App from "./App";

describe("App scaffold", () => {
  it("renders the classroom statistics title", () => {
    render(<App />);

    expect(screen.getByRole("heading", { name: "우리 반 통계청" })).toBeInTheDocument();
  });
});
```

- [ ] **Step 9: Run the scaffold checks**

Run:

```bash
npm run build
npm test
```

Expected:

```text
vite build
PASS src/App.smoke.test.tsx
```

- [ ] **Step 10: Commit scaffold**

Run:

```bash
git add .gitignore package.json package-lock.json index.html vite.config.ts tsconfig.json tsconfig.app.json tsconfig.node.json src
git commit -m "chore: scaffold live class poll app"
```

Expected:

```text
[main ...] chore: scaffold live class poll app
```

## Task 2: Build The Poll Domain Model

**Files:**
- Create: `src/data/presetPoll.ts`
- Create: `src/domain/poll.ts`
- Create: `src/domain/poll.test.ts`

- [ ] **Step 1: Write failing poll helper tests**

Create `src/domain/poll.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { createDefaultPoll } from "../data/presetPoll";
import {
  castVote,
  resetVotes,
  totalVotes,
  updateOptionLabel,
  updateQuestion,
} from "./poll";

describe("poll helpers", () => {
  it("casts a vote without mutating the original poll", () => {
    const poll = createDefaultPoll();
    const updated = castVote(poll, "pizza");

    expect(updated.options.find((option) => option.id === "pizza")?.votes).toBe(1);
    expect(poll.options.find((option) => option.id === "pizza")?.votes).toBe(0);
    expect(totalVotes(updated)).toBe(1);
  });

  it("ignores an unknown option id", () => {
    const poll = createDefaultPoll();
    const updated = castVote(poll, "not-real");

    expect(updated).toEqual(poll);
  });

  it("resets votes while keeping the question and option labels", () => {
    const poll = castVote(castVote(createDefaultPoll(), "chicken"), "tteokbokki");
    const reset = resetVotes(poll);

    expect(totalVotes(reset)).toBe(0);
    expect(reset.question).toBe("다음 주 체육 시간에 하고 싶은 활동은?");
    expect(reset.options.map((option) => option.label)).toEqual([
      "피자",
      "치킨",
      "떡볶이",
      "햄버거",
    ]);
  });

  it("updates teacher-authored question and option labels", () => {
    const poll = createDefaultPoll();
    const updatedQuestion = updateQuestion(poll, "현장체험학습으로 가고 싶은 곳은?");
    const updatedOption = updateOptionLabel(updatedQuestion, "pizza", "과학관");

    expect(updatedOption.question).toBe("현장체험학습으로 가고 싶은 곳은?");
    expect(updatedOption.options[0].label).toBe("과학관");
  });

  it("keeps the previous label when an edited option is blank", () => {
    const poll = createDefaultPoll();
    const updated = updateOptionLabel(poll, "pizza", "   ");

    expect(updated.options[0].label).toBe("피자");
  });
});
```

- [ ] **Step 2: Run the failing test**

Run:

```bash
npm test -- src/domain/poll.test.ts
```

Expected:

```text
FAIL src/domain/poll.test.ts
Cannot find module
```

- [ ] **Step 3: Implement default poll data**

Create `src/data/presetPoll.ts`:

```ts
import type { PollState } from "../domain/poll";

export const pollColors = ["#2563eb", "#dc2626", "#16a34a", "#f59e0b"] as const;

export function createDefaultPoll(): PollState {
  return {
    question: "다음 주 체육 시간에 하고 싶은 활동은?",
    options: [
      { id: "pizza", label: "피자", votes: 0, color: pollColors[0] },
      { id: "chicken", label: "치킨", votes: 0, color: pollColors[1] },
      { id: "tteokbokki", label: "떡볶이", votes: 0, color: pollColors[2] },
      { id: "burger", label: "햄버거", votes: 0, color: pollColors[3] },
    ],
  };
}
```

- [ ] **Step 4: Implement poll helpers**

Create `src/domain/poll.ts`:

```ts
export type PollOption = {
  id: string;
  label: string;
  votes: number;
  color: string;
};

export type PollState = {
  question: string;
  options: PollOption[];
};

export function totalVotes(poll: PollState): number {
  return poll.options.reduce((sum, option) => sum + option.votes, 0);
}

export function castVote(poll: PollState, optionId: string): PollState {
  if (!poll.options.some((option) => option.id === optionId)) {
    return poll;
  }

  return {
    ...poll,
    options: poll.options.map((option) =>
      option.id === optionId ? { ...option, votes: option.votes + 1 } : option,
    ),
  };
}

export function resetVotes(poll: PollState): PollState {
  return {
    ...poll,
    options: poll.options.map((option) => ({ ...option, votes: 0 })),
  };
}

export function updateQuestion(poll: PollState, question: string): PollState {
  const trimmed = question.trim();
  return {
    ...poll,
    question: trimmed.length > 0 ? trimmed : poll.question,
  };
}

export function updateOptionLabel(
  poll: PollState,
  optionId: string,
  label: string,
): PollState {
  const trimmed = label.trim();
  if (trimmed.length === 0) {
    return poll;
  }

  return {
    ...poll,
    options: poll.options.map((option) =>
      option.id === optionId ? { ...option, label: trimmed } : option,
    ),
  };
}
```

- [ ] **Step 5: Run poll tests**

Run:

```bash
npm test -- src/domain/poll.test.ts
```

Expected:

```text
PASS src/domain/poll.test.ts
```

- [ ] **Step 6: Commit poll domain**

Run:

```bash
git add src/data/presetPoll.ts src/domain/poll.ts src/domain/poll.test.ts
git commit -m "feat: add poll state helpers"
```

Expected:

```text
[main ...] feat: add poll state helpers
```

## Task 3: Build Graph Data Models

**Files:**
- Create: `src/domain/chartModels.ts`
- Create: `src/domain/chartModels.test.ts`

- [ ] **Step 1: Write failing chart model tests**

Create `src/domain/chartModels.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { createDefaultPoll } from "../data/presetPoll";
import { castVote } from "./poll";
import {
  buildBarChartData,
  buildPieChartData,
  buildStripSegments,
  getLeadingOptionLabels,
} from "./chartModels";

describe("chart model helpers", () => {
  it("builds Chart.js bar chart data from poll options", () => {
    const poll = castVote(castVote(createDefaultPoll(), "pizza"), "chicken");
    const chartData = buildBarChartData(poll);

    expect(chartData.labels).toEqual(["피자", "치킨", "떡볶이", "햄버거"]);
    expect(chartData.datasets[0].data).toEqual([1, 1, 0, 0]);
    expect(chartData.datasets[0].backgroundColor).toEqual([
      "#2563eb",
      "#dc2626",
      "#16a34a",
      "#f59e0b",
    ]);
  });

  it("builds Chart.js pie chart data from poll options", () => {
    const poll = castVote(createDefaultPoll(), "tteokbokki");
    const chartData = buildPieChartData(poll);

    expect(chartData.labels).toEqual(["피자", "치킨", "떡볶이", "햄버거"]);
    expect(chartData.datasets[0].data).toEqual([0, 0, 1, 0]);
  });

  it("creates strip graph segments with rounded percentages", () => {
    let poll = createDefaultPoll();
    poll = castVote(poll, "pizza");
    poll = castVote(poll, "pizza");
    poll = castVote(poll, "burger");

    expect(buildStripSegments(poll)).toEqual([
      { id: "pizza", label: "피자", votes: 2, color: "#2563eb", percent: 67 },
      { id: "chicken", label: "치킨", votes: 0, color: "#dc2626", percent: 0 },
      { id: "tteokbokki", label: "떡볶이", votes: 0, color: "#16a34a", percent: 0 },
      { id: "burger", label: "햄버거", votes: 1, color: "#f59e0b", percent: 33 },
    ]);
  });

  it("returns 0 percent segments when there are no votes", () => {
    const poll = createDefaultPoll();

    expect(buildStripSegments(poll).map((segment) => segment.percent)).toEqual([0, 0, 0, 0]);
  });

  it("finds every tied leading option", () => {
    let poll = createDefaultPoll();
    poll = castVote(poll, "pizza");
    poll = castVote(poll, "chicken");

    expect(getLeadingOptionLabels(poll)).toEqual(["피자", "치킨"]);
  });
});
```

- [ ] **Step 2: Run the failing chart model test**

Run:

```bash
npm test -- src/domain/chartModels.test.ts
```

Expected:

```text
FAIL src/domain/chartModels.test.ts
Cannot find module
```

- [ ] **Step 3: Implement chart model helpers**

Create `src/domain/chartModels.ts`:

```ts
import type { ChartData } from "chart.js";
import type { PollState } from "./poll";
import { totalVotes } from "./poll";

export type StripSegment = {
  id: string;
  label: string;
  votes: number;
  color: string;
  percent: number;
};

export function buildBarChartData(poll: PollState): ChartData<"bar", number[], string> {
  return {
    labels: poll.options.map((option) => option.label),
    datasets: [
      {
        label: "득표수",
        data: poll.options.map((option) => option.votes),
        backgroundColor: poll.options.map((option) => option.color),
        borderRadius: 8,
      },
    ],
  };
}

export function buildPieChartData(poll: PollState): ChartData<"pie", number[], string> {
  return {
    labels: poll.options.map((option) => option.label),
    datasets: [
      {
        label: "득표 비율",
        data: poll.options.map((option) => option.votes),
        backgroundColor: poll.options.map((option) => option.color),
        borderColor: "#ffffff",
        borderWidth: 2,
      },
    ],
  };
}

export function buildStripSegments(poll: PollState): StripSegment[] {
  const total = totalVotes(poll);

  return poll.options.map((option) => ({
    id: option.id,
    label: option.label,
    votes: option.votes,
    color: option.color,
    percent: total === 0 ? 0 : Math.round((option.votes / total) * 100),
  }));
}

export function getLeadingOptionLabels(poll: PollState): string[] {
  const highest = Math.max(...poll.options.map((option) => option.votes));

  if (highest === 0) {
    return [];
  }

  return poll.options
    .filter((option) => option.votes === highest)
    .map((option) => option.label);
}
```

- [ ] **Step 4: Run chart model tests**

Run:

```bash
npm test -- src/domain/chartModels.test.ts
```

Expected:

```text
PASS src/domain/chartModels.test.ts
```

- [ ] **Step 5: Run all unit tests**

Run:

```bash
npm test
```

Expected:

```text
PASS src/domain/poll.test.ts
PASS src/domain/chartModels.test.ts
```

- [ ] **Step 6: Commit chart models**

Run:

```bash
git add src/domain/chartModels.ts src/domain/chartModels.test.ts
git commit -m "feat: add graph data models"
```

Expected:

```text
[main ...] feat: add graph data models
```

## Task 4: Implement The Classroom Voting UI

**Files:**
- Modify: `src/App.tsx`
- Modify: `src/App.css`
- Create: `src/components/TeacherPanel.tsx`
- Create: `src/components/PollBooth.tsx`
- Create: `src/components/ResultDashboard.tsx`
- Create: `src/App.test.tsx`

- [ ] **Step 1: Write failing teacher/student journey tests**

Create `src/App.test.tsx`:

```tsx
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import App from "./App";

describe("Live Class Poll & Graph Maker", () => {
  it("lets students vote and announces the updated count", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole("button", { name: /피자에 투표/ }));
    await user.click(screen.getByRole("button", { name: /피자에 투표/ }));
    await user.click(screen.getByRole("button", { name: /치킨에 투표/ }));

    expect(screen.getByText("총 3표")).toBeInTheDocument();
    expect(screen.getByTestId("live-status")).toHaveTextContent("치킨 1표, 전체 3표");
  });

  it("keeps results hidden until the teacher asks to see them", async () => {
    const user = userEvent.setup();
    render(<App />);

    expect(screen.queryByRole("heading", { name: "결과 그래프" })).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "결과 보기" }));

    expect(screen.getByRole("heading", { name: "결과 그래프" })).toBeInTheDocument();
    expect(screen.getByTestId("bar-chart")).toBeInTheDocument();
    expect(screen.getByTestId("pie-chart")).toBeInTheDocument();
    expect(screen.getByTestId("strip-graph")).toBeInTheDocument();
  });

  it("updates the poll question and option labels from teacher controls", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.clear(screen.getByLabelText("투표 질문"));
    await user.type(screen.getByLabelText("투표 질문"), "현장체험학습으로 가고 싶은 곳은?");
    await user.clear(screen.getByLabelText("선택지 1"));
    await user.type(screen.getByLabelText("선택지 1"), "과학관");

    expect(screen.getByRole("heading", { name: "현장체험학습으로 가고 싶은 곳은?" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /과학관에 투표/ })).toBeInTheDocument();
  });

  it("requires confirmation before resetting all votes", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole("button", { name: /피자에 투표/ }));
    await user.click(screen.getByRole("button", { name: "투표 초기화" }));

    expect(screen.getByText("초기화하려면 한 번 더 눌러 주세요.")).toBeInTheDocument();
    expect(screen.getByText("총 1표")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "정말 초기화" }));

    expect(screen.getByText("총 0표")).toBeInTheDocument();
  });

  it("shows graph discussion prompts with the current leader", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole("button", { name: /떡볶이에 투표/ }));
    await user.click(screen.getByRole("button", { name: "결과 보기" }));

    const promptRegion = screen.getByRole("region", { name: "그래프 해석 질문" });
    expect(within(promptRegion).getByText(/현재 1등: 떡볶이/)).toBeInTheDocument();
    expect(within(promptRegion).getByText(/어떤 그래프에서 1등을 가장 빨리 찾을 수 있나요/)).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Run the failing app tests**

Run:

```bash
npm test -- src/App.test.tsx
```

Expected:

```text
FAIL src/App.test.tsx
```

- [ ] **Step 3: Implement `TeacherPanel.tsx`**

Create `src/components/TeacherPanel.tsx`:

```tsx
import { useState } from "react";
import type { PollState } from "../domain/poll";

type TeacherPanelProps = {
  poll: PollState;
  confirmReset: boolean;
  onQuestionChange: (question: string) => void;
  onOptionLabelChange: (optionId: string, label: string) => void;
  onRequestReset: () => void;
};

export function TeacherPanel({
  poll,
  confirmReset,
  onQuestionChange,
  onOptionLabelChange,
  onRequestReset,
}: TeacherPanelProps) {
  const [draftQuestion, setDraftQuestion] = useState(poll.question);
  const [draftLabels, setDraftLabels] = useState<Record<string, string>>(() =>
    Object.fromEntries(poll.options.map((option) => [option.id, option.label])),
  );

  function handleQuestionChange(value: string) {
    setDraftQuestion(value);
    if (value.trim().length > 0) {
      onQuestionChange(value);
    }
  }

  function handleOptionLabelChange(optionId: string, value: string) {
    setDraftLabels((current) => ({ ...current, [optionId]: value }));
    if (value.trim().length > 0) {
      onOptionLabelChange(optionId, value);
    }
  }

  return (
    <section className="teacher-panel" aria-labelledby="teacher-panel-title">
      <div>
        <p className="section-kicker">교사용 설정</p>
        <h2 id="teacher-panel-title">질문과 선택지</h2>
      </div>

      <label className="field">
        <span>투표 질문</span>
        <input
          value={draftQuestion}
          onChange={(event) => handleQuestionChange(event.target.value)}
          maxLength={48}
          aria-label="투표 질문"
        />
      </label>

      <div className="option-editor-grid" aria-label="선택지 편집">
        {poll.options.map((option, index) => (
          <label className="field compact" key={option.id}>
            <span>선택지 {index + 1}</span>
            <input
              value={draftLabels[option.id] ?? option.label}
              onChange={(event) => handleOptionLabelChange(option.id, event.target.value)}
              maxLength={16}
              aria-label={`선택지 ${index + 1}`}
            />
          </label>
        ))}
      </div>

      <div className="reset-row">
        <button className="ghost-button" type="button" onClick={onRequestReset}>
          {confirmReset ? "정말 초기화" : "투표 초기화"}
        </button>
        {confirmReset ? (
          <p className="reset-warning" role="status">
            초기화하려면 한 번 더 눌러 주세요.
          </p>
        ) : null}
      </div>
    </section>
  );
}
```

- [ ] **Step 4: Implement `PollBooth.tsx`**

Create `src/components/PollBooth.tsx`:

```tsx
import type { CSSProperties } from "react";
import type { PollState } from "../domain/poll";
import { totalVotes } from "../domain/poll";

type PollBoothProps = {
  poll: PollState;
  onVote: (optionId: string) => void;
  onShowResults: () => void;
  showResults: boolean;
};

export function PollBooth({ poll, onVote, onShowResults, showResults }: PollBoothProps) {
  const total = totalVotes(poll);

  return (
    <section className="poll-booth" aria-labelledby="poll-question">
      <div className="poll-heading-row">
        <div>
          <p className="section-kicker">투표 화면</p>
          <h2 id="poll-question">{poll.question}</h2>
        </div>
        <strong className="total-pill">총 {total}표</strong>
      </div>

      <div className="vote-grid">
        {poll.options.map((option) => (
          <button
            className="vote-button"
            key={option.id}
            type="button"
            style={{ "--option-color": option.color } as CSSProperties}
            onClick={() => onVote(option.id)}
            aria-label={`${option.label}에 투표`}
            aria-describedby={`${option.id}-count`}
          >
            <span>{option.label}</span>
            <strong id={`${option.id}-count`}>{option.votes}표</strong>
          </button>
        ))}
      </div>

      <button className="primary-button" type="button" onClick={onShowResults}>
        {showResults ? "결과 업데이트" : "결과 보기"}
      </button>
    </section>
  );
}
```

- [ ] **Step 5: Implement `ResultDashboard.tsx`**

Create `src/components/ResultDashboard.tsx`:

```tsx
import {
  ArcElement,
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Legend,
  LinearScale,
  Tooltip,
} from "chart.js";
import { Bar, Pie } from "react-chartjs-2";
import {
  buildBarChartData,
  buildPieChartData,
  buildStripSegments,
  getLeadingOptionLabels,
} from "../domain/chartModels";
import type { CSSProperties } from "react";
import type { PollState } from "../domain/poll";

ChartJS.register(ArcElement, BarElement, CategoryScale, LinearScale, Legend, Tooltip);

type ResultDashboardProps = {
  poll: PollState;
};

export function ResultDashboard({ poll }: ResultDashboardProps) {
  const stripSegments = buildStripSegments(poll);
  const leaders = getLeadingOptionLabels(poll);
  const leaderText = leaders.length > 0 ? leaders.join(", ") : "아직 없음";

  return (
    <section className="result-dashboard" aria-labelledby="result-title">
      <div className="result-header">
        <p className="section-kicker">결과 화면</p>
        <h2 id="result-title">결과 그래프</h2>
      </div>

      <div className="graph-grid">
        <article className="graph-panel" aria-label="막대그래프 결과">
          <h3>막대그래프</h3>
          <Bar
            data={buildBarChartData(poll)}
            options={{
              responsive: true,
              maintainAspectRatio: false,
              plugins: {
                legend: { display: false },
                tooltip: { enabled: true },
              },
              scales: {
                y: {
                  beginAtZero: true,
                  ticks: { precision: 0 },
                },
              },
            }}
          />
        </article>

        <article className="graph-panel" aria-label="원그래프 결과">
          <h3>원그래프</h3>
          <Pie
            data={buildPieChartData(poll)}
            options={{
              responsive: true,
              maintainAspectRatio: false,
              plugins: {
                legend: { position: "bottom" },
                tooltip: { enabled: true },
              },
            }}
          />
        </article>

        <article className="graph-panel wide" aria-label="띠그래프 결과">
          <h3>띠그래프</h3>
          <div className="strip-graph" data-testid="strip-graph" aria-label="띠그래프">
            {stripSegments.map((segment) => (
              <div
                className="strip-segment"
                key={segment.id}
                style={{
                  "--segment-color": segment.color,
                  width: `${segment.percent}%`,
                } as CSSProperties}
                title={`${segment.label} ${segment.percent}%`}
              >
                {segment.percent >= 12 ? `${segment.label} ${segment.percent}%` : ""}
              </div>
            ))}
          </div>
          <ul className="strip-legend" aria-label="띠그래프 범례">
            {stripSegments.map((segment) => (
              <li key={segment.id}>
                <span style={{ backgroundColor: segment.color }} />
                {segment.label}: {segment.votes}표, {segment.percent}%
              </li>
            ))}
          </ul>
        </article>
      </div>

      <section className="discussion-prompts" aria-label="그래프 해석 질문">
        <p>현재 1등: {leaderText}</p>
        <p>어떤 그래프에서 1등을 가장 빨리 찾을 수 있나요?</p>
        <p>전체에서 차지하는 비율을 말할 때는 어떤 그래프가 더 편한가요?</p>
      </section>
    </section>
  );
}
```

- [ ] **Step 6: Replace `App.tsx` with full app state**

Modify `src/App.tsx`:

```tsx
import { useState } from "react";
import { PollBooth } from "./components/PollBooth";
import { ResultDashboard } from "./components/ResultDashboard";
import { TeacherPanel } from "./components/TeacherPanel";
import { createDefaultPoll } from "./data/presetPoll";
import {
  castVote,
  resetVotes,
  totalVotes,
  updateOptionLabel,
  updateQuestion,
} from "./domain/poll";

export default function App() {
  const [poll, setPoll] = useState(createDefaultPoll);
  const [showResults, setShowResults] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [liveMessage, setLiveMessage] = useState("아직 투표가 없습니다.");

  function handleVote(optionId: string) {
    setConfirmReset(false);
    setPoll((currentPoll) => {
      const nextPoll = castVote(currentPoll, optionId);
      const option = nextPoll.options.find((item) => item.id === optionId);
      const count = option?.votes ?? 0;
      setLiveMessage(`${option?.label ?? "선택지"} ${count}표, 전체 ${totalVotes(nextPoll)}표`);
      return nextPoll;
    });
  }

  function handleReset() {
    if (!confirmReset) {
      setConfirmReset(true);
      return;
    }

    setPoll((currentPoll) => resetVotes(currentPoll));
    setShowResults(false);
    setConfirmReset(false);
    setLiveMessage("투표가 초기화되었습니다.");
  }

  return (
    <main className="app-shell">
      <section className="app-hero" aria-labelledby="app-title">
        <p className="app-kicker">수학 · 창체 융합</p>
        <h1 id="app-title">우리 반 통계청</h1>
        <p>
          학급 의사결정 데이터를 모아 막대그래프, 원그래프, 띠그래프로 비교합니다.
        </p>
      </section>

      <div className="workspace-layout">
        <TeacherPanel
          poll={poll}
          confirmReset={confirmReset}
          onQuestionChange={(question) => setPoll((current) => updateQuestion(current, question))}
          onOptionLabelChange={(optionId, label) =>
            setPoll((current) => updateOptionLabel(current, optionId, label))
          }
          onRequestReset={handleReset}
        />

        <PollBooth
          poll={poll}
          onVote={handleVote}
          onShowResults={() => setShowResults(true)}
          showResults={showResults}
        />
      </div>

      <p className="sr-only" role="status" aria-live="polite" data-testid="live-status">
        {liveMessage}
      </p>

      {showResults ? <ResultDashboard poll={poll} /> : null}
    </main>
  );
}
```

- [ ] **Step 7: Replace `App.css` with responsive classroom styling**

Modify `src/App.css`:

```css
:root {
  color: #172033;
  background: #f6f7fb;
  font-family:
    Inter, Pretendard, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI",
    sans-serif;
}

* {
  box-sizing: border-box;
}

body {
  margin: 0;
  min-width: 320px;
  min-height: 100vh;
}

button,
input {
  font: inherit;
}

button {
  cursor: pointer;
}

.app-shell {
  min-height: 100vh;
  padding: 24px;
}

.app-hero,
.workspace-layout,
.result-dashboard {
  margin: 0 auto;
  max-width: 1180px;
}

.app-hero {
  padding: 20px 0 28px;
}

.app-kicker,
.section-kicker {
  margin: 0 0 8px;
  color: #0f766e;
  font-size: 0.9rem;
  font-weight: 800;
}

h1,
h2,
h3,
p {
  letter-spacing: 0;
}

h1 {
  margin: 0 0 12px;
  font-size: clamp(2.25rem, 5vw, 4.5rem);
}

h2 {
  margin: 0;
  font-size: 1.45rem;
}

h3 {
  margin: 0 0 12px;
  font-size: 1rem;
}

.app-hero p:last-child {
  margin: 0;
  max-width: 760px;
  color: #475569;
  font-size: 1.1rem;
  line-height: 1.6;
}

.workspace-layout {
  display: grid;
  grid-template-columns: minmax(280px, 360px) minmax(0, 1fr);
  gap: 18px;
  align-items: start;
}

.teacher-panel,
.poll-booth,
.graph-panel,
.discussion-prompts {
  border: 1px solid #dbe4ef;
  border-radius: 8px;
  background: #ffffff;
  box-shadow: 0 10px 30px rgba(15, 23, 42, 0.06);
}

.teacher-panel,
.poll-booth {
  padding: 18px;
}

.field {
  display: grid;
  gap: 6px;
  margin-top: 16px;
}

.field span {
  color: #475569;
  font-size: 0.9rem;
  font-weight: 700;
}

.field input {
  width: 100%;
  border: 1px solid #cbd5e1;
  border-radius: 8px;
  padding: 11px 12px;
  color: #172033;
  background: #ffffff;
}

.field input:focus {
  border-color: #2563eb;
  outline: 3px solid rgba(37, 99, 235, 0.18);
}

.option-editor-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}

.reset-row {
  margin-top: 18px;
}

.reset-warning {
  margin: 8px 0 0;
  color: #b91c1c;
  font-weight: 700;
}

.poll-heading-row {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  align-items: start;
}

.total-pill {
  flex: 0 0 auto;
  border-radius: 999px;
  padding: 9px 14px;
  color: #ffffff;
  background: #172033;
}

.vote-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
  margin-top: 20px;
}

.vote-button {
  display: grid;
  min-height: 128px;
  border: 2px solid color-mix(in srgb, var(--option-color) 80%, #ffffff);
  border-radius: 8px;
  padding: 18px;
  color: #ffffff;
  background: var(--option-color);
  text-align: left;
}

.vote-button span {
  align-self: start;
  font-size: clamp(1.3rem, 3vw, 2.1rem);
  font-weight: 900;
}

.vote-button strong {
  align-self: end;
  font-size: 1.1rem;
}

.vote-button:focus,
.vote-button:hover,
.primary-button:focus,
.primary-button:hover,
.ghost-button:focus,
.ghost-button:hover {
  outline: 4px solid rgba(15, 118, 110, 0.22);
  outline-offset: 2px;
}

.primary-button,
.ghost-button {
  border: 0;
  border-radius: 8px;
  padding: 12px 16px;
  font-weight: 900;
}

.primary-button {
  margin-top: 18px;
  width: 100%;
  color: #ffffff;
  background: #0f766e;
}

.ghost-button {
  width: 100%;
  color: #172033;
  background: #e2e8f0;
}

.result-dashboard {
  padding-top: 22px;
}

.result-header {
  margin-bottom: 14px;
}

.graph-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 18px;
}

.graph-panel {
  min-height: 360px;
  padding: 18px;
}

.graph-panel.wide {
  grid-column: 1 / -1;
  min-height: auto;
}

.graph-panel canvas {
  max-height: 300px;
}

.strip-graph {
  display: flex;
  width: 100%;
  min-height: 70px;
  overflow: hidden;
  border: 1px solid #cbd5e1;
  border-radius: 8px;
  background: #f8fafc;
}

.strip-segment {
  display: grid;
  min-width: 0;
  place-items: center;
  overflow: hidden;
  color: #ffffff;
  background: var(--segment-color);
  font-weight: 900;
  white-space: nowrap;
}

.strip-legend {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 10px;
  margin: 14px 0 0;
  padding: 0;
  list-style: none;
}

.strip-legend li {
  display: flex;
  min-width: 0;
  gap: 8px;
  align-items: center;
  color: #334155;
  font-size: 0.95rem;
}

.strip-legend span {
  flex: 0 0 14px;
  width: 14px;
  height: 14px;
  border-radius: 4px;
}

.discussion-prompts {
  margin-top: 18px;
  padding: 18px;
}

.discussion-prompts p {
  margin: 0;
  font-weight: 800;
}

.discussion-prompts p + p {
  margin-top: 8px;
  color: #475569;
  font-weight: 700;
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}

@media (max-width: 840px) {
  .app-shell {
    padding: 16px;
  }

  .workspace-layout,
  .graph-grid {
    grid-template-columns: 1fr;
  }

  .vote-grid,
  .option-editor-grid,
  .strip-legend {
    grid-template-columns: 1fr;
  }

  .poll-heading-row {
    flex-direction: column;
  }

  .total-pill {
    align-self: stretch;
    text-align: center;
  }
}
```

- [ ] **Step 8: Run app tests**

Run:

```bash
npm test -- src/App.test.tsx
```

Expected:

```text
PASS src/App.test.tsx
```

- [ ] **Step 9: Run all tests and build**

Run:

```bash
npm test
npm run build
```

Expected:

```text
PASS src/domain/poll.test.ts
PASS src/domain/chartModels.test.ts
PASS src/App.test.tsx
vite build
```

- [ ] **Step 10: Commit classroom UI**

Run:

```bash
git add src/App.tsx src/App.css src/App.test.tsx src/components
git commit -m "feat: build classroom poll workflow"
```

Expected:

```text
[main ...] feat: build classroom poll workflow
```

## Task 5: Add Browser Smoke Tests

**Files:**
- Create: `playwright.config.ts`
- Create: `tests/poll-flow.spec.ts`

- [ ] **Step 1: Create Playwright config**

Create `playwright.config.ts`:

```ts
import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./tests",
  timeout: 30_000,
  expect: {
    timeout: 5_000,
  },
  use: {
    baseURL: "http://127.0.0.1:4173",
    trace: "on-first-retry",
  },
  webServer: {
    command: "npm run preview -- --port 4173",
    url: "http://127.0.0.1:4173",
    reuseExistingServer: !process.env.CI,
  },
  projects: [
    {
      name: "desktop-chrome",
      use: { ...devices["Desktop Chrome"], viewport: { width: 1366, height: 900 } },
    },
    {
      name: "mobile-safari",
      use: { ...devices["iPhone 13"] },
    },
  ],
});
```

- [ ] **Step 2: Write Playwright flow test**

Create `tests/poll-flow.spec.ts`:

```ts
import { expect, test } from "@playwright/test";

test("teacher runs a poll and reviews all three graph types", async ({ page }) => {
  await page.goto("/");

  await expect(page.getByRole("heading", { name: "우리 반 통계청" })).toBeVisible();
  await page.getByRole("button", { name: /피자에 투표/ }).click();
  await page.getByRole("button", { name: /피자에 투표/ }).click();
  await page.getByRole("button", { name: /치킨에 투표/ }).click();

  await expect(page.getByText("총 3표")).toBeVisible();
  await page.getByRole("button", { name: "결과 보기" }).click();

  await expect(page.getByRole("heading", { name: "결과 그래프" })).toBeVisible();
  await expect(page.getByRole("article", { name: "막대그래프 결과" })).toBeVisible();
  await expect(page.getByRole("article", { name: "원그래프 결과" })).toBeVisible();
  await expect(page.getByRole("article", { name: "띠그래프 결과" })).toBeVisible();
  await expect(page.getByTestId("strip-graph")).toBeVisible();

  const horizontalOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  expect(horizontalOverflow).toBe(false);
});
```

- [ ] **Step 3: Build before E2E**

Run:

```bash
npm run build
```

Expected:

```text
vite build
```

- [ ] **Step 4: Run Playwright smoke tests**

Run:

```bash
npm run e2e
```

Expected:

```text
2 passed
```

- [ ] **Step 5: Commit browser smoke tests**

Run:

```bash
git add playwright.config.ts tests/poll-flow.spec.ts
git commit -m "test: add poll graph browser smoke"
```

Expected:

```text
[main ...] test: add poll graph browser smoke
```

## Task 6: Add Classroom Documentation

**Files:**
- Create: `README.md`

- [ ] **Step 1: Create README**

Create `README.md`:

```md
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

## 실행

```bash
npm install
npm run dev
```

## 검증

```bash
npm test
npm run build
npm run e2e
```

## 현재 범위

이 버전은 한 교실 기기 또는 스마트칠판 중심의 클라이언트 앱입니다. 학생 각자 기기에서 접속해 동시에 투표하는 기능은 Firebase, Supabase, 또는 별도 서버가 필요한 후속 기능입니다.
```

- [ ] **Step 2: Commit docs**

Run:

```bash
git add README.md
git commit -m "docs: add classroom usage guide"
```

Expected:

```text
[main ...] docs: add classroom usage guide
```

## Task 7: Add GitHub Pages Deployment

**Files:**
- Create: `.github/workflows/deploy-pages.yml`

- [ ] **Step 1: Create Pages workflow**

Create `.github/workflows/deploy-pages.yml`:

```yaml
name: Deploy GitHub Pages

on:
  push:
    branches:
      - main
  workflow_dispatch:

permissions:
  contents: read
  pages: write
  id-token: write

concurrency:
  group: pages
  cancel-in-progress: false

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - name: Checkout
        uses: actions/checkout@v4

      - name: Setup Node
        uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: npm

      - name: Install
        run: npm ci

      - name: Test
        run: npm test

      - name: Build
        run: npm run build
        env:
          GITHUB_PAGES: "true"

      - name: Setup Pages
        uses: actions/configure-pages@v5

      - name: Upload artifact
        uses: actions/upload-pages-artifact@v3
        with:
          path: dist

  deploy:
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    runs-on: ubuntu-latest
    needs: build
    steps:
      - name: Deploy to GitHub Pages
        id: deployment
        uses: actions/deploy-pages@v4
```

- [ ] **Step 2: Run local release gate**

Run:

```bash
npm test
npm run build
npm run e2e
```

Expected:

```text
PASS
vite build
2 passed
```

- [ ] **Step 3: Commit deployment workflow**

Run:

```bash
git add .github/workflows/deploy-pages.yml
git commit -m "ci: deploy live class poll to pages"
```

Expected:

```text
[main ...] ci: deploy live class poll to pages
```

- [ ] **Step 4: Push and verify Pages after the user approves deployment**

Run after a GitHub remote exists:

```bash
git push -u origin main
```

Expected:

```text
branch 'main' set up to track 'origin/main'
```

Then verify:

```bash
gh run list --workflow "Deploy GitHub Pages" --limit 1
gh run view --log
curl -I https://wbmaker2.github.io/live-class-poll-graph-maker/
```

Expected:

```text
completed success
HTTP/2 200
```

If `gh` is unavailable, use GitHub REST API or the GitHub web UI to confirm the Pages workflow before reporting deployment as complete.

## Final Verification Checklist

- [ ] `npm test` passes.
- [ ] `npm run build` passes.
- [ ] `npm run e2e` passes on desktop and mobile projects.
- [ ] Teacher can edit question and option labels.
- [ ] Vote buttons visibly update counts.
- [ ] `결과 보기` reveals all three graph types.
- [ ] `투표 초기화` requires two clicks.
- [ ] Mobile viewport has no horizontal overflow.
- [ ] README accurately states the MVP is client-only.
- [ ] If deployed, GitHub Pages workflow is `completed success` and public URL returns `HTTP 200`.

## Self-Review

- Spec coverage: the plan covers voting, four options, real-time counts, bar graph, pie graph, strip graph, teacher result reveal, and graph interpretation prompts. Multi-device voting is intentionally separated because it requires backend infrastructure not present in the prompt's Chart.js-only MVP.
- Placeholder scan: no placeholder markers or undefined implementation notes remain.
- Type consistency: `PollState`, `PollOption`, `StripSegment`, `castVote`, `resetVotes`, `updateQuestion`, `updateOptionLabel`, `buildBarChartData`, `buildPieChartData`, and `buildStripSegments` are defined before use.

## Execution Handoff

Plan complete and saved to `docs/superpowers/plans/2026-05-11-live-class-poll-graph-maker.md`.

Two execution options:

1. **Subagent-Driven (recommended)** - dispatch a fresh subagent per task, review between tasks, fast iteration. Per AGENTS.md, worker subagents should use `GPT-5.3-Codex-Spark` if available.
2. **Inline Execution** - execute tasks in this session using `superpowers:executing-plans`, batch execution with checkpoints.
