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
