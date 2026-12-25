import { createDefaultPoll } from "./data/presetPoll";
import { pollPresets } from "./data/pollPresets";
import { PollBooth } from "./components/PollBooth";
import { RoomPanel } from "./components/RoomPanel";
import { ResultDashboard } from "./components/ResultDashboard";
import { TeacherPanel } from "./components/TeacherPanel";
import { useClassroomPoll } from "./hooks/useClassroomPoll";

const initialPoll = createDefaultPoll();

export default function App() {
  const {
    poll,
    showResults,
    roomId,
    roomUrl,
    mode,
    loginAvailable,
    teacher,
    canManage,
    canVote,
    isCreatingRoom,
    signIn,
    signOut,
    createRoom,
    statusMessage,
    liveMessage,
    confirmReset,
    vote,
    updateQuestion,
    updateOptionLabel,
    applyPreset,
    resetVotes,
    setResultsVisible,
    changeRoom,
    errorMessage,
  } = useClassroomPoll(initialPoll);

  return (
    <main className="app-shell">
      <section className="app-hero" aria-labelledby="app-title">
        <p className="app-kicker">수학 · 창체 융합</p>
        <h1 id="app-title">우리 반 통계청</h1>
        <p>투표 결과를 막대그래프, 원그래프, 띠그래프로 바꾸어 비교합니다.</p>
      </section>

      <RoomPanel
        roomId={roomId}
        roomUrl={roomUrl}
        mode={mode}
        loginAvailable={loginAvailable}
        teacher={teacher}
        isCreatingRoom={isCreatingRoom}
        onRoomChange={changeRoom}
        onSignIn={signIn}
        onSignOut={signOut}
        onCreateRoom={createRoom}
      />

      <div className="classroom-grid">
        <PollBooth poll={poll} onVote={vote} onShowResults={() => setResultsVisible(true)} showResults={showResults} canManage={canManage} isBusy={!canVote} />

        {canManage ? (
          <TeacherPanel
            poll={poll}
            presets={pollPresets}
            confirmReset={confirmReset}
            onQuestionChange={updateQuestion}
            onOptionLabelChange={updateOptionLabel}
            onApplyPreset={applyPreset}
            onRequestReset={resetVotes}
          />
        ) : null}
      </div>

      <p className="mode-banner" role="status" aria-live="polite">
        {statusMessage}
      </p>

      {errorMessage ? (
        <p className="field-warning mode-error" role="status" aria-live="polite">
          {errorMessage}
        </p>
      ) : null}

      <div className="live-status sr-only" role="status" aria-live="polite" data-testid="live-status">
        {liveMessage}
      </div>

      {showResults ? <ResultDashboard poll={poll} /> : null}
    </main>
  );
}
