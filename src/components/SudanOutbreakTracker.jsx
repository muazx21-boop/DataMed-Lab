import { useMemo, useState } from "react";
import { AlertTriangle } from "lucide-react";
import { useReveal } from "../hooks/useReveal";

/* ---- EDIT HERE: one object per report. Use null for a missing number.
   approx:true means the source said "more than". ---- */
const OUTBREAK_DATA = [
  { date: "2024-10-07", wave: "2024", disease: "Cholera", cases: 26529, deaths: 775, approx: false, scope: "Reported for 2024 up to 7 Oct", source: "TravelHealthPro (UK), citing WHO", url: "https://travelhealthpro.org.uk/updates.php?base=4250" },
  { date: "2025-01-14", wave: "2024", disease: "Cholera", cases: 51202, deaths: null, approx: false, scope: "11 states", source: "TravelHealthPro (UK), citing WHO", url: "https://travelhealthpro.org.uk/updates.php?base=4250" },
  { date: "2025-06-01", wave: "2024", disease: "Cholera", cases: 65285, deaths: 1712, approx: false, scope: "Cumulative since July 2024", source: "TravelHealthPro (UK), citing WHO", url: "https://travelhealthpro.org.uk/updates.php?base=4250" },
  { date: "2025-07-03", wave: "2024", disease: "Cholera", cases: 83010, deaths: 2121, approx: false, scope: "Cumulative since July 2024, 17 of 18 states", source: "TravelHealthPro (UK), citing WHO", url: "https://travelhealthpro.org.uk/updates.php?base=4250" },
  { date: "2025-08-14", wave: "2024", disease: "Cholera", cases: 99700, deaths: 2470, approx: false, scope: "Cumulative since July 2024", source: "TravelHealthPro (UK), citing WHO", url: "https://travelhealthpro.org.uk/updates.php?base=4829" },
  { date: "2025-10-16", wave: "2024", disease: "Cholera", cases: 120496, deaths: 3368, approx: false, scope: "Nationwide, reported that week by the Ministry of Health", source: "Africanews", url: "https://www.africanews.com/2025/10/16/un-warns-cholera-outbreak-in-sudan-worsening-as-fighting-continues/" },
  { date: "2026-03-31", wave: "2024", disease: "Cholera", cases: 124400, deaths: 3500, approx: true, scope: "Whole wave, July 2024 to March 2026 (end date approximate)", source: "Government figures via AFP", url: "https://www.vanguardngr.com/2026/07/120-dead-in-latest-sudan-cholera-outbreak-who/" },
  { date: "2026-07-01", disease: "Cholera", cases: 1102, deaths: 120, approx: false, scope: "Suspected cases since May, mainly Kordofan", source: "WHO (via AFP)", url: "https://www.bssnews.net/international/401672" },
  { date: "2026-07-10", disease: "Cholera", cases: 1330, deaths: 114, approx: true, scope: "Darfur and Kordofan", source: "WHO (via Anadolu)", url: "https://www.aa.com.tr/en/africa/sudan-reports-suspected-cholera-cases-in-4-states/4005339" },
  { date: "2026-07-15", disease: "Cholera", cases: 1547, deaths: null, approx: false, scope: "West Kordofan and Gharb Bara (North Kordofan) only", source: "Federal Ministry of Health (via Sudan Tribune)", url: "https://sudantribune.com/article/316274" },
  { date: "2026-07-27", disease: "Cholera", cases: 2000, deaths: 170, approx: true, scope: "Suspected cases since May, mainly Kordofan", source: "OCHA (via Anadolu)", url: "https://www.aa.com.tr/en/africa/cholera-outbreak-in-sudan-kills-170-since-may-un-says/4011178" },
  { date: "2026-08-31", disease: "Cholera", cases: 2730, deaths: 246, approx: false, scope: "Weeks 1–34 of 2026, 6 states", source: "WHO Sudan Health Spotlight, Aug 2026", url: "https://www.emro.who.int/images/stories/sudan/Sudan-Health-Spotlight-August-2026.pdf" },
  { date: "2026-08-28", disease: "Dengue", cases: 85782, deaths: 180, approx: false, scope: "Cumulative, week 31 of 2024 to week 34 of 2026", source: "WHO Sudan Health Spotlight, Aug 2026", url: "https://www.emro.who.int/images/stories/sudan/Sudan-Health-Spotlight-August-2026.pdf" }
];

const byDate = (a, b) => a.date.localeCompare(b.date);
const getWave = (d) => d.wave || "2026";
const fmtNum = (n) => (n == null ? "–" : n.toLocaleString("en"));
const safeExternalUrl = (url) => (/^https?:\/\/.+/i.test(String(url || "").trim()) ? url : "#outbreak-tracker");

function formatReportDate(dateStr, lang, options) {
  const locale = lang === "ar" ? "ar-SD" : "en-GB";
  return new Date(`${dateStr}T00:00:00Z`).toLocaleDateString(locale, {
    timeZone: "UTC",
    ...options
  });
}

