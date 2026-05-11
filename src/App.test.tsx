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
    expect(screen.queryByText("피자 2표")).not.toBeInTheDocument();
    expect(screen.getByTestId("live-status")).toHaveTextContent("치킨 1표, 전체 3표");
  });

  it("keeps results hidden until the teacher asks to see them", async () => {
    const user = userEvent.setup();
    render(<App />);

    expect(screen.queryByRole("heading", { name: "결과 그래프" })).not.toBeInTheDocument();
    expect(screen.queryByText("피자 2표")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "결과 보기" }));

    expect(screen.getByRole("heading", { name: "결과 그래프" })).toBeInTheDocument();
    expect(screen.getByTestId("bar-chart")).toBeInTheDocument();
    expect(screen.getByTestId("pie-chart")).toBeInTheDocument();
    expect(screen.getByTestId("strip-graph")).toBeInTheDocument();
    expect(screen.getByText("피자: 0표, 0%")).toBeInTheDocument();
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

  it("keeps question in sync when a blank question is entered", async () => {
    const user = userEvent.setup();
    render(<App />);

    const questionInput = screen.getByLabelText("투표 질문");
    await user.clear(questionInput);
    await user.tab();

    expect(screen.getByText("질문은 공백일 수 없습니다.")).toBeInTheDocument();
    expect(questionInput).toHaveValue("다음 주 체육 시간에 하고 싶은 활동은?");
  });

  it("keeps option label in sync when a blank label is entered", async () => {
    const user = userEvent.setup();
    render(<App />);

    const optionInput = screen.getByLabelText("선택지 1");
    await user.clear(optionInput);
    await user.tab();

    expect(screen.getByText("선택지는 공백일 수 없습니다.")).toBeInTheDocument();
    expect(optionInput).toHaveValue("피자");
    expect(screen.getByRole("button", { name: /피자에 투표/ })).toBeInTheDocument();
  });

  it("renders an accessible text summary of poll results", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole("button", { name: /피자에 투표/ }));
    await user.click(screen.getByRole("button", { name: /피자에 투표/ }));
    await user.click(screen.getByRole("button", { name: /치킨에 투표/ }));
    await user.click(screen.getByRole("button", { name: "결과 보기" }));

    const resultSummary = screen.getByRole("table", { name: "결과 요약" });
    const pizzaRow = within(resultSummary).getByRole("row", { name: /피자/ });

    expect(resultSummary).toBeInTheDocument();
    expect(pizzaRow).toHaveTextContent("피자");
    expect(pizzaRow).toHaveTextContent("2표");
    expect(pizzaRow).toHaveTextContent("66.7%");
  });
});
