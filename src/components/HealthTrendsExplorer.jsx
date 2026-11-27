import { useMemo, useRef, useState } from "react";
import { RotateCcw, Upload } from "lucide-react";
import { useReveal } from "../hooks/useReveal";

const SERIES_COLORS = ["#2A9D9F", "#1B3358", "#E0662B", "#6D28D9", "#C4A000", "#D0457A"];
const MAX_CSV_BYTES = 2 * 1024 * 1024;
const MAX_CSV_ROWS = 10000;
const MAX_ENTITIES = 20;

const SAMPLE_YEARS = [1990, 1995, 2000, 2005, 2010, 2015, 2020];
const SAMPLE_DATA = {
  "Under-5 mortality (deaths per 1,000 live births)": {
    World: [93, 84, 76, 63, 49, 43, 38],
    "Sub-Saharan Africa": [181, 166, 150, 125, 100, 84, 73],
    Sudan: [124, 114, 102, 90, 78, 66, 58],
    Egypt: [86, 60, 40, 31, 26, 23, 20]
  },
  "Life expectancy at birth (years)": {
    World: [65.4, 66.1, 67.7, 69.2, 70.9, 72.4, 72],
    "Sub-Saharan Africa": [50.5, 49.8, 50.3, 53.5, 57.5, 60.5, 62],
    Sudan: [59, 60.5, 62, 63.5, 65, 66.3, 65.8],
    Egypt: [66.5, 68, 69.5, 70.5, 71, 71.5, 70]
  }
};

function parseCsvLine(line) {
  const cells = [];
  let current = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === "," && !inQuotes) {
      cells.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  cells.push(current.trim());
  return cells;
}

