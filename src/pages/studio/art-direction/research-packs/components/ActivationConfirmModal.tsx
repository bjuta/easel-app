import type { ResearchPack } from "@/lib/easel-api/artDirection";

interface Props {
  pack: ResearchPack | null;
  onClose: () => void;
  onConfirm: () => void;
}

export default function ActivationConfirmModal({ pack, onClose, onConfirm }: Props) {
  if (!pack) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
      <div className="bg-white rounded-xl border border-[#eceae6] shadow-xl max-w-lg w-full p-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 flex items-center justify-center rounded-full bg-emerald-100">
            <i className="ri-shield-check-line text-emerald-600 text-lg" />
          </div>
          <div>
            <h3 className="font-garamond text-xl font-semibold text-[#2a1810]">Activate Research Pack</h3>
            <p className="text-xs text-[#7a7068] font-inter">{pack.name}</p>
          </div>
        </div>

        <div className="mb-5 p-3 rounded-lg bg-amber-50 border border-amber-200">
          <p className="text-xs text-amber-800 font-inter">
            <i className="ri-alert-line mr-1" />
            This will promote approved mapped records into active Easel Art Direction knowledge.
            It will <strong>not</strong> generate brand systems yet.
          </p>
        </div>

        <p className="text-sm text-[#7a7068] font-inter mb-6">
          Once activated, the canonical records will be visible in the Active Knowledge browser.
          You can deactivate this pack at any time without deleting data.
        </p>

        <div className="flex items-center gap-2 justify-end">
          <button
            onClick={onClose}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[#eceae6] text-sm font-inter font-medium text-[#7a7068] hover:bg-[#faf9f7] transition-colors whitespace-nowrap cursor-pointer"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 text-sm font-inter font-medium text-white hover:bg-emerald-700 transition-colors whitespace-nowrap cursor-pointer"
          >
            <i className="ri-shield-check-line text-sm" />
            Activate
          </button>
        </div>
      </div>
    </div>
  );
}