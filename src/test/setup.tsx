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
