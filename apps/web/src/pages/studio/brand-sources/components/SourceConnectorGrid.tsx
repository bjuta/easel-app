import {
  Globe,
  Upload,
  FileSpreadsheet,
  FileText,
  ShoppingBag,
  Folders,
  Share2,
  Code,
  Music,
  CheckCircle2,
  Clock,
  AlertCircle,
  XCircle,
  Loader2,
  Link,
  Plus,
  ChevronRight,
} from "lucide-react";
import type { Connector } from "../types";

const CONNECTOR_DEFS = [
  {
    key: "website",
    title: "Website",
    description: "Scan pages, products, services, and brand signals from any public site.",
    icon: Globe,
    mvp: true,
  },
  {
    key: "upload",
    title: "Files & Brand Docs",
    description: "Upload PDFs, images, CSVs, and brand guideline documents.",
    icon: Upload,
    mvp: true,
  },
  {
    key: "csv",
    title: "CSV / Spreadsheet",
    description: "Import structured product, service, or content data from spreadsheets.",
    icon: FileSpreadsheet,
    mvp: true,
  },
  {
    key: "wordpress",
    title: "WordPress",
    description: "Connect a WordPress site to import posts, pages, media, and taxonomies.",
    icon: FileText,
    mvp: true,
  },
  {
    key: "wakilisha",
    title: "WAKILISHA Registry Adapter",
    description: "Import artists, releases, charts, and guides from the WAKILISHA ecosystem into Easel. One of many optional content connectors.",
    icon: Music,
    mvp: false,
  },
  {
    key: "shopify",
    title: "Shopify",
    description: "Sync products, collections, and store content from Shopify.",
    icon: ShoppingBag,
    mvp: false,
  },
  {
    key: "drive",
    title: "Google Drive",
    description: "Import brand assets and documents from Google Drive folders.",
    icon: Folders,
    mvp: false,
  },
  {
    key: "social",
    title: "Social Profiles",
    description: "Pull posts, bios, and visual assets from social media accounts.",
    icon: Share2,
    mvp: false,
  },
  {
    key: "api",
    title: "API",
    description: "Connect a custom REST or GraphQL API for structured data ingestion.",
    icon: Code,
    mvp: false,
  },
];

const STATUS_ICONS: Record<string, typeof CheckCircle2> = {
  healthy: CheckCircle2,
  syncing: Loader2,
  needs_review: AlertCircle,
  failed: XCircle,
  expired: Clock,
  disconnected: XCircle,
};

const STATUS_LABELS: Record<string, string> = {
  healthy: "Connected",
  syncing: "Syncing",
  needs_review: "Needs review",
  failed: "Failed",
  expired: "Expired",
  disconnected: "Disconnected",
};

const STATUS_STYLES: Record<string, string> = {
  healthy: "bg-emerald-50 text-emerald-700 border-emerald-200",
  syncing: "bg-blue-50 text-blue-700 border-blue-200",
  needs_review: "bg-amber-50 text-amber-700 border-amber-200",
  failed: "bg-red-50 text-red-700 border-red-200",
  expired: "bg-stone-100 text-stone-600 border-stone-200",
  disconnected: "bg-stone-100 text-stone-500 border-stone-200",
};

interface SourceConnectorGridProps {
  connectors: Connector[];
  onConnect: (key: string) => void;
  onManage: (connector: Connector) => void;
}

export default function SourceConnectorGrid({
  connectors,
  onConnect,
  onManage,
}: SourceConnectorGridProps) {
  const connectedKeys = new Set(connectors.map((c) => c.connector_key));

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
      {CONNECTOR_DEFS.map((def) => {
        const Icon = def.icon;
        const isConnected = connectedKeys.has(def.key);
        const connector = connectors.find((c) => c.connector_key === def.key);
        const isMvp = def.mvp;

        return (
          <div
            key={def.key}
            className={`group relative rounded-xl border p-5 transition-all duration-200 ${
              isConnected
                ? "bg-white border-easel-green/30 shadow-sm"
                : isMvp
                ? "bg-white border-soft-grey hover:border-easel-green/40 hover:shadow-sm"
                : "bg-paper border-soft-grey opacity-60"
            }`}
          >
            <div className="flex items-start justify-between mb-3">
              <div
                className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                  isConnected
                    ? "bg-easel-green/10 text-easel-green"
                    : "bg-paper text-metadata-grey"
                }`}
              >
                <Icon className="w-5 h-5" />
              </div>
              {isConnected && connector && (
                <span
                  className={`inline-flex items-center gap-1 text-[10px] font-medium px-2 py-0.5 rounded-full border ${
                    STATUS_STYLES[connector.status] || STATUS_STYLES.healthy
                  }`}
                >
                  {(() => {
                    const SIcon = STATUS_ICONS[connector.status] || CheckCircle2;
                    return <SIcon className="w-3 h-3" />;
                  })()}
                  {STATUS_LABELS[connector.status] || "Connected"}
                </span>
              )}
              {!isConnected && !isMvp && (
                <span className="text-[10px] font-medium text-metadata-grey bg-soft-grey px-2 py-0.5 rounded-full">
                  Coming soon
                </span>
              )}
            </div>

            <h3 className="font-inter text-sm font-semibold text-ink-black mb-1">
              {def.title}
            </h3>
            <p className="text-xs text-metadata-grey font-inter leading-relaxed mb-4 line-clamp-2">
              {def.description}
            </p>

            {isConnected && connector ? (
              <button
                onClick={() => onManage(connector)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-easel-green hover:text-easel-green/80 transition-colors"
              >
                <Link className="w-3.5 h-3.5" />
                Manage
                <ChevronRight className="w-3 h-3" />
              </button>
            ) : isMvp ? (
              <button
                onClick={() => onConnect(def.key)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-black hover:text-easel-green transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                Connect
                <ChevronRight className="w-3 h-3" />
              </button>
            ) : (
              <span className="text-xs text-metadata-grey font-inter">
                Available in a future release
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
}