import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import App from "./App";

describe("App scaffold", () => {
  it("renders the classroom statistics title", () => {
    render(<App />);

    expect(screen.getByRole("heading", { name: "우리 반 통계청" })).toBeInTheDocument();
  });
});