export default function HealthTrendsExplorer({ t }) {
  const headerReveal = useReveal();
  const cardReveal = useReveal();
  const fileInputRef = useRef(null);

  const [dataset, setDataset] = useState(SAMPLE_DATA);
  const [years, setYears] = useState(SAMPLE_YEARS);
  const [isCustomCsv, setIsCustomCsv] = useState(false);
  const [csvFileName, setCsvFileName] = useState("");
  const [csvError, setCsvError] = useState("");
  const [selectedIndicator, setSelectedIndicator] = useState(Object.keys(SAMPLE_DATA)[0]);
  const [enabledRegions, setEnabledRegions] = useState(() => {
    const init = {};
    Object.keys(SAMPLE_DATA[Object.keys(SAMPLE_DATA)[0]]).forEach((k) => {
      init[k] = true;
    });
    return init;
  });
  const [hoverIdx, setHoverIdx] = useState(null);

  const tt = t.trends;
  const indicators = useMemo(() => Object.keys(dataset), [dataset]);
  const activeIndicator = dataset[selectedIndicator] ? selectedIndicator : indicators[0];
  const indicatorSeries = dataset[activeIndicator] || {};
  const regions = useMemo(() => Object.keys(indicatorSeries), [indicatorSeries]);

  const translateIndicator = (key) => (!isCustomCsv && tt.sampleIndicators[key]) || key;
  const translateRegion = (key) => (!isCustomCsv && tt.sampleRegions[key]) || key;

  const activeRegions = useMemo(
    () => regions.filter((r) => enabledRegions[r] !== false),
    [regions, enabledRegions]
  );

  const handleIndicatorChange = (nextInd) => {
    setSelectedIndicator(nextInd);
    const nextMap = {};
    Object.keys(dataset[nextInd] || {}).forEach((r) => {
      nextMap[r] = true;
    });
    setEnabledRegions(nextMap);
    setHoverIdx(null);
  };

  const toggleRegion = (region) => {
    setEnabledRegions((prev) => ({
      ...prev,
      [region]: prev[region] === false
    }));
  };

  const handleResetSample = () => {
    const firstKey = Object.keys(SAMPLE_DATA)[0];
    const nextMap = {};
    Object.keys(SAMPLE_DATA[firstKey]).forEach((r) => {
      nextMap[r] = true;
    });
    setDataset(SAMPLE_DATA);
    setYears(SAMPLE_YEARS);
    setSelectedIndicator(firstKey);
    setEnabledRegions(nextMap);
    setIsCustomCsv(false);
    setCsvFileName("");
    setCsvError("");
    setHoverIdx(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleCsvUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setCsvError("");
    if (file.size > MAX_CSV_BYTES) {
      setCsvError(tt.csvTooLarge);
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const text = String(reader.result || "").trim();
        const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
        if (lines.length < 2 || lines.length > MAX_CSV_ROWS + 1) {
          throw new Error("Invalid row count");
        }

        const header = parseCsvLine(lines[0]).map((h) => h.toLowerCase());
        const ci = header.indexOf("indicator");
        const ce = header.indexOf("entity");
        const cy = header.indexOf("year");
        const cv = header.indexOf("value");
        if ([ci, ce, cy, cv].includes(-1)) {
          throw new Error("Missing required columns");
        }

        const parsedRows = [];
        const yearSet = new Set();
        for (let i = 1; i < lines.length; i++) {
          const cols = parseCsvLine(lines[i]);
          const indName = (cols[ci] || "").slice(0, 140);
          const entName = (cols[ce] || "").slice(0, 80);
          const yr = Number(cols[cy]);
          const val = Number(cols[cv]);
          if (!indName || !entName || !Number.isFinite(yr) || !Number.isFinite(val)) continue;
          yearSet.add(yr);
          parsedRows.push({ indName, entName, yr, val });
        }

        if (!parsedRows.length) throw new Error("No valid rows");
        const sortedYears = Array.from(yearSet).sort((a, b) => a - b);
        const nextData = {};

        parsedRows.forEach(({ indName, entName, yr, val }) => {
          if (!nextData[indName]) nextData[indName] = {};
          const entityCount = Object.keys(nextData[indName]).length;
          if (!nextData[indName][entName]) {
            if (entityCount >= MAX_ENTITIES) return;
            nextData[indName][entName] = Array(sortedYears.length).fill(null);
          }
          nextData[indName][entName][sortedYears.indexOf(yr)] = val;
        });

        const firstInd = Object.keys(nextData)[0];
        const nextEnabled = {};
        Object.keys(nextData[firstInd]).forEach((r) => {
          nextEnabled[r] = true;
        });

        setDataset(nextData);
        setYears(sortedYears);
        setSelectedIndicator(firstInd);
        setEnabledRegions(nextEnabled);
        setIsCustomCsv(true);
        setCsvFileName(file.name.slice(0, 80));
        setHoverIdx(null);
      } catch {
        setCsvError(tt.csvInvalid);
      }
    };
    reader.readAsText(file);
  };

  // SVG Chart Geometry
  const W = 700;
  const H = 340;
  const L = 52;
  const R = 18;
  const T = 16;
  const B = 32;

  const allValues = useMemo(
    () => activeRegions.flatMap((r) => (indicatorSeries[r] || []).filter((v) => v != null)),
    [activeRegions, indicatorSeries]
  );

  const bounds = useMemo(() => {
    if (!allValues.length) return { lo: 0, hi: 100 };
    const mn = Math.min(...allValues);
    const mx = Math.max(...allValues);
    let lo = Math.floor(mn * 0.9);
    let hi = Math.ceil(mx * 1.05);
    if (lo === hi) {
      lo = lo - 1;
      hi = hi + 1;
    }
    return { lo, hi };
  }, [allValues]);

  const xPos = (idx) => {
    if (years.length <= 1) return (L + (W - R)) / 2;
    return L + (idx * (W - L - R)) / (years.length - 1);
  };

  const yPos = (val) => H - B - ((val - bounds.lo) / (bounds.hi - bounds.lo)) * (H - B - T);

  const handlePointer = (ev) => {
    if (!years.length) return;
    const svg = ev.currentTarget.ownerSVGElement;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const px = ((ev.clientX - rect.left) / rect.width) * W;
    let idx =
      years.length <= 1
        ? 0
        : Math.round(((px - L) / (W - L - R)) * (years.length - 1));
    idx = Math.max(0, Math.min(years.length - 1, idx));
    setHoverIdx(idx);
  };

  const hoverSummary = useMemo(() => {
    if (hoverIdx == null || !activeRegions.length || years[hoverIdx] == null) {
      return tt.hoverHint;
    }
    const parts = activeRegions.map((r) => {
      const val = indicatorSeries[r]?.[hoverIdx];
      return `${translateRegion(r)}: ${val != null ? val : "—"}`;
    });
    return `${years[hoverIdx]} — ${parts.join("  |  ")}`;
  }, [hoverIdx, activeRegions, indicatorSeries, years, tt.hoverHint, isCustomCsv]);

  const tableRows = useMemo(() => {
    return activeRegions.map((r) => {
      const idx = regions.indexOf(r);
      const color = SERIES_COLORS[idx % SERIES_COLORS.length];
      const arr = (indicatorSeries[r] || []).filter((v) => v != null);
      if (!arr.length) {
        return { key: r, label: translateRegion(r), color, first: "—", latest: "—", change: "—" };
      }
      const first = arr[0];
      const latest = arr[arr.length - 1];
      let change = "—";
      if (first !== 0) {
        const pct = (((latest - first) / first) * 100).toFixed(1);
        change = `${Number(pct) > 0 ? "+" : ""}${pct}%`;
      }
      return { key: r, label: translateRegion(r), color, first, latest, change };
    });
  }, [activeRegions, regions, indicatorSeries, isCustomCsv]);

  return (
    <section id="trends">
      <div className="container">
        <div
          ref={headerReveal.ref}
          className={`section-header reveal ${headerReveal.visible ? "visible" : ""}`}
        >
          <span className="section-kicker">{tt.kicker}</span>
          <h2 className="section-title">{tt.title}</h2>
          <p className="section-subtitle">{tt.subtitle}</p>
        </div>

        <div
          ref={cardReveal.ref}
          className={`trends-wrapper reveal ${cardReveal.visible ? "visible" : ""}`}
        >
          {/* Controls Card */}
          <div className="trends-card">
            <div className="trends-toolbar">
              <div className="trends-select-group">
                <label htmlFor="trendsIndicatorSelect" className="demo-control-label">
                  {tt.indicatorLabel}
                </label>
                <select
                  id="trendsIndicatorSelect"
                  className="form-control trends-select"
                  value={activeIndicator}
                  onChange={(e) => handleIndicatorChange(e.target.value)}
                >
                  {indicators.map((indKey) => (
                    <option key={indKey} value={indKey}>
                      {translateIndicator(indKey)}
                    </option>
                  ))}
                </select>
              </div>

              <div className="trends-file-actions">
                <label className="btn btn-outline-teal trends-upload-btn">
                  <Upload size={15} aria-hidden="true" />
                  <span>{tt.loadCsv}</span>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".csv"
                    hidden
                    onChange={handleCsvUpload}
                  />
                </label>

                {isCustomCsv && (
                  <button
                    type="button"
                    className="btn btn-outline-teal"
                    onClick={handleResetSample}
                  >
                    <RotateCcw size={15} aria-hidden="true" />
                    <span>{tt.resetSample}</span>
                  </button>
                )}
              </div>
            </div>

            {csvError && (
              <p className="trends-error" role="alert">
                {csvError}
              </p>
            )}

            <div className="trends-chips" role="group" aria-label={tt.regionsAria}>
              {regions.map((region, idx) => {
                const isOn = enabledRegions[region] !== false;
                const color = SERIES_COLORS[idx % SERIES_COLORS.length];
                return (
                  <button
                    key={region}
                    type="button"
                    aria-pressed={isOn}
                    className={`trends-chip ${isOn ? "" : "off"}`}
                    onClick={() => toggleRegion(region)}
                  >
                    <span
                      className="trends-chip-dot"
                      style={{ backgroundColor: color }}
                      aria-hidden="true"
                    />
                    <span>{translateRegion(region)}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Chart Card with Explicit Trend Title */}
          <div className="trends-card">
            <div className="trends-chart-header">
              <h3 className="trends-chart-title">
                {tt.trendTitlePrefix} {translateIndicator(activeIndicator)}
              </h3>
              <div className="trends-tip" aria-live="polite">
                {hoverSummary}
              </div>
            </div>

            <div className="trends-svg-box" dir="ltr">
              <svg
                className="trends-svg"
                viewBox={`0 0 ${W} ${H}`}
                role="img"
                aria-label={`${tt.trendTitlePrefix} ${translateIndicator(activeIndicator)}`}
                onMouseLeave={() => setHoverIdx(null)}
              >
                {!allValues.length ? (
                  <text
                    x={W / 2}
                    y={H / 2}
                    textAnchor="middle"
                    fill="var(--text-muted)"
                    fontSize="14"
                  >
                    {tt.selectRegionPrompt}
                  </text>
                ) : (
                  <>
                    {/* Horizontal gridlines */}
                    {[0, 1, 2, 3, 4].map((g) => {
                      const val = bounds.lo + (g * (bounds.hi - bounds.lo)) / 4;
                      const y = yPos(val);
                      return (
                        <g key={g}>
                          <line
                            x1={L}
                            x2={W - R}
                            y1={y}
                            y2={y}
                            stroke="var(--border-color)"
                            strokeDasharray={g === 0 ? undefined : "4 4"}
                          />
                          <text
                            x={L - 8}
                            y={y + 4}
                            textAnchor="end"
                            fontSize="11"
                            fill="var(--text-muted)"
                          >
                            {Math.round(val)}
                          </text>
                        </g>
                      );
                    })}

                    {/* X-axis year ticks */}
                    {years.map((yr, i) => (
                      <text
                        key={yr}
                        x={xPos(i)}
                        y={H - 8}
                        textAnchor="middle"
                        fontSize="11"
                        fill="var(--text-muted)"
                      >
                        {yr}
                      </text>
                    ))}

                    {/* Vertical hover guide */}
                    {hoverIdx != null && years[hoverIdx] != null && (
                      <line
                        x1={xPos(hoverIdx)}
                        x2={xPos(hoverIdx)}
                        y1={T}
                        y2={H - B}
                        stroke="var(--teal)"
                        strokeWidth="1.2"
                        strokeDasharray="3 3"
                      />
                    )}

                    {/* Series lines & data points */}
                    {regions.map((region, idx) => {
                      if (enabledRegions[region] === false) return null;
                      const color = SERIES_COLORS[idx % SERIES_COLORS.length];
                      const pts = (indicatorSeries[region] || [])
                        .map((val, i) => (val == null ? null : { x: xPos(i), y: yPos(val), i }))
                        .filter(Boolean);

                      if (!pts.length) return null;

                      return (
                        <g key={region}>
                          <polyline
                            fill="none"
                            stroke={color}
                            strokeWidth="2.5"
                            strokeLinejoin="round"
                            strokeLinecap="round"
                            points={pts.map((p) => `${p.x},${p.y}`).join(" ")}
                          />
                          {pts.map((p) => (
                            <circle
                              key={p.i}
                              cx={p.x}
                              cy={p.y}
                              r={hoverIdx === p.i ? 5.5 : 3.5}
                              fill={color}
                              stroke="#FFFFFF"
                              strokeWidth={hoverIdx === p.i ? 1.5 : 0}
                            />
                          ))}
                        </g>
                      );
                    })}

                    {/* Transparent hit layer for smooth hover/tap inspection */}
                    <rect
                      x={L}
                      y={T}
                      width={W - L - R}
                      height={H - B - T}
                      fill="transparent"
                      onMouseMove={handlePointer}
                      onClick={handlePointer}
                    />
                  </>
                )}
              </svg>
            </div>
          </div>

          {/* Summary Table */}
          <div className="trends-card trends-table-wrap">
            <table className="trends-table">
              <thead>
                <tr>
                  <th>{tt.table.region}</th>
                  <th>{tt.table.first}</th>
                  <th>{tt.table.latest}</th>
                  <th>{tt.table.change}</th>
                </tr>
              </thead>
              <tbody>
                {tableRows.map((row) => (
                  <tr key={row.key}>
                    <td>
                      <span className="trends-table-region">
                        <span
                          className="trends-chip-dot"
                          style={{ backgroundColor: row.color }}
                          aria-hidden="true"
                        />
                        <span>{row.label}</span>
                      </span>
                    </td>
                    <td>{row.first}</td>
                    <td>{row.latest}</td>
                    <td>{row.change}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <p className="trends-source-note">
            {isCustomCsv ? `${tt.loadedFromFile} ${csvFileName}` : tt.sampleSource}
          </p>
        </div>
      </div>
    </section>
  );
}
