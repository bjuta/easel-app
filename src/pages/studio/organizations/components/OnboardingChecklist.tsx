import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Building2, CheckCircle2, Radio, Sparkles } from "lucide-react";
import { easelClient } from "@/lib/easel-api";
import { OrganizationService } from "@/lib/easel-api";

interface ChecklistItem {
  label: string;
  done: boolean;
  path: string;
  icon: React.ElementType;
}

export default function OnboardingChecklist({
  orgId,
  orgName,
  memberCount,
}: {
  orgId: number;
  orgName: string;
  memberCount: number;
}) {
  const [items, setItems] = useState<ChecklistItem[]>([
    { label: "Create organization", done: true, path: "#", icon: Building2 },
    { label: "Connect source", done: false, path: "/studio/brand-sources", icon: Radio },
    { label: "Build first asset", done: false, path: "/studio/editor", icon: Sparkles },
  ]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function check() {
      setLoading(true);
      const { count: sourceCount } = await easelClient.list<{ id: number }>(
        "studio_connectors",
        { eq: { organization_id: orgId }, limit: 1 }
      );
      const { count: assetCount } = await easelClient.list<{ id: number }>(
        "studio_assets",
        { eq: { organization_id: orgId }, limit: 1 }
      );
      setItems((prev) =>
        prev.map((item) => {
          if (item.label === "Connect source") {
            return { ...item, done: (sourceCount || 0) > 0 };
          }
          if (item.label === "Build first asset") {
            return { ...item, done: (assetCount || 0) > 0 };
          }
          return item;
        })
      );
      setLoading(false);
    }
    check();
  }, [orgId]);

  const doneCount = items.filter((i) => i.done).length;
  const pct = Math.round((doneCount / items.length) * 100);

  if (doneCount === items.length) {
    return null;
  }

  return (
    <div className="mb-6 bg-white rounded-lg border border-soft-grey p-4">
      <div className="flex items-center justify-between mb-3">
        <div>
          <h3 className="font-garamond text-lg font-semibold text-ink-black">{orgName}</h3>
          <p className="text-xs text-metadata-grey font-inter">
            {memberCount} member{memberCount !== 1 ? "s" : ""} · {doneCount} of {items.length} setup steps done
          </p>
        </div>
        <span className="text-sm font-inter font-semibold text-easel-green">{pct}%</span>
      </div>
      <div className="w-full bg-soft-grey rounded-full h-1.5 mb-3">
        <div className="bg-easel-green h-1.5 rounded-full transition-all" style={{ width: `${pct}%` }} />
      </div>
      <div className="space-y-2">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.label}
              to={item.done ? "#" : item.path}
              className={`flex items-center gap-3 p-2 rounded-md transition-colors ${
                item.done ? "opacity-50" : "hover:bg-paper"
              }`}
            >
              <div
                className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 ${
                  item.done ? "bg-easel-green text-white" : "bg-soft-grey/40 text-metadata-grey"
                }`}
              >
                {item.done ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Icon className="w-3 h-3" />}
              </div>
              <span className={`text-xs font-medium font-inter ${item.done ? "line-through text-metadata-grey" : "text-ink-black"}`}>
                {item.label}
              </span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}