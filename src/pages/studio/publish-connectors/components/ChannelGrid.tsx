import { useState } from "react";
import { getChannelMeta, type PublishConnector } from "@/hooks/usePublishConnectors";

const CHANNEL_KEYS = ["shopify", "wordpress", "instagram", "tiktok", "facebook", "linkedin", "webhook"];

interface Props {
  connectors: PublishConnector[];
  onSelect: (key: string) => void;
}

export default function ChannelGrid({ connectors, onSelect }: Props) {
  const connectedKeys = new Set(connectors.map((c) => c.channel_key));

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
      {CHANNEL_KEYS.map((key) => {
        const meta = getChannelMeta(key);
        const isConnected = connectedKeys.has(key);
        const existing = connectors.find((c) => c.channel_key === key);

        return (
          <div
            key={key}
            className={`group relative rounded-xl border p-5 transition-all duration-200 ${
              isConnected
                ? "bg-white border-emerald-200 shadow-sm"
                : "bg-white border-soft-grey hover:border-easel-green/40 hover:shadow-sm"
            }`}
          >
            <div className="flex items-start justify-between mb-3">
              <div
                className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                  isConnected ? "bg-emerald-50" : "bg-paper"
                }`}
              >
                <i className={`${meta.icon} text-lg ${isConnected ? meta.color : "text-metadata-grey"}`} />
              </div>
              {isConnected && (
                <span className="text-[10px] font-medium text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                  Connected
                </span>
              )}
            </div>

            <h3 className="font-inter text-sm font-semibold text-ink-black mb-1">
              {meta.label}
            </h3>
            <p className="text-xs text-metadata-grey font-inter leading-relaxed mb-4">
              {meta.desc}
            </p>

            {isConnected && existing ? (
              <button
                onClick={() => onSelect(key)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-600 hover:text-emerald-700 transition-colors font-inter"
              >
                <i className="ri-settings-3-line" />
                Manage
                <i className="ri-arrow-right-s-line" />
              </button>
            ) : (
              <button
                onClick={() => onSelect(key)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-black hover:text-easel-green transition-colors font-inter"
              >
                <i className="ri-add-line" />
                Connect
                <i className="ri-arrow-right-s-line" />
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
}