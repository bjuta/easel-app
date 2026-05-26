import { useMemo, useState } from "react";
import {
  BarChart,
  BarSeries,
  BarAxisX,
  BarAxisY,
  ResponsiveChart,
  type ChartPoint,
} from "@/components/base/SimpleCharts";
import type { AffinityMatrixRow } from "@/lib/easelAdminApi";
import { WEIGHT_BUCKETS, bucketWeight } from "../../config/adminConstants";

interface WeightHistogramGridProps {
  matrix: AffinityMatrixRow[];
}

function buildData(matrix: AffinityMatrixRow[]) {
  const byDiscipline = new Map<string, Map<string, number>>();
  for (const row of matrix) {
    let disc = byDiscipline.get(row.discipline);
    if (!disc) {
      disc = new Map<string, number>();
      byDiscipline.set(row.discipline, disc);
    }
    const bucket = bucketWeight(row.weight);
    disc.set(bucket, (disc.get(bucket) || 0) + 1);
  }

  const result: {
    discipline: string;
    total: number;
    data: ChartPoint[];
    colors: string[];
  }[] = [];

  for (const [discipline, counts] of byDiscipline) {
    const total = Array.from(counts.values()).reduce((s, v) => s + v, 0);
    const data: ChartPoint[] = WEIGHT_BUCKETS.map((b) => ({
      bucket: b.label,
      count: counts.get(b.label) || 0,
    }));
    const colors = WEIGHT_BUCKETS.map((b) => b.color);
    result.push({ discipline, total, data, colors });
  }

  return result.sort((a, b) => b.total - a.total);
}

export default function WeightHistogramGrid({ matrix }: WeightHistogramGridProps) {
  const chartData = useMemo(() => buildData(matrix), [matrix]);
  const [hoveredDiscipline, setHoveredDiscipline] = useState<string | null>(null);

  if (matrix.length === 0) return null;

  return (
    <div className="bg-white rounded-lg border border-soft-grey p-4 space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-inter font-semibold text-ink-black">
          Per-Discipline Weight Distribution
        </h3>
        <span className="text-[10px] text-metadata-grey font-inter">
          {chartData.length} discipline{chartData.length === 1 ? "" : "s"} · {matrix.length} rows
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {chartData.map(({ discipline, total, data, colors }) => {
          const isDimmed = hoveredDiscipline && hoveredDiscipline !== discipline;
          return (
            <div
              key={discipline}
              className={`rounded-lg border border-soft-grey p-3 transition-opacity duration-200 ${
                isDimmed ? "opacity-40" : "opacity-100"
              }`}
              onMouseEnter={() => setHoveredDiscipline(discipline)}
              onMouseLeave={() => setHoveredDiscipline(null)}
            >
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs font-inter font-medium text-ink-black capitalize truncate">
                  {discipline.replace(/_/g, " ")}
                </p>
                <span className="text-[10px] text-metadata-grey font-inter">{total} rows</span>
              </div>

              <ResponsiveChart height={140}>
                {({ width, height }) => (
                  <BarChart
                    data={data}
                    width={width}
                    height={height}
                    margin={{ top: 4, right: 4, bottom: 20, left: 24 }}
                  >
                    <BarAxisX dataKey="bucket" />
                    <BarAxisY />
                    <BarSeries dataKey="count" fill="#1a1a1a" barSize={32} radius={3} name="Atoms" />
                  </BarChart>
                )}
              </ResponsiveChart>

              {/* Inline legend */}
              <div className="flex flex-wrap gap-2 mt-2">
                {data
                  .filter((d) => Number(d.count) > 0)
                  .map((d, i) => (
                    <div key={String(d.bucket)} className="flex items-center gap-1">
                      <span
                        className="w-2 h-2 rounded-full"
                        style={{ backgroundColor: colors[i] || "#6b7280" }}
                      />
                      <span className="text-[10px] text-metadata-grey font-inter">
                        {d.bucket} ({d.count})
                      </span>
                    </div>
                  ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}