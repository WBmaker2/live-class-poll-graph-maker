import type { CSSProperties } from "react";
import type { PollState } from "../domain/poll";
import { totalVotes } from "../domain/poll";

type PollBoothProps = {
  poll: PollState;
  onVote: (optionId: string) => void;
  onShowResults: () => void;
  showResults: boolean;
  canManage: boolean;
  isBusy?: boolean;
};

export function PollBooth({ poll, onVote, onShowResults, showResults, canManage, isBusy = false }: PollBoothProps) {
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
            aria-describedby={showResults ? `${option.id}-count` : undefined}
            disabled={isBusy}
          >
            <span>{option.label}</span>
            {showResults ? <strong id={`${option.id}-count`}>{option.votes}표</strong> : null}
          </button>
        ))}
      </div>

      {canManage ? (
        <button className="primary-button" type="button" onClick={onShowResults} disabled={isBusy}>
          {showResults ? "결과 업데이트" : "결과 보기"}
        </button>
      ) : null}
    </section>
  );
}
