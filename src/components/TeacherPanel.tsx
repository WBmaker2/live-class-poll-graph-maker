import { useEffect, useState } from "react";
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
  const [questionError, setQuestionError] = useState("");
  const [labelErrors, setLabelErrors] = useState<Record<string, string>>({});
  const optionLabelSignature = poll.options.map((option) => `${option.id}:${option.label}`).join("|");

  useEffect(() => {
    setDraftQuestion(poll.question);
    setQuestionError("");
  }, [poll.question]);

  useEffect(() => {
    setDraftLabels(Object.fromEntries(poll.options.map((option) => [option.id, option.label])));
    setLabelErrors({});
  }, [optionLabelSignature]);

  function handleQuestionChange(value: string) {
    setDraftQuestion(value);
    if (value.trim().length > 0) {
      onQuestionChange(value);
      setQuestionError("");
    }
  }

  function handleQuestionBlur() {
    const normalized = draftQuestion.trim();
    if (normalized.length === 0) {
      setDraftQuestion(poll.question);
      setQuestionError("질문은 공백일 수 없습니다.");
      return;
    }

    if (normalized !== draftQuestion) {
      setDraftQuestion(normalized);
      onQuestionChange(normalized);
    }
    setQuestionError("");
  }

  function handleOptionLabelChange(optionId: string, value: string) {
    setDraftLabels((current) => ({ ...current, [optionId]: value }));
    if (value.trim().length > 0) {
      onOptionLabelChange(optionId, value);
      setLabelErrors((current) => ({ ...current, [optionId]: "" }));
    }
  }

  function handleOptionLabelBlur(optionId: string, previousLabel: string) {
    const current = draftLabels[optionId] ?? "";
    const normalized = current.trim();

    if (normalized.length === 0) {
      setDraftLabels((currentLabels) => ({ ...currentLabels, [optionId]: previousLabel }));
      setLabelErrors((currentState) => ({
        ...currentState,
        [optionId]: "선택지는 공백일 수 없습니다.",
      }));
      return;
    }

    setDraftLabels((currentLabels) => ({ ...currentLabels, [optionId]: normalized }));
    if (normalized !== (draftLabels[optionId] ?? "")) {
      onOptionLabelChange(optionId, normalized);
    }
    setLabelErrors((currentState) => ({ ...currentState, [optionId]: "" }));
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
          onBlur={handleQuestionBlur}
          maxLength={48}
          aria-label="투표 질문"
        />
      </label>
      {questionError ? (
        <p className="field-warning" role="status">
          {questionError}
        </p>
      ) : null}

      <div className="option-editor-grid" aria-label="선택지 편집">
        {poll.options.map((option, index) => (
          <div className="field compact field-with-help" key={option.id}>
            <label>
              <span>선택지 {index + 1}</span>
              <input
                value={draftLabels[option.id] ?? option.label}
                onChange={(event) => handleOptionLabelChange(option.id, event.target.value)}
                onBlur={() => handleOptionLabelBlur(option.id, option.label)}
                maxLength={16}
                aria-label={`선택지 ${index + 1}`}
              />
            </label>
            {labelErrors[option.id] ? (
              <p className="field-warning" role="status">
                {labelErrors[option.id]}
              </p>
            ) : null}
          </div>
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
