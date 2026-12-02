import Link from "next/link";
import { notFound } from "next/navigation";
import { FiAlertTriangle } from "react-icons/fi";
import {
  LEVEL_LABEL,
  formatMonth,
  formatPercent,
  formatXAF,
  getDashboard,
} from "@/lib/dashboard";

const TYPE_COLOR: Record<string, string> = {
  acquisition: "#2a628f",
  workmanship: "#3e92cc",
  untyped: "#b9c7d3",
};

export default async function OverviewPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const d = await getDashboard(Number(id));
  if (!d) notFound();

  // bar chart scale: the largest value among budgets and spending
  const maxBar = Math.max(1, ...d.phases.flatMap((p) => [p.budget, p.spent]));

  // donut: conic-gradient stops from the spending split
  const typeTotal = d.byType.reduce((s, t) => s + t.amount, 0);
  let acc = 0;
  const stops = d.byType.map((t) => {
    const from = (acc / typeTotal) * 100;
    acc += t.amount;
    return `${TYPE_COLOR[t.key] ?? "#b9c7d3"} ${from}% ${(acc / typeTotal) * 100}%`;
  });

  // line chart geometry
  const W = 300, H = 120, PX = 12, PY = 10;
  const maxTotal = Math.max(1, ...d.timeline.map((t) => t.total));
  const pts = d.timeline.map((t, i) => {
    const x = d.timeline.length === 1 ? W / 2 : PX + (i / (d.timeline.length - 1)) * (W - PX * 2);
    const y = H - PY - (t.total / maxTotal) * (H - PY * 2);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });

  const overBudget = d.percent > 100;

  return (
    <>
      <nav className="crumb">
        <Link href="/">Projects</Link> › {d.project.name} › Overview
      </nav>
      <h1>Overview</h1>
      {d.project.description && <p className="muted lead">{d.project.description}</p>}

      <section className="kpis" aria-label="Key figures">
        <div className="card kpi">
          <div className="kpi-label">Total budget</div>
          <div className="kpi-value">{formatXAF(d.budget)}</div>
          <div className="kpi-sub">XAF</div>
        </div>
        <div className="card kpi">
          <div className="kpi-label">Total spent</div>
          <div className="kpi-value">{formatXAF(d.spent)}</div>
          <div className="kpi-sub">XAF</div>
        </div>
        <div className="card kpi">
          <div className="kpi-label">% consumed</div>
          <div className={`kpi-value ${overBudget ? "bad-text" : ""}`}>{formatPercent(d.percent, 1)}</div>
          <div className="bar" role="img" aria-label={`${formatPercent(d.percent)} consumed`}>
            <i className={overBudget ? "bad" : ""} style={{ width: `${Math.min(d.percent, 100)}%` }} />
          </div>
        </div>
        <div className="card kpi">
          <div className="kpi-label">Unallocated</div>
          <div className={`kpi-value ${d.unallocated < 0 ? "bad-text" : ""}`}>{formatXAF(d.unallocated)}</div>
          <div className="kpi-sub">
            {d.unallocated < 0 ? "XAF — phases exceed the project budget" : "XAF not yet assigned to a phase"}
          </div>
        </div>
      </section>

      <div className="grid2">
        <section className="card">
          <h3>Budget vs. actual per phase</h3>
          {d.phases.length === 0 ? (
            <p className="empty">No phases yet. Add phases in the work breakdown.</p>
          ) : (
            <div className="chart">
              {d.phases.map((p, i) => (
                <div className="chart-row" key={p.id}>
                  <span>{i + 1} {p.name}</span>
                  <div>
                    <div className="bar thick" role="img" aria-label={`Budget ${formatXAF(p.budget)} XAF`}>
                      <i className="budget" style={{ width: `${(p.budget / maxBar) * 100}%` }} />
                    </div>
                    <div className="bar thick" role="img" aria-label={`Spent ${formatXAF(p.spent)} XAF`}>
                      <i className={p.percent > 100 ? "bad" : ""} style={{ width: `${(p.spent / maxBar) * 100}%` }} />
                    </div>
                  </div>
                  <span className={`num ${p.percent > 100 ? "bad-text" : ""}`}>{formatPercent(p.percent)}</span>
                </div>
              ))}
              <div className="legend">
                <span><b className="sw budget" /> Budget estimate</span>
                <span><b className="sw actual" /> Actual spent</span>
              </div>
            </div>
          )}
        </section>

        <section className="card">
          <h3>Spending by Action type</h3>
          {typeTotal === 0 ? (
            <p className="empty">No expenses recorded yet.</p>
          ) : (
            <div className="donut-wrap">
              <div className="donut" style={{ background: `conic-gradient(${stops.join(",")})` }} role="img"
                aria-label={d.byType.map((t) => `${t.label} ${formatXAF(t.amount)} XAF`).join(", ")}>
                <div className="donut-hole">{formatXAF(typeTotal)}<small>XAF</small></div>
              </div>
              <ul className="legend-list">
                {d.byType.map((t) => (
                  <li key={t.key}>
                    <b className="sw" style={{ background: TYPE_COLOR[t.key] ?? "#b9c7d3" }} /> {t.label}
                    <div className="sub">
                      {formatXAF(t.amount)} XAF ({formatPercent((t.amount / typeTotal) * 100)})
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      </div>

      <div className="grid2">
        <section className="card">
          <h3><FiAlertTriangle /> Watch list</h3>
          {d.watch.length === 0 ? (
            <p className="empty">Nothing is at 80 % of its budget or above.</p>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Item</th><th>Level</th><th className="num">Budget</th><th className="num">Spent</th><th className="num">%</th>
                </tr>
              </thead>
              <tbody>
                {d.watch.map((n) => (
                  <tr key={n.id}>
                    <td>{n.name}</td>
                    <td>{LEVEL_LABEL[n.level]}</td>
                    <td className="num">{formatXAF(n.budget)}</td>
                    <td className="num">{formatXAF(n.spent)}</td>
                    <td className={`num ${n.percent > 100 ? "bad-text" : ""}`}>{formatPercent(n.percent)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>

        <section className="card">
          <h3>Spending over time (cumulative)</h3>
          {d.timeline.length === 0 ? (
            <p className="empty">No expenses recorded yet.</p>
          ) : (
            <div className="timeline">
              <svg viewBox={`0 0 ${W} ${H + 14}`} role="img"
                aria-label={`Cumulative spending reaching ${formatXAF(maxTotal)} XAF`}>
                <path d={`M${PX} ${PY}V${H - PY}H${W - PX}`} fill="none" stroke="#b9c7d3" />
                <polyline points={pts.join(" ")} fill="none" stroke="#2a628f" strokeWidth="2.5" />
                {pts.map((p, i) => <circle key={i} cx={p.split(",")[0]} cy={p.split(",")[1]} r="3" fill="#2a628f" />)}
                <text x={PX} y={H + 8} fontSize="9" fill="#13293d">{formatMonth(d.timeline[0].month)}</text>
                {d.timeline.length > 1 && (
                  <text x={W - PX} y={H + 8} fontSize="9" fill="#13293d" textAnchor="end">
                    {formatMonth(d.timeline[d.timeline.length - 1].month)}
                  </text>
                )}
              </svg>
              <div className="sub">Total to date: {formatXAF(maxTotal)} XAF, from expense dates.</div>
            </div>
          )}
        </section>
      </div>
    </>
  );
}
