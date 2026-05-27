import { useState, useMemo } from "react";
import { Link } from "react-router-dom";
import { useMobileDetect } from "@/hooks/useMobileDetect";
import {
  BarChart3,
  TrendingUp,
  Users,
  Zap,
  Download,
  ChevronDown,
  ArrowRight,
  RefreshCw,
  Loader2,
  BarChart,
  Image,
  CheckCircle2,
  Layers,
  Sparkles,
  FileOutput,
} from "lucide-react";
import {
  AreaChart,
  AreaSeries,
  AreaGradient,
  AreaAxisX,
  AreaAxisY,
  AreaGrid,
  BarChart as SBarChart,
  BarSeries,
  BarAxisX,
  BarAxisY,
  BarAxisYHorizontal,
  BarGrid,
  LineChart,
  LineSeries,
  LineAxisX,
  LineAxisY,
  LineGrid,
  PieChart,
  PieDonut,
  ResponsiveChart,
} from "@/components/base/SimpleCharts";
import type { ChartPoint } from "@/components/base/SimpleCharts";
import { useBrandConfig } from "@/contexts/BrandConfigContext";
import { useStudioAnalytics } from "@/hooks/useStudioAnalytics";
import PerformanceSummaryCards from "./components/PerformanceSummaryCards";
import AssetPerformanceTable from "./components/AssetPerformanceTable";
import ChannelBreakdown from "./components/ChannelBreakdown";
import { usePerformanceMetrics } from "@/hooks/usePerformanceMetrics";
import { supabase } from "@/lib/supabase";

const TABS = [
  { id: "overview", label: "Overview", icon: BarChart3 },
  { id: "production", label: "Production", icon: Layers },
  { id: "team", label: "Team", icon: Users },
  { id: "ai", label: "AI", icon: Zap },
  { id: "exports", label: "Exports", icon: Download },
  { id: "performance", label: "Performance", icon: TrendingUp },
] as const;

type TabId = (typeof TABS)[number]["id"];

const CHART_COLORS = ["#1a1a1a", "#85C441", "#d97706", "#6b7280", "#9ca3af", "#b91c1c", "#0d9488"];

function StatCard({
  label,
  value,
  icon: Icon,
  color = "text-ink-black",
  bg = "bg-white",
  border = true,
}: {
  label: string;
  value: string | number;
  icon: React.ElementType;
  color?: string;
  bg?: string;
  border?: boolean;
}) {
  return (
    <div className={`rounded-lg p-4 ${bg} ${border ? "border border-soft-grey" : ""}`}>
      <div className="flex items-center justify-between mb-2">
        <span className="text-[10px] font-inter font-semibold text-metadata-grey uppercase tracking-wider">
          {label}
        </span>
        <Icon className={`w-4 h-4 ${color}`} />
      </div>
      <div className="font-garamond text-2xl font-semibold text-ink-black">{value}</div>
    </div>
  );
}

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const minutes = Math.floor(diff / 60000);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