export default function SudanOutbreakTracker({ lang, t }) {
  const headerReveal = useReveal();
  const contentReveal = useReveal();
  const ot = t.outbreak;

  const latestCholera = useMemo(
    () => OUTBREAK_DATA.filter((d) => d.disease === "Cholera").sort(byDate).pop(),
    []
  );
  const latestDengue = useMemo(
    () => OUTBREAK_DATA.filter((d) => d.disease === "Dengue").sort(byDate).pop(),
    []
  );

  const choleraCfr = useMemo(() => {
    if (!latestCholera || !latestCholera.cases || latestCholera.deaths == null) return "–";
    return `${((100 * latestCholera.deaths) / latestCholera.cases).toFixed(1)}%`;
  }, [latestCholera]);

  const sortedTableRows = useMemo(
    () => OUTBREAK_DATA.slice().sort(byDate).reverse(),
    []
  );

  const summaryStats = [
    {
      value: fmtNum(latestCholera?.cases),
      label: `${ot.stats.choleraCasesAsOf} ${latestCholera ? formatReportDate(latestCholera.date, lang, { day: "numeric", month: "short" }) : ""}`
    },
    {
      value: fmtNum(latestCholera?.deaths),
      label: ot.stats.choleraDeaths
    },
    {
      value: choleraCfr,
      label: ot.stats.choleraCfr
    },
    {
      value: fmtNum(latestDengue?.cases),
      label: ot.stats.dengueCases
    }
  ];

  return (
    <section id="outbreak-tracker" className="section-alt">
      <div className="container">
        <div
          ref={headerReveal.ref}
          className={`section-header reveal ${headerReveal.visible ? "visible" : ""}`}
        >
          <span className="section-kicker">{ot.kicker}</span>
          <h2 className="section-title">{ot.title}</h2>
          <p className="section-subtitle">{ot.subtitle}</p>
        </div>

        <div
          ref={contentReveal.ref}
          className={`outbreak-wrapper reveal ${contentReveal.visible ? "visible" : ""}`}
        >
          <div className="outbreak-note" role="note">
            <AlertTriangle size={18} className="outbreak-note-icon" aria-hidden="true" />
            <p>{ot.caution}</p>
          </div>

          <div className="outbreak-stats">
            {summaryStats.map((stat, idx) => (
              <div key={idx} className="outbreak-stat-card">
                <strong>{stat.value}</strong>
                <span>{stat.label}</span>
              </div>
            ))}
          </div>

          <div className="outbreak-section-head">
            <h3 className="subsection-title">{ot.chartsTitle}</h3>
            <p className="subsection-desc">{ot.chartsSubtitle}</p>
            <div className="outbreak-legend">
              <span className="outbreak-legend-item">
                <span className="outbreak-line-sample solid" aria-hidden="true" />
                <span>{ot.wave2024Label}</span>
              </span>
              <span className="outbreak-legend-item">
                <span className="outbreak-line-sample dashed" aria-hidden="true" />
                <span>{ot.wave2026Label}</span>
              </span>
            </div>
          </div>

          <div className="outbreak-charts-grid">
            <OutbreakSvgChart
              title={ot.casesChartTitle}
              metricKey="cases"
              strokeColor="#2A9D9F"
              lang={lang}
              ot={ot}
            />
            <OutbreakSvgChart
              title={ot.deathsChartTitle}
              metricKey="deaths"
              strokeColor="#B4233C"
              lang={lang}
              ot={ot}
            />
          </div>

          <div className="outbreak-section-head">
            <h3 className="subsection-title">{ot.tableTitle}</h3>
          </div>

          <div className="trends-card trends-table-wrap">
            <table className="trends-table outbreak-table">
              <thead>
                <tr>
                  <th>{ot.table.date}</th>
                  <th>{ot.table.disease}</th>
                  <th className="num-col">{ot.table.cases}</th>
                  <th className="num-col">{ot.table.deaths}</th>
                  <th>{ot.table.scope}</th>
                  <th>{ot.table.source}</th>
                </tr>
              </thead>
              <tbody>
                {sortedTableRows.map((row, idx) => (
                  <tr key={`${row.date}-${row.disease}-${idx}`}>
                    <td>{formatReportDate(row.date, lang, { day: "numeric", month: "short", year: "numeric" })}</td>
                    <td>{ot.diseases[row.disease] || row.disease}</td>
                    <td className="num-col">
                      {row.approx ? ">" : ""}
                      {fmtNum(row.cases)}
                    </td>
                    <td className="num-col">{fmtNum(row.deaths)}</td>
                    <td>{row.scope}</td>
                    <td>
                      <a
                        href={safeExternalUrl(row.url)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="project-link"
                      >
                        {row.source}
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <p className="trends-source-note">{ot.footerNote}</p>
        </div>
      </div>
    </section>
  );
}

function OutbreakSvgChart({ title, metricKey, strokeColor, lang, ot }) {
  const [activePoint, setActivePoint] = useState(null);

  const all = useMemo(
    () => OUTBREAK_DATA.filter((d) => d.disease === "Cholera" && d[metricKey] != null).sort(byDate),
    [metricKey]
  );

  if (all.length < 2) {
    return (
      <div className="trends-card">
        <h4 className="trends-chart-title">{title}</h4>
        <p className="card-text">{ot.minReportsMsg}</p>
      </div>
    );
  }

  const W = 640;
  const H = 240;
  const m = { l: 58, r: 18, t: 16, b: 30 };

  const y0 = Number(all[0].date.slice(0, 4));
  const y1 = Number(all[all.length - 1].date.slice(0, 4));
  const t0 = Date.UTC(y0, 0, 1);
  const t1 = Date.UTC(y1 + 1, 0, 1);

  const xPos = (dateStr) => m.l + ((+new Date(dateStr) - t0) / (t1 - t0)) * (W - m.l - m.r);
  const xYear = (yr) => m.l + ((Date.UTC(yr, 0, 1) - t0) / (t1 - t0)) * (W - m.l - m.r);

  const top = Math.max(...all.map((d) => d[metricKey]));
  const rough = top / 4 || 1;
  const mag = Math.pow(10, Math.floor(Math.log10(rough)));
  const step = [1, 2, 2.5, 5, 10].map((f) => f * mag).find((v) => v >= rough) || rough;
  const ymax = Math.ceil(top / step) * step;
  const yPos = (val) => H - m.b - (val / ymax) * (H - m.t - m.b);

  const yTicks = [];
  for (let v = 0; v <= ymax; v += step) {
    yTicks.push(v);
  }

  const yearBoundaries = [];
  for (let y = y0; y <= y1 + 1; y++) {
    yearBoundaries.push(y);
  }

  const yearLabels = [];
  for (let y = y0; y <= y1; y++) {
    yearLabels.push(y);
  }

  const waves = ["2024", "2026"];

  return (
    <article className="trends-card">
      <div className="trends-chart-header">
        <h4 className="trends-chart-title">{title}</h4>
        <div className="trends-tip" aria-live="polite">
          {activePoint
            ? `${formatReportDate(activePoint.date, lang, { day: "numeric", month: "short", year: "numeric" })}: ${activePoint.approx ? `${ot.moreThanPrefix} ` : ""}${fmtNum(activePoint[metricKey])} (${activePoint.source})`
            : ot.pointHoverHint}
        </div>
      </div>

      <div className="trends-svg-box" dir="ltr">
        <svg
          className="trends-svg"
          viewBox={`0 0 ${W} ${H}`}
          role="img"
          aria-label={title}
          onMouseLeave={() => setActivePoint(null)}
        >
          {yTicks.map((v) => (
            <g key={v}>
              <line
                x1={m.l}
                x2={W - m.r}
                y1={yPos(v)}
                y2={yPos(v)}
                stroke="var(--border-color)"
              />
              <text
                x={m.l - 8}
                y={yPos(v) + 4}
                textAnchor="end"
                fontSize="11"
                fill="var(--text-muted)"
              >
                {fmtNum(v)}
              </text>
            </g>
          ))}

          {yearBoundaries.map((y) => (
            <line
              key={y}
              x1={xYear(y)}
              x2={xYear(y)}
              y1={m.t}
              y2={H - m.b}
              stroke="var(--border-color)"
            />
          ))}

          {yearLabels.map((y) => (
            <text
              key={y}
              x={(xYear(y) + xYear(y + 1)) / 2}
              y={H - 10}
              textAnchor="middle"
              fontSize="12"
              fill="var(--text-muted)"
            >
              {y}
            </text>
          ))}

          {waves.map((w, waveIdx) => {
            const pts = all.filter((d) => getWave(d) === w);
            if (!pts.length) return null;
            return (
              <g key={w}>
                <polyline
                  fill="none"
                  stroke={strokeColor}
                  strokeWidth="2.5"
                  strokeDasharray={waveIdx ? "6 4" : undefined}
                  points={pts.map((d) => `${xPos(d.date)},${yPos(d[metricKey])}`).join(" ")}
                />
                {pts.map((d, idx) => {
                  const isActive =
                    activePoint &&
                    activePoint.date === d.date &&
                    activePoint[metricKey] === d[metricKey];
                  return (
                    <circle
                      key={`${d.date}-${idx}`}
                      cx={xPos(d.date)}
                      cy={yPos(d[metricKey])}
                      r={isActive ? 6 : 4.5}
                      fill={strokeColor}
                      stroke="#FFFFFF"
                      strokeWidth={isActive ? 1.5 : 0}
                      style={{ cursor: "pointer" }}
                      onMouseEnter={() => setActivePoint(d)}
                      onClick={() => setActivePoint(d)}
                    >
                      <title>
                        {`${formatReportDate(d.date, lang, { day: "numeric", month: "short", year: "numeric" })}: ${d.approx ? "more than " : ""}${fmtNum(d[metricKey])} (${d.source})`}
                      </title>
                    </circle>
                  );
                })}
              </g>
            );
          })}
        </svg>
      </div>
    </article>
  );
}
