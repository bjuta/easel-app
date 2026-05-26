import { Check, MessageSquareQuote, Shield, ShieldAlert, ShieldCheck } from "lucide-react";
import type { SelectedClaim } from "../types";

interface ClaimPickerProps {
  claims: SelectedClaim[];
  onToggle: (id: number) => void;
}

function ClaimStatusBadge({ status }: { status: string }) {
  if (status === "active") {
    return (
      <span className="inline-flex items-center gap-1 text-[10px] font-inter text-emerald-700">
        <ShieldCheck className="w-3 h-3" />
        Active
      </span>
    );
  }
  if (status === "needs_review") {
    return (
      <span className="inline-flex items-center gap-1 text-[10px] font-inter text-amber-700">
        <ShieldAlert className="w-3 h-3" />
        Needs review
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-[10px] font-inter text-metadata-grey">
      <Shield className="w-3 h-3" />
      {status}
    </span>
  );
}

export default function ClaimPicker({ claims, onToggle }: ClaimPickerProps) {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="font-inter text-sm font-semibold text-metadata-grey uppercase tracking-wider">
          Select Claims
        </h2>
        <span className="text-xs text-metadata-grey font-inter">
          {claims.filter((c) => c.selected).length} of {claims.length} selected
        </span>
      </div>

      <p className="text-xs text-metadata-grey font-inter leading-relaxed max-w-2xl">
        Choose proof points and factual claims extracted from your sources. These power trust-building copy,
        social proof, and CTA justification in generated assets. Higher confidence = more reliable.
      </p>

      <div className="space-y-2">
        {claims.map((claim) => (
          <button
            key={claim.id}
            onClick={() => onToggle(claim.id)}
            className={`w-full text-left p-4 rounded-xl border transition-all cursor-pointer flex items-start gap-3 ${
              claim.selected
                ? "border-easel-green bg-easel-green/5"
                : "border-soft-grey bg-white hover:border-ink-black/20"
            }`}
          >
            {/* Checkbox */}
            <div
              className={`mt-0.5 w-5 h-5 rounded-full border flex items-center justify-center shrink-0 transition-colors ${
                claim.selected
                  ? "bg-easel-green border-easel-green"
                  : "border-soft-grey bg-white"
              }`}
            >
              {claim.selected && <Check className="w-3 h-3 text-white" />}
            </div>

            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-ink-black font-inter leading-relaxed">
                {claim.claim_text}
              </p>
              <div className="flex items-center gap-3 mt-2 flex-wrap">
                <span className="text-[10px] font-inter text-metadata-grey">
                  Source: {claim.evidence}
                </span>
                <ClaimStatusBadge status={claim.status} />
                <span
                  className={`text-[10px] font-inter ${
                    claim.freshness === "current" ? "text-emerald-600" : "text-amber-600"
                  }`}
                >
                  {claim.freshness}
                </span>
              </div>
              <div className="mt-2 flex items-center gap-2">
                <div className="flex-1 h-1 bg-soft-grey rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${
                      claim.confidence >= 90
                        ? "bg-emerald-500"
                        : claim.confidence >= 70
                        ? "bg-easel-green"
                        : "bg-amber-500"
                    }`}
                    style={{ width: `${claim.confidence}%` }}
                  />
                </div>
                <span className="text-[10px] font-inter text-metadata-grey w-7 text-right">
                  {claim.confidence}%
                </span>
              </div>
            </div>
          </button>
        ))}
      </div>

      {claims.length === 0 && (
        <div className="text-center py-12 bg-white rounded-xl border border-soft-grey">
          <MessageSquareQuote className="w-8 h-8 text-soft-grey mx-auto mb-3" />
          <p className="text-sm text-metadata-grey font-inter">No claims found in connected sources.</p>
          <p className="text-xs text-metadata-grey/60 font-inter mt-1">
            Connect your website or review platform to extract proof points.
          </p>
        </div>
      )}
    </div>
  );
}