import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { useAuthGuard } from "@/hooks/useAuthGuard";
import { ArtDirectionService } from "@/lib/easel-api";
import type { KnowledgeItem } from "@/lib/easel-api/artDirection";

// ─── Config ──────────────────────────────────────────────────

const tabs = [
  { key: "reference_schools", label: "Reference Schools", icon: "ri-school-line", color: "text-indigo-600" },
  { key: "surface_systems", label: "Surface Systems", icon: "ri-layout-line", color: "text-cyan-600" },
  { key: "taxonomies", label: "Taxonomies", icon: "ri-node-tree", color: "text-teal-600" },
  { key: "specimens", label: "Specimens", icon: "ri-file-code-line", color: "text-rose-600" },
  { key: "constitutions", label: "Constitutions", icon: "ri-book-2-line", color: "text-emerald-600" },
  { key: "schemas", label: "Schemas", icon: "ri-brackets-line", color: "text-violet-600" },
  { key: "examples", label: "Examples", icon: "ri-image-line", color: "text-pink-600" },
] as const;

const statusConfig: Record<string, { label: string; color: string }> = {
  active: { label: "Active", color: "bg-emerald-100 text-emerald-800" },
  inactive: { label: "Inactive", color: "bg-gray-100 text-gray-800" },
  archived: { label: "Archived", color: "bg-amber-100 text-amber-800" },
};

// ─── Page ─────────────────────────────────────────────────────

