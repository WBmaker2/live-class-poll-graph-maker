import { useState } from "react";
import { createDefaultPoll } from "./data/presetPoll";
import { applyPollPreset, pollPresets } from "./data/pollPresets";
import {
  castVote,
  resetVotes,
  totalVotes,
  updateOptionLabel,
  updateQuestion,
  type PollState,
} from "./domain/poll";
import { PollBooth } from "./components/PollBooth";
import { ResultDashboard } from "./components/ResultDashboard";
import { TeacherPanel } from "./components/TeacherPanel";

const initialPoll: PollState = createDefaultPoll();

export default function App() {
  const [poll, setPoll] = useState(initialPoll);
  const [showResults, setShowResults] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [liveMessage, setLiveMessage] = useState("");

  const total = totalVotes(poll);

  function handleVote(optionId: string) {
    const updated = castVote(poll, optionId);
    const selected = updated.options.find((option) => option.id === optionId);

    if (!selected) {
      return;
    }

    setPoll(updated);
    setLiveMessage(`${selected.label} ${selected.votes}표, 전체 ${totalVotes(updated)}표`);
    setConfirmReset(false);
  }

  function handleQuestionChange(question: string) {
    setPoll((current) => updateQuestion(current, question));
    setConfirmReset(false);
  }

  function handleOptionLabelChange(optionId: string, label: string) {
    setPoll((current) => updateOptionLabel(current, optionId, label));
    setConfirmReset(false);
  }

  function handleRequestReset() {
    if (!confirmReset) {
      setConfirmReset(true);
      return;
    }

    setPoll((current) => resetVotes(current));
    setConfirmReset(false);
    setLiveMessage("투표가 초기화되었습니다.");
  }

  function handleApplyPreset(presetId: string) {
    const preset = pollPresets.find((item) => item.id === presetId);

    if (!preset) {
      return;
    }

    setPoll((current) => applyPollPreset(current, preset));
    setShowResults(false);
    setConfirmReset(false);
    setLiveMessage("수업 주제를 불러왔습니다.");
  }

  return (
    <main className="app-shell">
      <section className="app-hero" aria-labelledby="app-title">
        <p className="app-kicker">수학 · 창체 융합</p>
        <h1 id="app-title">우리 반 통계청</h1>
        <p>투표 결과를 막대그래프, 원그래프, 띠그래프로 바꾸어 비교합니다.</p>
      </section>

      <div className="classroom-grid">
        <PollBooth
          poll={poll}
          onVote={handleVote}
          onShowResults={() => setShowResults(true)}
          showResults={showResults}
        />

        <TeacherPanel
          poll={poll}
          presets={pollPresets}
          confirmReset={confirmReset}
          onQuestionChange={handleQuestionChange}
          onOptionLabelChange={handleOptionLabelChange}
          onApplyPreset={handleApplyPreset}
          onRequestReset={handleRequestReset}
        />
      </div>

      <div className="live-status sr-only" role="status" aria-live="polite" data-testid="live-status">
        {liveMessage}
      </div>

      {showResults ? <ResultDashboard poll={poll} /> : null}
    </main>
  );
}
