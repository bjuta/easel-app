import type { ResearchPack } from "@/lib/easel-api/artDirection";

interface Props {
  pack: ResearchPack | null;
  onClose: () => void;
  onConfirm: () => void;
}

export default function DeactivationConfirmModal({ pack, onClose, onConfirm }: Props) {
  if (!pack) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
      <div className="bg-white rounded-xl border border-[#eceae6] shadow-xl max-w-lg w-full p-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 flex items-center justify-center rounded-full bg-red-100">
            <i className="ri-shield-flash-line text-red-600 text-lg" />
          </div>
          <div>
            <h3 className="font-garamond text-xl font-semibold text-[#2a1810]">Deactivate Research Pack</h3>
            <p className="text-xs text-[#7a7068] font-inter">{pack.name}</p>
          </div>
        </div>

        <div className="mb-5 p-3 rounded-lg bg-amber-50 border border-amber-200">
          <p className="text-xs text-amber-800 font-inter">
            <i className="ri-information-line mr-1" />
            This will mark all active canonical records from this pack as <strong>archived</strong>.
            No data will be deleted. You can reactivate this pack later.
          </p>
        </div>

        <p className="text-sm text-[#7a7068] font-inter mb-6">
          After deactivation, the pack will return to "approved" status. The records will no longer be visible in the Active Knowledge browser.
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
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-red-600 text-sm font-inter font-medium text-white hover:bg-red-700 transition-colors whitespace-nowrap cursor-pointer"
          >
            <i className="ri-shield-flash-line text-sm" />
            Deactivate
          </button>
        </div>
      </div>
    </div>
  );
}