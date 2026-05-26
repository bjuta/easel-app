import React, { useState, useRef, useEffect, useCallback, useMemo } from "react";

// ── Types ──────────────────────────────────────────────────────────────────

export interface ChartPoint {
  [key: string]: string | number | null;
}

interface Margin {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

// ── Helpers ────────────────────────────────────────────────────────────────

function useChartSize() {
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const cr = entry.contentRect;
        setSize({ width: cr.width, height: cr.height });
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return { ref, size };
}

function getScale(data: ChartPoint[], keys: string[], type: "linear" | "band" = "linear") {
  if (type === "band") {
    const domain = data.map((d, i) => String(d[keys[0]] ?? i));
    return { domain, bandWidth: data.length > 0 ? 1 / data.length : 0 };
  }
  const all = data.flatMap((d) => keys.map((k) => Number(d[k] ?? 0)));
  const min = Math.min(0, ...all);
  const max = Math.max(...all, min + 1);
  return { min, max, range: max - min };
}

function niceTicks(min: number, max: number, count = 5): number[] {
  const range = max - min;
  if (range === 0) return [min];
  const step = range / count;
  const pow10 = Math.pow(10, Math.floor(Math.log10(step)));
  const niceStep = Math.ceil(step / pow10) * pow10;
  const start = Math.floor(min / niceStep) * niceStep;
  const ticks: number[] = [];
  for (let v = start; v <= max + niceStep * 0.001; v += niceStep) {
    ticks.push(Math.round(v * 1000) / 1000);
  }
  return ticks;
}

function formatTick(v: number): string {
  if (v >= 1000) return `${(v / 1000).toFixed(v % 1000 === 0 ? 0 : 1)}k`;
  if (Number.isInteger(v)) return String(v);
  return v.toFixed(1);
}

function bandX(index: number, total: number, width: number, margin: Margin) {
  const chartW = Math.max(width - margin.left - margin.right, 0);
  return margin.left + (index / total) * chartW + chartW / total / 2;
}

function valY(value: number, min: number, range: number, height: number, margin: Margin) {
  const chartH = Math.max(height - margin.top - margin.bottom, 0);
  return margin.top + chartH - ((value - min) / range) * chartH;
}

function valX(value: number, min: number, range: number, width: number, margin: Margin) {
  const chartW = Math.max(width - margin.left - margin.right, 0);
  return margin.left + ((value - min) / range) * chartW;
}

// ── Tooltip state ──────────────────────────────────────────────────────────

function useTooltip() {
  const [tip, setTip] = useState<{ x: number; y: number; content: React.ReactNode } | null>(null);
  const show = useCallback((x: number, y: number, content: React.ReactNode) => setTip({ x, y, content }), []);
  const hide = useCallback(() => setTip(null), []);
  return { tip, show, hide };
}

// ── Container ────────────────────────────────────────────────────────────

export function ChartContainer({ children, className }: { children: React.ReactNode; className?: string }) {
  const { ref, size } = useChartSize();
  return (
    <div ref={ref} className={`w-full h-full relative ${className || ""}`}>
      {size.width > 0 && size.height > 0 && children}
    </div>
  );
}

// ── Area Chart ───────────────────────────────────────────────────────────

interface AreaChartProps {
  data: ChartPoint[];
  width: number;
  height: number;
  margin?: Margin;
  children: React.ReactNode;
}

const AreaChartContext = React.createContext<{ data: ChartPoint[]; width: number; height: number; margin: Margin } | null>(null);

function useAreaCtx() {
  const ctx = React.useContext(AreaChartContext);
  if (!ctx) throw new Error("AreaChart child used outside AreaChart");
  return ctx;
}

export function AreaChart({ data, width, height, margin = { top: 4, right: 8, bottom: 24, left: 32 }, children }: AreaChartProps) {
  return (
    <svg width={width} height={height} className="overflow-visible">
      <AreaChartContext.Provider value={{ data, width, height, margin }}>
        {children}
      </AreaChartContext.Provider>
    </svg>
  );
}

export function AreaGradient({ id, color }: { id: string; color: string }) {
  return (
    <defs>
      <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
        <stop offset="5%" stopColor={color} stopOpacity={0.08} />
        <stop offset="95%" stopColor={color} stopOpacity={0} />
      </linearGradient>
    </defs>
  );
}

export function AreaSeries({
  dataKey,
  name,
  stroke = "#1a1a1a",
  fill,
  dot = false,
}: {
  dataKey: string;
  name: string;
  stroke?: string;
  fill?: string;
  dot?: boolean;
}) {
  const { data, width, height, margin } = useAreaCtx();
  const { tip, show, hide } = useTooltip();
  const scale = getScale(data, [dataKey]);
  if (data.length === 0) return null;

  const chartW = Math.max(width - margin.left - margin.right, 0);
  const chartH = Math.max(height - margin.top - margin.bottom, 0);

  let pathD = "";
  data.forEach((d, i) => {
    const x = bandX(i, data.length, width, margin);
    const y = valY(Number(d[dataKey] ?? 0), scale.min, scale.range, height, margin);
    pathD += i === 0 ? `M ${x} ${y}` : ` L ${x} ${y}`;
  });

  // Close the area
  const lastX = bandX(data.length - 1, data.length, width, margin);
  const firstX = bandX(0, data.length, width, margin);
  const bottomY = margin.top + chartH;
  const areaD = `${pathD} L ${lastX} ${bottomY} L ${firstX} ${bottomY} Z`;

  const handleMove = (e: React.MouseEvent) => {
    const rect = (e.currentTarget as SVGSVGElement).getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const idx = Math.min(data.length - 1, Math.max(0, Math.round(((mx - margin.left) / chartW) * (data.length - 1))));
    const d = data[idx];
    show(
      e.clientX - rect.left + 10,
      e.clientY - rect.top - 10,
      <div className="bg-white rounded-lg border border-soft-grey shadow-lg px-3 py-2 text-xs font-inter">
        <p className="text-[11px] font-medium text-metadata-grey mb-0.5">{String(d.label ?? d.date ?? "")}</p>
        <p className="font-semibold text-ink-black">{name}: {d[dataKey]}</p>
      </div>
    );
  };

  return (
    <g onMouseMove={handleMove} onMouseLeave={hide}>
      <path d={areaD} fill={fill || stroke} stroke="none" />
      <path d={pathD} fill="none" stroke={stroke} strokeWidth={2} />
      {dot && data.map((d, i) => {
        const x = bandX(i, data.length, width, margin);
        const y = valY(Number(d[dataKey] ?? 0), scale.min, scale.range, height, margin);
        return <circle key={i} cx={x} cy={y} r={3} fill={stroke} stroke="none" />;
      })}
      {tip && (
        <foreignObject x={tip.x} y={tip.y} width="200" height="60" className="pointer-events-none">
          {tip.content}
        </foreignObject>
      )}
    </g>
  );
}

export function AreaAxisX({ dataKey = "label", tickFormatter }: { dataKey?: string; tickFormatter?: (v: string) => string }) {
  const { data, width, height, margin } = useAreaCtx();
  const chartW = Math.max(width - margin.left - margin.right, 0);
  const step = data.length > 0 ? chartW / (data.length - 1) : 0;
  const maxTicks = Math.max(2, Math.floor(chartW / 60));
  const interval = Math.max(1, Math.ceil(data.length / maxTicks));

  return (
    <g>
      {data.map((d, i) => {
        if (i % interval !== 0 && i !== data.length - 1) return null;
        const x = margin.left + i * step;
        const label = tickFormatter ? tickFormatter(String(d[dataKey] ?? "")) : String(d[dataKey] ?? "");
        return (
          <text key={i} x={x} y={height - margin.bottom + 14} textAnchor="middle" fontSize={11} fill="#9ca3af" fontFamily="Inter, sans-serif">
            {label}
          </text>
        );
      })}
    </g>
  );
}

export function AreaAxisY({ tickFormatter }: { tickFormatter?: (v: number) => string }) {
  const { data, width, height, margin } = useAreaCtx();
  const scale = getScale(data, []);
  const ticks = niceTicks(scale.min, scale.max);
  const fmt = tickFormatter || formatTick;

  return (
    <g>
      {ticks.map((t, i) => {
        const y = valY(t, scale.min, scale.range, height, margin);
        return (
          <text key={i} x={margin.left - 8} y={y + 4} textAnchor="end" fontSize={11} fill="#9ca3af" fontFamily="Inter, sans-serif">
            {fmt(t)}
          </text>
        );
      })}
    </g>
  );
}

export function AreaGrid({ vertical = false }: { vertical?: boolean }) {
  const { data, width, height, margin } = useAreaCtx();
  const scale = getScale(data, []);
  const ticks = niceTicks(scale.min, scale.max);
  const chartW = Math.max(width - margin.left - margin.right, 0);

  return (
    <g stroke="#e5e5e5" strokeDasharray="3 3" strokeWidth={1}>
      {ticks.map((t, i) => {
        const y = valY(t, scale.min, scale.range, height, margin);
        return <line key={i} x1={margin.left} y1={y} x2={margin.left + chartW} y2={y} />;
      })}
      {vertical && data.map((_, i) => {
        const x = bandX(i, data.length, width, margin);
        return <line key={`v${i}`} x1={x} y1={margin.top} x2={x} y2={height - margin.bottom} />;
      })}
    </g>
  );
}

// ── Bar Chart ────────────────────────────────────────────────────────────

interface BarChartProps {
  data: ChartPoint[];
  width: number;
  height: number;
  margin?: Margin;
  layout?: "vertical" | "horizontal";
  children: React.ReactNode;
}

const BarChartContext = React.createContext<{ data: ChartPoint[]; width: number; height: number; margin: Margin; layout: "vertical" | "horizontal" } | null>(null);

function useBarCtx() {
  const ctx = React.useContext(BarChartContext);
  if (!ctx) throw new Error("BarChart child used outside BarChart");
  return ctx;
}

export function BarChart({ data, width, height, margin = { top: 4, right: 16, bottom: 24, left: 32 }, layout = "vertical", children }: BarChartProps) {
  return (
    <svg width={width} height={height} className="overflow-visible">
      <BarChartContext.Provider value={{ data, width, height, margin, layout }}>
        {children}
      </BarChartContext.Provider>
    </svg>
  );
}

export function BarSeries({
  dataKey,
  fill = "#1a1a1a",
  radius = 4,
  barSize = 28,
  name,
}: {
  dataKey: string;
  fill?: string;
  radius?: number;
  barSize?: number;
  name?: string;
}) {
  const { data, width, height, margin, layout } = useBarCtx();
  const { tip, show, hide } = useTooltip();
  if (data.length === 0) return null;

  const chartW = Math.max(width - margin.left - margin.right, 0);
  const chartH = Math.max(height - margin.top - margin.bottom, 0);

  const scale = getScale(data, [dataKey]);

  const handleMove = (e: React.MouseEvent, d: ChartPoint) => {
    const rect = (e.currentTarget as SVGSVGElement).getBoundingClientRect();
    show(
      e.clientX - rect.left + 10,
      e.clientY - rect.top - 10,
      <div className="bg-white rounded-lg border border-soft-grey shadow-lg px-3 py-2 text-xs font-inter">
        <p className="font-semibold text-ink-black">{name || dataKey}: {d[dataKey]}</p>
      </div>
    );
  };

  if (layout === "vertical") {
    const band = chartW / data.length;
    const bw = Math.min(barSize, band * 0.7);
    const zeroY = valY(0, scale.min, scale.range, height, margin);

    return (
      <g onMouseMove={(e) => {
        const rect = (e.currentTarget as SVGSVGElement).getBoundingClientRect();
        const mx = e.clientX - rect.left;
        const idx = Math.min(data.length - 1, Math.max(0, Math.floor((mx - margin.left) / band)));
        handleMove(e, data[idx]);
      }} onMouseLeave={hide}>
        {data.map((d, i) => {
          const x = margin.left + i * band + (band - bw) / 2;
          const val = Number(d[dataKey] ?? 0);
          const y = valY(val, scale.min, scale.range, height, margin);
          const h = Math.abs(zeroY - y);
          const barY = val >= 0 ? y : zeroY;
          return (
            <rect
              key={i}
              x={x}
              y={barY}
              width={bw}
              height={h}
              rx={radius}
              fill={fill}
            />
          );
        })}
        {tip && (
          <foreignObject x={tip.x} y={tip.y} width="160" height="40" className="pointer-events-none">
            {tip.content}
          </foreignObject>
        )}
      </g>
    );
  }

  // Horizontal
  const band = chartH / data.length;
  const bh = Math.min(barSize, band * 0.7);
  const zeroX = valX(0, scale.min, scale.range, width, margin);

  return (
    <g onMouseMove={(e) => {
      const rect = (e.currentTarget as SVGSVGElement).getBoundingClientRect();
      const my = e.clientY - rect.top;
      const idx = Math.min(data.length - 1, Math.max(0, Math.floor((my - margin.top) / band)));
      handleMove(e, data[idx]);
    }} onMouseLeave={hide}>
      {data.map((d, i) => {
        const y = margin.top + i * band + (band - bh) / 2;
        const val = Number(d[dataKey] ?? 0);
        const x = valX(val, scale.min, scale.range, width, margin);
        const w = Math.abs(zeroX - x);
        const barX = val >= 0 ? zeroX : x;
        return (
          <rect
            key={i}
            x={barX}
            y={y}
            width={w}
            height={bh}
            rx={radius}
            fill={fill}
          />
        );
      })}
      {tip && (
        <foreignObject x={tip.x} y={tip.y} width="160" height="40" className="pointer-events-none">
          {tip.content}
        </foreignObject>
      )}
    </g>
  );
}

export function BarAxisX({ dataKey = "name", tickFormatter }: { dataKey?: string; tickFormatter?: (v: string) => string }) {
  const { data, width, height, margin, layout } = useBarCtx();
  if (layout !== "vertical") return null;
  const chartW = Math.max(width - margin.left - margin.right, 0);
  const band = chartW / data.length;

  return (
    <g>
      {data.map((d, i) => {
        const x = margin.left + i * band + band / 2;
        const label = tickFormatter ? tickFormatter(String(d[dataKey] ?? "")) : String(d[dataKey] ?? "");
        return (
          <text key={i} x={x} y={height - margin.bottom + 14} textAnchor="middle" fontSize={11} fill="#9ca3af" fontFamily="Inter, sans-serif">
            {label}
          </text>
        );
      })}
    </g>
  );
}

export function BarAxisY({ tickFormatter }: { tickFormatter?: (v: number) => string }) {
  const { data, width, height, margin } = useBarCtx();
  const scale = getScale(data, []);
  const ticks = niceTicks(scale.min, scale.max);
  const fmt = tickFormatter || formatTick;

  return (
    <g>
      {ticks.map((t, i) => {
        const y = valY(t, scale.min, scale.range, height, margin);
        return (
          <text key={i} x={margin.left - 8} y={y + 4} textAnchor="end" fontSize={11} fill="#9ca3af" fontFamily="Inter, sans-serif">
            {fmt(t)}
          </text>
        );
      })}
    </g>
  );
}

export function BarAxisYHorizontal({ dataKey = "name", width: wProp }: { dataKey?: string; width?: number }) {
  const { data, width, height, margin } = useBarCtx();
  const chartH = Math.max(height - margin.top - margin.bottom, 0);
  const band = chartH / data.length;

  return (
    <g>
      {data.map((d, i) => {
        const y = margin.top + i * band + band / 2;
        const label = String(d[dataKey] ?? "");
        return (
          <text key={i} x={(wProp ?? margin.left) - 4} y={y + 4} textAnchor="end" fontSize={11} fill="#374151" fontFamily="Inter, sans-serif" fontWeight={500}>
            {label.length > 14 ? label.slice(0, 12) + "..." : label}
          </text>
        );
      })}
    </g>
  );
}

export function BarGrid({ horizontal = false }: { horizontal?: boolean }) {
  const { data, width, height, margin } = useBarCtx();
  const scale = getScale(data, []);
  const ticks = niceTicks(scale.min, scale.max);
  const chartW = Math.max(width - margin.left - margin.right, 0);

  return (
    <g stroke="#e5e5e5" strokeDasharray="3 3" strokeWidth={1}>
      {ticks.map((t, i) => {
        const y = valY(t, scale.min, scale.range, height, margin);
        return <line key={i} x1={margin.left} y1={y} x2={margin.left + chartW} y2={y} />;
      })}
      {horizontal && data.map((_, i) => {
        const chartH = Math.max(height - margin.top - margin.bottom, 0);
        const y = margin.top + (i / data.length) * chartH;
        return <line key={`h${i}`} x1={margin.left} y1={y} x2={width - margin.right} y2={y} />;
      })}
    </g>
  );
}

// ── Line Chart ───────────────────────────────────────────────────────────

interface LineChartProps {
  data: ChartPoint[];
  width: number;
  height: number;
  margin?: Margin;
  children: React.ReactNode;
}

const LineChartContext = React.createContext<{ data: ChartPoint[]; width: number; height: number; margin: Margin } | null>(null);

function useLineCtx() {
  const ctx = React.useContext(LineChartContext);
  if (!ctx) throw new Error("LineChart child used outside LineChart");
  return ctx;
}

export function LineChart({ data, width, height, margin = { top: 4, right: 8, bottom: 24, left: 32 }, children }: LineChartProps) {
  return (
    <svg width={width} height={height} className="overflow-visible">
      <LineChartContext.Provider value={{ data, width, height, margin }}>
        {children}
      </LineChartContext.Provider>
    </svg>
  );
}

export function LineSeries({
  dataKey,
  name,
  stroke = "#1a1a1a",
  dot = false,
}: {
  dataKey: string;
  name: string;
  stroke?: string;
  dot?: boolean;
}) {
  const { data, width, height, margin } = useLineCtx();
  const { tip, show, hide } = useTooltip();
  if (data.length === 0) return null;

  const scale = getScale(data, [dataKey]);
  const chartW = Math.max(width - margin.left - margin.right, 0);

  let pathD = "";
  data.forEach((d, i) => {
    const x = bandX(i, data.length, width, margin);
    const val = Number(d[dataKey] ?? 0);
    if (val === null || isNaN(val)) {
      if (pathD) pathD += " M";
      return;
    }
    const y = valY(val, scale.min, scale.range, height, margin);
    pathD += pathD.endsWith("M") || pathD === "" ? ` M ${x} ${y}` : ` L ${x} ${y}`;
  });

  const handleMove = (e: React.MouseEvent) => {
    const rect = (e.currentTarget as SVGSVGElement).getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const idx = Math.min(data.length - 1, Math.max(0, Math.round(((mx - margin.left) / chartW) * (data.length - 1))));
    const d = data[idx];
    show(
      e.clientX - rect.left + 10,
      e.clientY - rect.top - 10,
      <div className="bg-white rounded-lg border border-soft-grey shadow-lg px-3 py-2 text-xs font-inter">
        <p className="text-[11px] font-medium text-metadata-grey mb-0.5">{String(d.label ?? d.date ?? "")}</p>
        <p className="font-semibold text-ink-black">{name}: {d[dataKey]}</p>
      </div>
    );
  };

  return (
    <g onMouseMove={handleMove} onMouseLeave={hide}>
      <path d={pathD} fill="none" stroke={stroke} strokeWidth={2} />
      {dot && data.map((d, i) => {
        const val = Number(d[dataKey] ?? 0);
        if (isNaN(val)) return null;
        const x = bandX(i, data.length, width, margin);
        const y = valY(val, scale.min, scale.range, height, margin);
        return <circle key={i} cx={x} cy={y} r={3} fill={stroke} stroke="none" />;
      })}
      {tip && (
        <foreignObject x={tip.x} y={tip.y} width="200" height="60" className="pointer-events-none">
          {tip.content}
        </foreignObject>
      )}
    </g>
  );
}

export function LineAxisX({ dataKey = "label", tickFormatter }: { dataKey?: string; tickFormatter?: (v: string) => string }) {
  const { data, width, height, margin } = useLineCtx();
  const chartW = Math.max(width - margin.left - margin.right, 0);
  const step = data.length > 0 ? chartW / (data.length - 1) : 0;
  const maxTicks = Math.max(2, Math.floor(chartW / 60));
  const interval = Math.max(1, Math.ceil(data.length / maxTicks));

  return (
    <g>
      {data.map((d, i) => {
        if (i % interval !== 0 && i !== data.length - 1) return null;
        const x = margin.left + i * step;
        const label = tickFormatter ? tickFormatter(String(d[dataKey] ?? "")) : String(d[dataKey] ?? "");
        return (
          <text key={i} x={x} y={height - margin.bottom + 14} textAnchor="middle" fontSize={11} fill="#9ca3af" fontFamily="Inter, sans-serif">
            {label}
          </text>
        );
      })}
    </g>
  );
}

export function LineAxisY({ domain, tickFormatter }: { domain?: [number, number]; tickFormatter?: (v: number) => string }) {
  const { data, width, height, margin } = useLineCtx();
  const all = data.flatMap((d) => [Number(Object.values(d).filter((v) => typeof v === "number")[0] ?? 0)]);
  const min = domain ? domain[0] : Math.min(0, ...all);
  const max = domain ? domain[1] : Math.max(...all, min + 1);
  const range = max - min;
  const ticks = niceTicks(min, max);
  const fmt = tickFormatter || formatTick;

  return (
    <g>
      {ticks.map((t, i) => {
        const y = valY(t, min, range, height, margin);
        return (
          <text key={i} x={margin.left - 8} y={y + 4} textAnchor="end" fontSize={11} fill="#9ca3af" fontFamily="Inter, sans-serif">
            {fmt(t)}
          </text>
        );
      })}
    </g>
  );
}

export function LineGrid() {
  const { data, width, height, margin } = useLineCtx();
  const all = data.flatMap((d) => [Number(Object.values(d).filter((v) => typeof v === "number")[0] ?? 0)]);
  const min = Math.min(0, ...all);
  const max = Math.max(...all, min + 1);
  const range = max - min;
  const ticks = niceTicks(min, max);
  const chartW = Math.max(width - margin.left - margin.right, 0);

  return (
    <g stroke="#e5e5e5" strokeDasharray="3 3" strokeWidth={1}>
      {ticks.map((t, i) => {
        const y = valY(t, min, range, height, margin);
        return <line key={i} x1={margin.left} y1={y} x2={margin.left + chartW} y2={y} />;
      })}
    </g>
  );
}

// ── Pie / Donut Chart ────────────────────────────────────────────────────

interface PieChartProps {
  width: number;
  height: number;
  children: React.ReactNode;
}

const PieChartContext = React.createContext<{ width: number; height: number } | null>(null);

function usePieCtx() {
  const ctx = React.useContext(PieChartContext);
  if (!ctx) throw new Error("PieChart child used outside PieChart");
  return ctx;
}

export function PieChart({ width, height, children }: PieChartProps) {
  return (
    <svg width={width} height={height} className="overflow-visible">
      <PieChartContext.Provider value={{ width, height }}>
        {children}
      </PieChartContext.Provider>
    </svg>
  );
}

export function PieDonut({
  data,
  dataKey = "value",
  nameKey = "name",
  innerRadius = 50,
  outerRadius = 80,
  colors = ["#1a1a1a", "#85C441", "#d97706", "#6b7280", "#9ca3af", "#b91c1c", "#0d9488"],
}: {
  data: ChartPoint[];
  dataKey?: string;
  nameKey?: string;
  innerRadius?: number;
  outerRadius?: number;
  colors?: string[];
}) {
  const { width, height } = usePieCtx();
  const { tip, show, hide } = useTooltip();
  const total = data.reduce((s, d) => s + Number(d[dataKey] ?? 0), 0);
  if (total === 0) return null;

  const cx = width / 2;
  const cy = height / 2;
  let startAngle = -Math.PI / 2;

  const arcs = data.map((d, i) => {
    const val = Number(d[dataKey] ?? 0);
    const angle = (val / total) * Math.PI * 2;
    const endAngle = startAngle + angle;
    const color = colors[i % colors.length];

    const x1 = cx + outerRadius * Math.cos(startAngle);
    const y1 = cy + outerRadius * Math.sin(startAngle);
    const x2 = cx + outerRadius * Math.cos(endAngle);
    const y2 = cy + outerRadius * Math.sin(endAngle);
    const largeArc = angle > Math.PI ? 1 : 0;

    const x1i = cx + innerRadius * Math.cos(startAngle);
    const y1i = cy + innerRadius * Math.sin(startAngle);
    const x2i = cx + innerRadius * Math.cos(endAngle);
    const y2i = cy + innerRadius * Math.sin(endAngle);

    const pathD = [
      `M ${x1} ${y1}`,
      `A ${outerRadius} ${outerRadius} 0 ${largeArc} 1 ${x2} ${y2}`,
      `L ${x2i} ${y2i}`,
      `A ${innerRadius} ${innerRadius} 0 ${largeArc} 0 ${x1i} ${y1i}`,
      "Z",
    ].join(" ");

    startAngle = endAngle;

    return { d: pathD, color, label: String(d[nameKey] ?? ""), value: val };
  });

  return (
    <g onMouseMove={(e) => {
      const rect = (e.currentTarget as SVGSVGElement).getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      const angle = Math.atan2(my - cy, mx - cx);
      const normAngle = ((angle + Math.PI / 2 + Math.PI * 2) % (Math.PI * 2));
      let cumulative = 0;
      let found = arcs[0];
      for (const arc of arcs) {
        const arcAngle = (arc.value / total) * Math.PI * 2;
        if (normAngle >= cumulative && normAngle < cumulative + arcAngle) {
          found = arc;
          break;
        }
        cumulative += arcAngle;
      }
      show(
        e.clientX - rect.left + 10,
        e.clientY - rect.top - 10,
        <div className="bg-white rounded-lg border border-soft-grey shadow-lg px-3 py-2 text-xs font-inter">
          <p className="font-semibold text-ink-black">{found.label}: {found.value}</p>
        </div>
      );
    }} onMouseLeave={hide}>
      {arcs.map((arc, i) => (
        <path key={i} d={arc.d} fill={arc.color} stroke="white" strokeWidth={2} />
      ))}
      {tip && (
        <foreignObject x={tip.x} y={tip.y} width="160" height="40" className="pointer-events-none">
          {tip.content}
        </foreignObject>
      )}
    </g>
  );
}

// ── Responsive wrapper ─────────────────────────────────────────────────────

export function ResponsiveChart({ children, height }: { children: (size: { width: number; height: number }) => React.ReactNode; height: number }) {
  const { ref, size } = useChartSize();
  return (
    <div ref={ref} style={{ height }} className="w-full relative">
      {size.width > 0 && size.height > 0 && children({ width: size.width, height: size.height })}
    </div>
  );
}