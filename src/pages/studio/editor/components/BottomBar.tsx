import {
  Undo2,
  Redo2,
  Save,
  Copy,
  GitCompare,
  CheckCircle2,
  Download,
  Wand2,
  PackageOpen,
  History,
  Mail,
} from "lucide-react";
import { useBrandConfig } from "@/contexts/BrandConfigContext";
import { useSubscription } from "@/hooks/useSubscription";
import type { EditorState } from "../page";

interface BottomBarProps {
  state: EditorState;
  onSave: () => void;
  onExport: () => void;
  onApprove: () => void;
  onRequestApproval: () => void;
}

export default function BottomBar({ state, onSave, onExport, onApprove, onRequestApproval }: BottomBarProps) {
  const { organizationId } = useBrandConfig();
  const {
    canUseAI,
    canUseVersionHistory,
    canUseApprovalWorkflows,
  } = useSubscription(organizationId);

  return (
    <div className="h-14 bg-white border-t border-soft-grey flex items-center justify-between px-4 shrink-0">
      <div className="flex items-center gap-1">
        <button
          onClick={() => state.undo()}
          className="w-8 h-8 rounded-md flex items-center justify-center text-metadata-grey hover:text-ink-black hover:bg-soft-grey/50 transition-colors"
          title="Undo"
        >
          <Undo2 className="w-4 h-4" />
        </button>
        <button
          onClick={() => state.redo()}
          className="w-8 h-8 rounded-md flex items-center justify-center text-metadata-grey hover:text-ink-black hover:bg-soft-grey/50 transition-colors"
          title="Redo"
        >
          <Redo2 className="w-4 h-4" />
        </button>
        <div className="w-px h-5 bg-soft-grey mx-1" />
        <button
          onClick={() => state.setAssetPackOpen(true)}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-inter font-medium text-metadata-grey hover:text-ink-black hover:bg-soft-grey/50 transition-colors"
        >
          <PackageOpen className="w-3.5 h-3.5" />
          Pack
        </button>
        <button
          onClick={onSave}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-inter font-medium text-metadata-grey hover:text-ink-black hover:bg-soft-grey/50 transition-colors"
        >
          <Save className="w-3.5 h-3.5" />
          Save Draft
        </button>
        <button
          onClick={() => state.duplicate()}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-inter font-medium text-metadata-grey hover:text-ink-black hover:bg-soft-grey/50 transition-colors"
        >
          <Copy className="w-3.5 h-3.5" />
          Duplicate
        </button>
        {canUseVersionHistory && (
          <button
            onClick={() => state.setVersionHistoryOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-inter font-medium text-metadata-grey hover:text-ink-black hover:bg-soft-grey/50 transition-colors"
          >
            <History className="w-3.5 h-3.5" />
            Versions
          </button>
        )}
        <button
          onClick={() => state.compare()}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-inter font-medium text-metadata-grey hover:text-ink-black hover:bg-soft-grey/50 transition-colors"
        >
          <GitCompare className="w-3.5 h-3.5" />
          Compare
        </button>
        {canUseAI && (
          <button
            onClick={() => state.regenerate()}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-inter font-medium text-easel-green hover:bg-easel-green/10 transition-colors"
          >
            <Wand2 className="w-3.5 h-3.5" />
            Regenerate
          </button>
        )}
      </div>

      <div className="flex items-center gap-2">
        <span className={`text-[11px] font-inter font-medium px-2 py-1 rounded-full ${
          state.approvalStatus === "approved"
            ? "bg-easel-green/15 text-easel-green"
            : state.approvalStatus === "exported"
            ? "bg-ink-black text-white"
            : "bg-soft-grey/50 text-metadata-grey"
        }`}>
          {state.approvalStatus === "draft" ? "Draft" : state.approvalStatus}
        </span>
        <button
          onClick={onApprove}
          className="flex items-center gap-1.5 px-4 py-2 rounded-md text-xs font-inter font-medium bg-ink-black text-white hover:bg-soft-black transition-colors"
        >
          <CheckCircle2 className="w-3.5 h-3.5" />
          Approve
        </button>
        {canUseApprovalWorkflows && (
          <button
            onClick={onRequestApproval}
            className="flex items-center gap-1.5 px-4 py-2 rounded-md text-xs font-inter font-medium bg-white border border-soft-grey text-ink-black hover:bg-paper transition-colors"
          >
            <Mail className="w-3.5 h-3.5" />
            Request Review
          </button>
        )}
        <button
          onClick={onExport}
          className="flex items-center gap-1.5 px-4 py-2 rounded-md text-xs font-inter font-medium bg-easel-green text-white hover:opacity-90 transition-opacity"
        >
          <Download className="w-3.5 h-3.5" />
          Export
        </button>
      </div>
    </div>
  );
}