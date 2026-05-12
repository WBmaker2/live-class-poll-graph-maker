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

      <section className="result-summary" aria-label="결과 요약">
        <h3>결과 요약</h3>
        <table className="result-table">
          <caption className="sr-only">결과 요약</caption>
          <thead>
            <tr>
              <th scope="col">선택지</th>
              <th scope="col">득표</th>
              <th scope="col">비율</th>
            </tr>
          </thead>
          <tbody>
            {stripSegments.map((segment) => (
              <tr key={segment.id}>
                <th scope="row">{segment.label}</th>
                <td>{segment.votes}표</td>
                <td>{segment.displayPercent}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <div className="graph-grid">
        <article className="graph-panel" aria-label="막대그래프 결과">
          <h3>막대그래프</h3>
          <div className="chart-box bar-chart-wrap">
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
          </div>
        </article>

        <article className="graph-panel" aria-label="원그래프 결과">
          <h3>원그래프</h3>
          <div className="chart-box pie-chart-wrap">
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
          </div>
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
                title={`${segment.label} ${segment.displayPercent}%`}
              >
                {segment.percent >= 12 ? `${segment.label} ${segment.displayPercent}%` : ""}
              </div>
            ))}
          </div>
          <ul className="strip-legend" aria-label="띠그래프 범례">
            {stripSegments.map((segment) => (
              <li key={segment.id}>
                <span style={{ backgroundColor: segment.color }} />
                {segment.label}: {segment.votes}표, {segment.displayPercent}%
              </li>
            ))}
          </ul>
        </article>
      </div>

      <section className="discussion-prompts" aria-label="그래프 해석 질문">
        <p>현재 1등: {leaderText}</p>
        <p>어떤 그래프에서 1등을 가장 빨리 찾을 수 있나요?</p>
        <p>전체에서 차지하는 비율을 말할 때는 어떤 그래프가 더 편한가요?</p>
        <div className="discussion-order">
          <h4>수업 토론 순서</h4>
          <ol>
            <li>막대그래프에서 가장 많은 선택지를 찾기</li>
            <li>원그래프에서 전체 중 차지하는 비율 말하기</li>
            <li>띠그래프에서 비슷한 비율끼리 비교하기</li>
          </ol>
        </div>
      </section>
    </section>
  );
}