export default function ArtDirectionKnowledgePage() {
  const { organizationId } = useAuthGuard();
  const [activeTab, setActiveTab] = useState<string>("reference_schools");
  const [items, setItems] = useState<KnowledgeItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedItem, setSelectedItem] = useState<KnowledgeItem | null>(null);

  useEffect(() => {
    async function load() {
      if (!organizationId) return;
      setLoading(true);
      setError(null);
      setItems([]);

      let result: { data: KnowledgeItem[]; error: string | null } = { data: [], error: null };

      switch (activeTab) {
        case "reference_schools":
          result = await ArtDirectionService.getKnowledgeReferenceSchools(organizationId);
          break;
        case "surface_systems":
          result = await ArtDirectionService.getKnowledgeSurfaceSystems(organizationId);
          break;
        case "taxonomies":
          result = await ArtDirectionService.getKnowledgeTaxonomies(organizationId);
          break;
        case "specimens":
          result = await ArtDirectionService.getKnowledgeSpecimens(organizationId);
          break;
        case "constitutions":
          result = await ArtDirectionService.getKnowledgeConstitutions(organizationId);
          break;
        case "schemas":
          result = await ArtDirectionService.getKnowledgeSchemas(organizationId);
          break;
        case "examples":
          result = await ArtDirectionService.getKnowledgeExamples(organizationId);
          break;
      }

      if (result.error) setError(result.error);
      else setItems(result.data || []);
      setLoading(false);
    }
    load();
  }, [activeTab, organizationId]);

  const activeCount = items.filter((i) => i.status === "active").length;
  const archivedCount = items.filter((i) => i.status === "archived").length;

  return (
    <div className="min-h-screen bg-paper font-inter">
      <main className="max-w-6xl mx-auto px-4 md:px-6 py-8">
        {/* Header */}
        <div className="mb-8">
          <Link
            to="/studio/art-direction"
            className="inline-flex items-center gap-1.5 text-xs text-[#7a7068] hover:text-[#2a1810] transition-colors mb-4 font-inter"
          >
            <i className="ri-arrow-left-s-line text-sm" />
            Back to Art Direction
          </Link>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <div className="w-8 h-8 flex items-center justify-center rounded-md bg-[#2a1810]">
                  <i className="ri-book-open-line text-white text-sm" />
                </div>
                <h1 className="font-garamond text-3xl font-semibold text-[#2a1810]">Active Knowledge</h1>
              </div>
              <p className="text-sm text-[#7a7068]">
                Browse canonical engine records created from approved research packs.
                <span className="text-[#c45d3a] ml-1 font-medium">{activeCount} active</span>
                {archivedCount > 0 && <span className="text-[#7a7068] ml-1">· {archivedCount} archived</span>}
              </p>
            </div>
            <Link
              to="/studio/art-direction/research-packs"
              className="inline-flex items-center gap-2 px-4 py-2.5 border border-[#eceae6] rounded-lg text-sm font-inter font-medium text-[#2a1810] hover:bg-[#faf9f7] transition-colors whitespace-nowrap"
            >
              <i className="ri-box-3-line text-sm" />
              Research Packs
            </Link>
          </div>
        </div>

        {error && (
          <div className="mb-6 p-4 rounded-lg bg-red-50 border border-red-200 flex items-start gap-3">
            <i className="ri-error-warning-line text-red-500 shrink-0 mt-0.5" />
            <p className="text-sm text-red-700 font-inter">{error}</p>
          </div>
        )}

        {/* Info banner */}
        <div className="mb-5 p-3 rounded-lg bg-[#faf9f7] border border-[#eceae6] flex items-start gap-2.5">
          <i className="ri-information-line text-[#c45d3a] shrink-0 mt-0.5" />
          <p className="text-xs text-[#7a7068] font-inter">
            These records are activated canonical knowledge. They are <strong className="text-[#2a1810]">not</strong> yet connected to brand system generation.
            They will become available to the generation engine in a future patch.
          </p>
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap gap-1 mb-6 p-1 bg-[#faf9f7] rounded-lg border border-[#eceae6] w-fit">
          {tabs.map((tab) => {
            const isActive = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-md text-xs font-inter font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  isActive
                    ? "bg-white text-[#2a1810] shadow-sm border border-[#eceae6]"
                    : "text-[#7a7068] hover:text-[#2a1810]"
                }`}
              >
                <i className={`${tab.icon} text-sm ${isActive ? tab.color : ""}`} />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Loading */}
        {loading && (
          <div className="flex items-center justify-center py-16">
            <i className="ri-loader-4-line text-[#c45d3a] text-2xl animate-spin" />
          </div>
        )}

        {/* Empty state */}
        {!loading && items.length === 0 && (
          <div className="text-center py-16">
            <i className="ri-book-open-line text-[#7a7068] text-4xl block mb-3" />
            <h3 className="font-garamond text-xl font-semibold text-[#2a1810] mb-2">No active knowledge yet</h3>
            <p className="text-sm text-[#7a7068] max-w-md mx-auto mb-6">
              Activate a research pack to populate this section with canonical engine records.
            </p>
            <Link
              to="/studio/art-direction/research-packs"
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#2a1810] text-white rounded-lg text-sm font-inter font-medium hover:bg-[#1e1814] transition-colors whitespace-nowrap"
            >
              <i className="ri-box-3-line text-sm" />
              Go to Research Packs
            </Link>
          </div>
        )}

        {/* Knowledge list */}
        {!loading && items.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {items.map((item) => {
              const status = statusConfig[item.status] || statusConfig.active;
              const tab = tabs.find((t) => t.key === activeTab);
              return (
                <div
                  key={item.id}
                  onClick={() => setSelectedItem(item)}
                  className="bg-white rounded-lg border border-[#eceae6] p-4 hover:border-[#c45d3a]/40 transition-colors cursor-pointer"
                >
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <i className={`${tab?.icon || "ri-file-text-line"} text-[#2a1810] text-sm`} />
                      <h3 className="font-inter font-semibold text-[#2a1810] text-sm truncate">{item.name || item.key}</h3>
                    </div>
                    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-inter font-medium shrink-0 ${status.color}`}>
                      {status.label}
                    </span>
                  </div>
                  <p className="text-[10px] text-[#7a7068] font-inter font-mono mb-1">{item.key}</p>
                  <p className="text-[10px] text-[#7a7068] font-inter mb-2">v{item.version}</p>
                  {item.activatedAt && (
                    <p className="text-[10px] text-[#7a7068] font-inter">
                      Activated {new Date(item.activatedAt).toLocaleDateString()}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* Detail drawer */}
      {selectedItem && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div className="absolute inset-0 bg-black/40" onClick={() => setSelectedItem(null)} />
          <div className="relative w-full max-w-lg bg-white h-full overflow-y-auto border-l border-[#eceae6] shadow-xl">
            <div className="p-6">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-2">
                  <i className={`${tabs.find((t) => t.key === activeTab)?.icon || "ri-file-text-line"} text-[#2a1810] text-lg`} />
                  <h3 className="font-garamond text-xl font-semibold text-[#2a1810]">{selectedItem.name || selectedItem.key}</h3>
                </div>
                <button
                  onClick={() => setSelectedItem(null)}
                  className="w-8 h-8 flex items-center justify-center rounded-md border border-[#eceae6] text-[#7a7068] hover:text-[#2a1810] hover:bg-[#faf9f7] transition-colors cursor-pointer"
                >
                  <i className="ri-close-line text-sm" />
                </button>
              </div>

              <div className="space-y-4">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-inter font-medium ${statusConfig[selectedItem.status]?.color || "bg-gray-100 text-gray-800"}`}>
                    {statusConfig[selectedItem.status]?.label || selectedItem.status}
                  </span>
                  <span className="text-[10px] text-[#7a7068] font-inter">v{selectedItem.version}</span>
                  <span className="text-[10px] text-[#7a7068] font-inter font-mono">{selectedItem.key}</span>
                </div>

                <div className="p-3 rounded-lg bg-[#faf9f7] border border-[#eceae6] space-y-1">
                  <p className="text-xs text-[#7a7068] font-inter">
                    <span className="font-medium text-[#2a1810]">Source Pack:</span> {selectedItem.researchPackId.slice(0, 8)}…
                  </p>
                  {selectedItem.activatedAt && (
                    <p className="text-xs text-[#7a7068] font-inter">
                      <span className="font-medium text-[#2a1810]">Activated:</span>{" "}
                      {new Date(selectedItem.activatedAt).toLocaleString()}
                    </p>
                  )}
                  {selectedItem.activatedByUserId && (
                    <p className="text-xs text-[#7a7068] font-inter">
                      <span className="font-medium text-[#2a1810]">By:</span> {selectedItem.activatedByUserId.slice(0, 8)}…
                    </p>
                  )}
                  {selectedItem.payloadChecksum && (
                    <p className="text-xs text-[#7a7068] font-inter font-mono">
                      <span className="font-medium text-[#2a1810]">Checksum:</span> {selectedItem.payloadChecksum.slice(0, 16)}…
                    </p>
                  )}
                </div>

                {/* Payload preview */}
                <div>
                  <h4 className="text-xs font-semibold text-[#2a1810] font-inter mb-2">Payload Preview</h4>
                  <pre className="bg-[#1e1814] text-[#eceae6] rounded-lg p-3 text-[11px] font-mono overflow-x-auto max-h-80 overflow-y-auto">
                    {JSON.stringify(selectedItem.payloadJson, null, 2)}
                  </pre>
                </div>

                {/* Provenance */}
                <div>
                  <h4 className="text-xs font-semibold text-[#2a1810] font-inter mb-2">Provenance</h4>
                  <pre className="bg-[#faf9f7] text-[#2a1810] rounded-lg p-3 text-[11px] font-mono overflow-x-auto max-h-48 overflow-y-auto border border-[#eceae6]">
                    {JSON.stringify(selectedItem.provenanceJson, null, 2)}
                  </pre>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}