export default function StudioAnalyticsPage() {
  const { isMobile } = useMobileDetect();
  const { organizationId } = useBrandConfig();
  const [activeTab, setActiveTab] = useState<TabId>("overview");
  const [days, setDays] = useState<7 | 30 | 90>(30);

  const { daily, members, formats, templates, qualityTrend, totals, loading, error, refresh } =
    useStudioAnalytics(organizationId, days);

  const {
    assetSummaries,
    channelSummaries,
    loading: perfLoading,
    error: perfError,
    refresh: perfRefresh,
    simulateMetricsForAsset,
  } = usePerformanceMetrics(organizationId);

  const funnelData = useMemo(
    () => [
      { name: "Created", value: totals.assets_created, fill: "#6b7280" },
      { name: "Approved", value: totals.assets_approved, fill: "#85C441" },
      { name: "Exported", value: totals.assets_exported, fill: "#1a1a1a" },
    ],
    [totals]
  );

  const hasData = daily.length > 0 && daily.some((d) => d.assets_created + d.assets_approved + d.assets_exported + d.ai_generations > 0);

  const dailyChartData: ChartPoint[] = useMemo(() => daily.map((d) => ({ ...d })), [daily]);
  const templateChartData: ChartPoint[] = useMemo(() => templates.map((t) => ({ ...t })), [templates]);
  const qualityTrendChartData: ChartPoint[] = useMemo(() => qualityTrend.map((q) => ({ ...q })), [qualityTrend]);

  return (
    <div className="min-h-screen bg-paper font-inter">

      <main className="max-w-7xl mx-auto px-4 md:px-6 py-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
          <div>
            <h1 className="font-garamond text-3xl md:text-4xl font-semibold text-ink-black mb-1">
              Studio Analytics
            </h1>
            <p className="text-sm text-metadata-grey font-inter">
              Track asset velocity, team productivity, AI performance, export trends, and channel ROI.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <div className="flex items-center gap-1 bg-white rounded-lg p-0.5 border border-soft-grey">
              {[7, 30, 90].map((d) => (
                <button
                  key={d}
                  onClick={() => setDays(d as 7 | 30 | 90)}
                  className={`px-3 py-1.5 rounded-md text-[11px] font-inter font-medium transition-colors whitespace-nowrap ${
                    days === d ? "bg-ink-black text-white" : "text-metadata-grey hover:text-ink-black"
                  }`}
                >
                  {d === 7 ? "7d" : d === 30 ? "30d" : "90d"}
                </button>
              ))}
            </div>
            <button
              onClick={() => { refresh(); perfRefresh(); }}
              className="w-8 h-8 rounded-lg bg-white border border-soft-grey flex items-center justify-center text-metadata-grey hover:text-ink-black transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex items-center gap-1 bg-white rounded-lg p-1 border border-soft-grey mb-6 overflow-x-auto scroll-smooth">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-md text-xs font-inter font-medium transition-colors whitespace-nowrap ${
                  isActive ? "bg-ink-black text-white" : "text-metadata-grey hover:text-ink-black"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {loading && activeTab !== "performance" ? (
          <div className="flex items-center justify-center min-h-[300px]">
            <Loader2 className="w-5 h-5 text-metadata-grey animate-spin mr-2" />
            <span className="text-sm text-metadata-grey">Loading analytics...</span>
          </div>
        ) : error && activeTab !== "performance" ? (
          <div className="bg-white rounded-lg border border-soft-grey p-6 text-center">
            <p className="text-sm text-red-600 mb-2">{error}</p>
            <button
              onClick={refresh}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-ink-black text-white text-xs font-inter font-medium"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Retry
            </button>
          </div>
        ) : !hasData && activeTab !== "performance" ? (
          <div className="bg-white rounded-lg border border-soft-grey p-10 text-center">
            <BarChart3 className="w-8 h-8 text-metadata-grey mx-auto mb-3" />
            <h3 className="font-garamond text-lg font-semibold text-ink-black mb-1">
              No analytics data yet
            </h3>
            <p className="text-xs text-metadata-grey max-w-sm mx-auto mb-4">
              Analytics populate as your team creates assets, exports, and uses AI features. Start building to see trends.
            </p>
            <Link
              to="/studio/editor"
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-ink-black text-white rounded-lg text-xs font-inter font-medium hover:bg-soft-black transition-colors"
            >
              <Image className="w-3.5 h-3.5" />
              Create an asset
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        ) : (
          <>
            {/* ── PERFORMANCE ── */}
            {activeTab === "performance" && (
              <div className="space-y-6">
                <div className="flex items-center justify-between flex-wrap gap-3">
                  <div>
                    <h2 className="font-garamond text-xl font-semibold text-ink-black">Performance Analytics</h2>
                    <p className="text-xs text-metadata-grey font-inter mt-0.5">Channel ROI, engagement metrics, and revenue attribution per asset.</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={async () => {
                        const { data: assets } = await supabase
                          .from("studio_assets")
                          .select("id")
                          .eq("organization_id", organizationId || 0)
                          .eq("pipeline_stage", "published")
                          .limit(1);
                        if (assets && assets.length > 0) {
                          await simulateMetricsForAsset(assets[0].id, 30);
                        }
                      }}
                      className="px-3 py-1.5 rounded-lg border border-soft-grey text-xs font-inter font-medium text-metadata-grey hover:bg-soft-grey/30 transition-colors"
                    >
                      Simulate Demo Data
                    </button>
                    <button onClick={() => perfRefresh()} className="w-8 h-8 rounded-lg bg-white border border-soft-grey flex items-center justify-center text-metadata-grey hover:text-ink-black transition-colors">
                      <RefreshCw className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <PerformanceSummaryCards
                  totalImpressions={assetSummaries.reduce((s, a) => s + a.total_impressions, 0)}
                  totalClicks={assetSummaries.reduce((s, a) => s + a.total_clicks, 0)}
                  totalEngagements={assetSummaries.reduce((s, a) => s + a.total_engagements, 0)}
                  totalRevenue={assetSummaries.reduce((s, a) => s + a.total_revenue, 0)}
                  avgCtr={assetSummaries.length > 0 ? assetSummaries.reduce((s, a) => s + a.avg_ctr, 0) / assetSummaries.length : 0}
                  avgRoas={assetSummaries.length > 0 ? assetSummaries.reduce((s, a) => s + a.avg_roas, 0) / assetSummaries.length : 0}
                  totalSpend={assetSummaries.reduce((s, a) => s + a.total_spend, 0)}
                  loading={perfLoading}
                />

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  <div className="lg:col-span-2">
                    <AssetPerformanceTable
                      summaries={assetSummaries}
                      loading={perfLoading}
                      onAssetClick={(assetId) => { window.location.href = `/studio/editor?id=${assetId}`; }}
                    />
                  </div>
                  <div>
                    <ChannelBreakdown channels={channelSummaries} loading={perfLoading} />
                  </div>
                </div>

                {assetSummaries.length === 0 && !perfLoading && (
                  <div className="bg-white rounded-xl border border-soft-grey p-10 text-center">
                    <TrendingUp className="w-8 h-8 text-soft-grey mx-auto mb-3" />
                    <h3 className="font-garamond text-lg font-semibold text-ink-black mb-1">No performance data yet</h3>
                    <p className="text-xs text-metadata-grey max-w-sm mx-auto">Once assets are published to connected channels, engagement and revenue data will appear here.</p>
                  </div>
                )}
              </div>
            )}

            {/* ── OVERVIEW ── */}
            {activeTab === "overview" && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
                  <StatCard label="Assets Created" value={totals.assets_created} icon={Image} color="text-ink-black" />
                  <StatCard label="Approved" value={totals.assets_approved} icon={CheckCircle2} color="text-easel-green" />
                  <StatCard label="AI Generations" value={totals.ai_generations} icon={Sparkles} color="text-wk-rust" />
                  <StatCard label="Avg AI Score" value={totals.avg_ai_score != null ? `${totals.avg_ai_score}/10` : "—"} icon={TrendingUp} color="text-wk-sage" />
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  {/* Asset velocity */}
                  <div className="lg:col-span-2 bg-white rounded-xl border border-soft-grey p-5">
                    <div className="flex items-center gap-2 mb-4">
                      <TrendingUp className="w-4 h-4 text-ink-black" />
                      <h2 className="font-garamond text-base font-semibold text-ink-black">Asset Velocity</h2>
                    </div>
                    <ResponsiveChart height={isMobile ? 192 : 256}>
                      {({ width, height }) => (
                        <AreaChart data={dailyChartData} width={width} height={height} margin={{ top: 4, right: 8, bottom: 24, left: 32 }}>
                          <AreaGradient id="createdFill" color="#1a1a1a" />
                          <AreaGradient id="approvedFill" color="#85C441" />
                          <AreaGrid />
                          <AreaAxisX dataKey="label" />
                          <AreaAxisY />
                          <AreaSeries dataKey="assets_created" name="Created" stroke="#1a1a1a" fill="url(#createdFill)" />
                          <AreaSeries dataKey="assets_approved" name="Approved" stroke="#85C441" fill="url(#approvedFill)" />
                        </AreaChart>
                      )}
                    </ResponsiveChart>
                  </div>

                  {/* Quality funnel */}
                  <div className="bg-white rounded-xl border border-soft-grey p-5">
                    <div className="flex items-center gap-2 mb-4">
                      <BarChart className="w-4 h-4 text-ink-black" />
                      <h2 className="font-garamond text-base font-semibold text-ink-black">Quality Funnel</h2>
                    </div>
                    <ResponsiveChart height={isMobile ? 192 : 256}>
                      {({ width, height }) => (
                        <SBarChart data={funnelData} width={width} height={height} layout="horizontal" margin={{ top: 4, right: 16, bottom: 4, left: 70 }}>
                          <BarGrid />
                          <BarAxisYHorizontal dataKey="name" width={70} />
                          <BarSeries dataKey="value" fill="#1a1a1a" barSize={24} radius={4} name="Assets" />
                        </SBarChart>
                      )}
                    </ResponsiveChart>
                    <div className="mt-3 space-y-2">
                      {funnelData.map((f) => (
                        <div key={f.name} className="flex items-center justify-between text-xs font-inter">
                          <div className="flex items-center gap-2">
                            <span className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: f.fill }} />
                            <span className="text-metadata-grey">{f.name}</span>
                          </div>
                          <span className="font-medium text-ink-black">{f.value}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ── PRODUCTION ── */}
            {activeTab === "production" && (
              <div className="space-y-6">
                <div className="bg-white rounded-xl border border-soft-grey p-5">
                  <div className="flex items-center gap-2 mb-4">
                    <Layers className="w-4 h-4 text-ink-black" />
                    <h2 className="font-garamond text-base font-semibold text-ink-black">Daily Production Activity</h2>
                  </div>
                  <ResponsiveChart height={isMobile ? 216 : 288}>
                    {({ width, height }) => (
                      <AreaChart data={dailyChartData} width={width} height={height} margin={{ top: 4, right: 8, bottom: 24, left: 32 }}>
                        <AreaGradient id="prodCreated" color="#1a1a1a" />
                        <AreaGradient id="prodExported" color="#d97706" />
                        <AreaGrid />
                        <AreaAxisX dataKey="label" />
                        <AreaAxisY />
                        <AreaSeries dataKey="assets_created" name="Created" stroke="#1a1a1a" fill="url(#prodCreated)" />
                        <AreaSeries dataKey="assets_exported" name="Exported" stroke="#d97706" fill="url(#prodExported)" />
                        <AreaSeries dataKey="campaigns_created" name="Campaigns" stroke="#0d9488" fill="transparent" />
                      </AreaChart>
                    )}
                  </ResponsiveChart>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="bg-white rounded-xl border border-soft-grey p-5">
                    <div className="flex items-center gap-2 mb-4">
                      <Layers className="w-4 h-4 text-ink-black" />
                      <h2 className="font-garamond text-base font-semibold text-ink-black">Top Templates</h2>
                    </div>
                    {templates.length === 0 ? (
                      <p className="text-xs text-metadata-grey py-8 text-center">No template usage data yet.</p>
                    ) : (
                      <ResponsiveChart height={isMobile ? 192 : 256}>
                        {({ width, height }) => (
                          <SBarChart data={templateChartData} width={width} height={height} layout="horizontal" margin={{ top: 4, right: 16, bottom: 4, left: 100 }}>
                            <BarGrid />
                            <BarAxisYHorizontal dataKey="template_family" width={100} />
                            <BarSeries dataKey="count" fill="#1a1a1a" barSize={24} radius={4} name="Uses" />
                          </SBarChart>
                        )}
                      </ResponsiveChart>
                    )}
                  </div>

                  <div className="bg-white rounded-xl border border-soft-grey p-5">
                    <div className="flex items-center gap-2 mb-4">
                      <TrendingUp className="w-4 h-4 text-ink-black" />
                      <h2 className="font-garamond text-base font-semibold text-ink-black">Campaign Volume</h2>
                    </div>
                    <ResponsiveChart height={isMobile ? 192 : 256}>
                      {({ width, height }) => (
                        <AreaChart data={dailyChartData} width={width} height={height} margin={{ top: 4, right: 8, bottom: 24, left: 32 }}>
                          <AreaGradient id="campFill" color="#85C441" />
                          <AreaGrid />
                          <AreaAxisX dataKey="label" />
                          <AreaAxisY />
                          <AreaSeries dataKey="campaigns_created" name="Campaigns" stroke="#85C441" fill="url(#campFill)" />
                        </AreaChart>
                      )}
                    </ResponsiveChart>
                  </div>
                </div>
              </div>
            )}

            {/* ── TEAM ── */}
            {activeTab === "team" && (
              <div className="space-y-6">
                <div className="bg-white rounded-xl border border-soft-grey p-5">
                  <div className="flex items-center gap-2 mb-4">
                    <Users className="w-4 h-4 text-ink-black" />
                    <h2 className="font-garamond text-base font-semibold text-ink-black">Team Activity</h2>
                  </div>
                  {members.length === 0 ? (
                    <p className="text-xs text-metadata-grey py-8 text-center">No team activity recorded yet.</p>
                  ) : (
                    <div className="overflow-x-auto -mx-5 px-5">
                      <table className="w-full text-left min-w-[480px]">
                        <thead>
                          <tr className="border-b border-soft-grey">
                            <th className="text-[10px] font-inter font-semibold text-metadata-grey uppercase tracking-wider pb-2">Member</th>
                            <th className="text-[10px] font-inter font-semibold text-metadata-grey uppercase tracking-wider pb-2 text-right">Assets Created</th>
                            <th className="text-[10px] font-inter font-semibold text-metadata-grey uppercase tracking-wider pb-2 text-right">Approved</th>
                            <th className="text-[10px] font-inter font-semibold text-metadata-grey uppercase tracking-wider pb-2 text-right">AI Uses</th>
                            <th className="text-[10px] font-inter font-semibold text-metadata-grey uppercase tracking-wider pb-2 text-right">Last Active</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-soft-grey">
                          {members.map((m) => (
                            <tr key={m.user_id}>
                              <td className="py-3">
                                <div className="flex items-center gap-2">
                                  <div className="w-7 h-7 rounded-full bg-paper border border-soft-grey flex items-center justify-center text-[10px] font-semibold text-ink-black font-inter uppercase">
                                    {m.user_id.slice(0, 2)}
                                  </div>
                                  <span className="text-xs font-inter text-ink-black font-medium">{m.user_id.slice(0, 8)}...</span>
                                </div>
                              </td>
                              <td className="py-3 text-right text-xs font-inter text-ink-black">{m.assets_created}</td>
                              <td className="py-3 text-right text-xs font-inter text-ink-black">{m.assets_approved}</td>
                              <td className="py-3 text-right text-xs font-inter text-ink-black">{m.ai_generations}</td>
                              <td className="py-3 text-right text-xs font-inter text-metadata-grey">{timeAgo(m.last_active)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="bg-white rounded-xl border border-soft-grey p-5">
                    <div className="flex items-center gap-2 mb-4">
                      <BarChart className="w-4 h-4 text-ink-black" />
                      <h2 className="font-garamond text-base font-semibold text-ink-black">Assets per Member</h2>
                    </div>
                    {members.length === 0 ? (
                      <p className="text-xs text-metadata-grey py-8 text-center">No data yet.</p>
                    ) : (
                      <ResponsiveChart height={isMobile ? 192 : 256}>
                        {({ width, height }) => (
                          <SBarChart
                            data={members.slice(0, 8).map((m) => ({ ...m, label: m.user_id.slice(0, 6) }))}
                            width={width}
                            height={height}
                            margin={{ top: 4, right: 8, bottom: 24, left: 32 }}
                          >
                            <BarGrid />
                            <BarAxisX dataKey="label" />
                            <BarAxisY />
                            <BarSeries dataKey="assets_created" fill="#1a1a1a" barSize={32} radius={4} name="Assets" />
                          </SBarChart>
                        )}
                      </ResponsiveChart>
                    )}
                  </div>

                  <div className="bg-white rounded-xl border border-soft-grey p-5">
                    <div className="flex items-center gap-2 mb-4">
                      <CheckCircle2 className="w-4 h-4 text-ink-black" />
                      <h2 className="font-garamond text-base font-semibold text-ink-black">Approval Throughput</h2>
                    </div>
                    <ResponsiveChart height={isMobile ? 192 : 256}>
                      {({ width, height }) => (
                        <LineChart data={dailyChartData} width={width} height={height} margin={{ top: 4, right: 8, bottom: 24, left: 32 }}>
                          <LineGrid />
                          <LineAxisX dataKey="label" />
                          <LineAxisY />
                          <LineSeries dataKey="assets_approved" name="Approved" stroke="#85C441" />
                          <LineSeries dataKey="assets_exported" name="Exported" stroke="#1a1a1a" />
                        </LineChart>
                      )}
                    </ResponsiveChart>
                  </div>
                </div>
              </div>
            )}

            {/* ── AI ── */}
            {activeTab === "ai" && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
                  <StatCard label="Generations" value={totals.ai_generations} icon={Sparkles} color="text-wk-rust" />
                  <StatCard label="Analyses" value={totals.ai_analyses} icon={Zap} color="text-wk-sage" />
                  <StatCard label="Avg Score" value={totals.avg_ai_score != null ? `${totals.avg_ai_score}/10` : "—"} icon={TrendingUp} color="text-easel-green" />
                  <StatCard label="Sessions" value={totals.sessions} icon={Users} color="text-wk-sky" />
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="bg-white rounded-xl border border-soft-grey p-5">
                    <div className="flex items-center gap-2 mb-4">
                      <Sparkles className="w-4 h-4 text-ink-black" />
                      <h2 className="font-garamond text-base font-semibold text-ink-black">AI Generation Volume</h2>
                    </div>
                    <ResponsiveChart height={isMobile ? 192 : 256}>
                      {({ width, height }) => (
                        <AreaChart data={dailyChartData} width={width} height={height} margin={{ top: 4, right: 8, bottom: 24, left: 32 }}>
                          <AreaGradient id="aiFill" color="#85C441" />
                          <AreaGrid />
                          <AreaAxisX dataKey="label" />
                          <AreaAxisY />
                          <AreaSeries dataKey="ai_generations" name="Generations" stroke="#85C441" fill="url(#aiFill)" />
                        </AreaChart>
                      )}
                    </ResponsiveChart>
                  </div>

                  <div className="bg-white rounded-xl border border-soft-grey p-5">
                    <div className="flex items-center gap-2 mb-4">
                      <TrendingUp className="w-4 h-4 text-ink-black" />
                      <h2 className="font-garamond text-base font-semibold text-ink-black">Quality Score Trend</h2>
                    </div>
                    {qualityTrend.every((q) => q.avg_score === null) ? (
                      <p className="text-xs text-metadata-grey py-8 text-center">No AI quality scores recorded yet.</p>
                    ) : (
                      <ResponsiveChart height={isMobile ? 192 : 256}>
                        {({ width, height }) => (
                          <LineChart data={qualityTrendChartData} width={width} height={height} margin={{ top: 4, right: 8, bottom: 24, left: 32 }}>
                            <LineGrid />
                            <LineAxisX dataKey="label" />
                            <LineAxisY domain={[0, 10]} />
                            <LineSeries dataKey="avg_score" name="Avg Score" stroke="#d97706" dot />
                          </LineChart>
                        )}
                      </ResponsiveChart>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* ── EXPORTS ── */}
            {activeTab === "exports" && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  <div className="lg:col-span-1 bg-white rounded-xl border border-soft-grey p-5">
                    <div className="flex items-center gap-2 mb-4">
                      <FileOutput className="w-4 h-4 text-ink-black" />
                      <h2 className="font-garamond text-base font-semibold text-ink-black">Format Breakdown</h2>
                    </div>
                    {formats.length === 0 ? (
                      <p className="text-xs text-metadata-grey py-8 text-center">No export data yet.</p>
                    ) : (
                      <>
                        <ResponsiveChart height={isMobile ? 168 : 224}>
                          {({ width, height }) => (
                            <PieChart width={width} height={height}>
                              <PieDonut
                                data={formats.map((f) => ({ name: f.format, value: f.count }))}
                                nameKey="name"
                                dataKey="value"
                                innerRadius={50}
                                outerRadius={80}
                                colors={CHART_COLORS}
                              />
                            </PieChart>
                          )}
                        </ResponsiveChart>
                        <div className="space-y-2 mt-2">
                          {formats.map((f, i) => (
                            <div key={f.format} className="flex items-center justify-between text-xs font-inter">
                              <div className="flex items-center gap-2">
                                <span className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: CHART_COLORS[i % CHART_COLORS.length] }} />
                                <span className="text-metadata-grey uppercase">{f.format}</span>
                              </div>
                              <span className="font-medium text-ink-black">{f.count}</span>
                            </div>
                          ))}
                        </div>
                      </>
                    )}
                  </div>

                  <div className="lg:col-span-2 bg-white rounded-xl border border-soft-grey p-5">
                    <div className="flex items-center gap-2 mb-4">
                      <Download className="w-4 h-4 text-ink-black" />
                      <h2 className="font-garamond text-base font-semibold text-ink-black">Export Volume</h2>
                    </div>
                    <ResponsiveChart height={isMobile ? 192 : 256}>
                      {({ width, height }) => (
                        <AreaChart data={dailyChartData} width={width} height={height} margin={{ top: 4, right: 8, bottom: 24, left: 32 }}>
                          <AreaGradient id="exportFill" color="#d97706" />
                          <AreaGrid />
                          <AreaAxisX dataKey="label" />
                          <AreaAxisY />
                          <AreaSeries dataKey="assets_exported" name="Exports" stroke="#d97706" fill="url(#exportFill)" />
                        </AreaChart>
                      )}
                    </ResponsiveChart>
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}