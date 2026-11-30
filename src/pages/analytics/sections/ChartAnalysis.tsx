import { useEffect, useRef } from "react";
import Chart from "chart.js/auto";
import type { ChartPlan, Insight } from "../../../lib/insights";

export type ChartTab = "distribution" | "extensions" | "predictor";

interface ChartAnalysisProps {
  readonly isTasks: boolean;
  readonly chartTab: ChartTab;
  readonly setChartTab: (tab: ChartTab) => void;
  readonly groupBy: string;
  readonly setGroupBy: (groupBy: string) => void;
  readonly plan: ChartPlan | null;
  readonly onRefresh: () => void;
}

const tabClass = (active: boolean) =>
  `cursor-pointer rounded-lg border px-3.5 py-2 text-[0.85rem] font-semibold transition-colors ${
    active
      ? "border-(--miku-primary) bg-[rgba(148,226,213,0.15)] text-(--miku-primary)"
      : "border-(--ctp-surface2) bg-(--ctp-mantle) text-(--ctp-subtext0) hover:bg-(--ctp-surface1) hover:text-(--ctp-text)"
  }`;

const InsightText = ({ insight }: { readonly insight: Insight }) => (
  <p className="mb-2 text-[0.9rem] leading-relaxed text-(--ctp-subtext0)">
    {insight.parts.map((part, index) =>
      typeof part === "string" ? (
        <span key={index}>{part}</span>
      ) : (
        <b key={index} className="text-(--ctp-text)">
          {part.strong}
        </b>
      ),
    )}
  </p>
);

const RISK_BORDERS = ["border-(--ctp-red)", "border-(--ctp-yellow)", "border-(--ctp-green)"] as const;

const RiskList = ({ insight }: { readonly insight: Insight }) => {
  if (!insight.risk) return null;
  const { labels, high, med, low } = insight.risk;
  const values = [high, med, low];
  return (
    <ul className="mt-2 flex list-none flex-col gap-2 p-0">
      {labels.map((label, index) => (
        <li
          key={label}
          className={`flex justify-between rounded-md border-l-4 bg-(--ctp-surface0) p-1.5 text-[0.85rem] ${RISK_BORDERS[index]}`}
        >
          <span>{label}</span>
          <b className="text-(--ctp-text)">{values[index]}</b>
        </li>
      ))}
    </ul>
  );
};

const useChart = (plan: ChartPlan | null) => {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (!canvas.current || !plan || plan.rows.length === 0) return undefined;
    const bar = plan.type === "bar";
    const chart = new Chart(canvas.current, {
      type: plan.type,
      data: {
        labels: plan.rows.map((row) => row.label),
        datasets: [
          {
            data: plan.rows.map((row) => row.value),
            backgroundColor: [...plan.colors],
            borderWidth: 0,
            borderRadius: bar ? 6 : 0,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: !bar, position: "bottom", labels: { color: "#cdd6f4" } } },
        scales: bar
          ? {
              y: { beginAtZero: true, grid: { color: "#313244" }, ticks: { color: "#a6adc8", stepSize: 1 } },
              x: { grid: { display: false }, ticks: { color: "#a6adc8" } },
            }
          : {},
      },
    });
    return () => chart.destroy();
  }, [plan]);
  return canvas;
};

export const ChartAnalysis = ({ isTasks, chartTab, setChartTab, groupBy, setGroupBy, plan, onRefresh }: ChartAnalysisProps) => {
  const canvas = useChart(plan);
  const tabs: readonly { readonly value: ChartTab; readonly label: string }[] = [
    { value: "distribution", label: "Distribution" },
    { value: "extensions", label: isTasks ? "Extension Trends" : "Strike Distribution" },
    { value: "predictor", label: isTasks ? "Risk Predictor" : "Ban Risk Radar" },
  ];

  return (
    <section className="rounded-2xl border border-(--ctp-surface1) bg-(--ctp-surface0) p-4 sm:p-6">
      <div className="mb-5 flex flex-col justify-between gap-4 xl:flex-row xl:items-center">
        <h3 className="m-0 text-[1.15rem] font-bold text-(--miku-primary) sm:text-[1.3rem]">
          <i className="fa-solid fa-chart-pie mr-2" aria-hidden="true"></i> Miku's Analysis Engine
        </h3>
        <div className="flex flex-wrap gap-2">
          {tabs.map((tab) => (
            <button key={tab.value} type="button" aria-pressed={chartTab === tab.value} onClick={() => setChartTab(tab.value)} className={tabClass(chartTab === tab.value)}>
              {tab.label}
            </button>
          ))}
          <button type="button" onClick={onRefresh} aria-label="Refresh chart" className={tabClass(false)}>
            <i className="fa-solid fa-rotate" aria-hidden="true"></i>
          </button>
        </div>
      </div>

      {chartTab !== "predictor" && (
        <select
          aria-label="Group by"
          value={groupBy}
          onChange={(event) => setGroupBy(event.target.value)}
          className="mb-5 w-full rounded-md border border-(--ctp-surface2) bg-(--ctp-mantle) p-2 text-(--ctp-text) outline-none focus:border-(--miku-primary) sm:w-62.5"
        >
          {isTasks ? (
            <>
              <option value="status">Group by Status</option>
              <option value="roleName">Group by Role</option>
              <option value="taskType">Group by Task Type</option>
            </>
          ) : (
            <>
              <option value="hiatus">Group by Hiatus Status</option>
              <option value="strikes">Group by Strike Count</option>
            </>
          )}
        </select>
      )}

      <div className="grid grid-cols-1 items-stretch gap-6 xl:grid-cols-[minmax(0,1fr)_260px]">
        <div className="relative h-72 w-full sm:h-80">
          {plan && plan.rows.length > 0 ? (
            <canvas ref={canvas} aria-label="Chart" role="img"></canvas>
          ) : (
            <div className="flex h-full items-center justify-center text-(--ctp-subtext0)">
              {plan ? "No data to chart yet." : <i className="fa-solid fa-spinner fa-spin text-2xl text-(--miku-primary)"></i>}
            </div>
          )}
        </div>

        <div className="flex flex-col justify-center rounded-xl border border-dashed border-(--miku-secondary) bg-(--ctp-mantle) p-5">
          <h4 className="mb-3 font-bold text-(--miku-secondary)">
            <i className="fa-solid fa-wand-magic-sparkles" aria-hidden="true"></i> Miku's Insight
          </h4>
          {plan ? (
            <>
              <InsightText insight={plan.insight} />
              <RiskList insight={plan.insight} />
            </>
          ) : (
            <p className="text-[0.9rem] text-(--ctp-subtext0)">Loading insights...</p>
          )}
        </div>
      </div>
    </section>
  );
};
