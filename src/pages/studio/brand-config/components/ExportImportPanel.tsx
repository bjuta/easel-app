import { useState, useRef } from "react";
import {
  Download,
  Upload,
  FileJson,
  CheckCircle2,
  AlertCircle,
  Loader2,
} from "lucide-react";
import { BrandRulebookExport } from "@/types/brandRulebook";

interface ExportImportPanelProps {
  onExport: () => Promise<BrandRulebookExport | null>;
  onImport: (data: BrandRulebookExport) => Promise<boolean>;
}

export default function ExportImportPanel({
  onExport,
  onImport,
}: ExportImportPanelProps) {
  const [status, setStatus] = useState<
    "idle" | "exporting" | "exported" | "importing" | "imported" | "error"
  >("idle");
  const [message, setMessage] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  async function handleExport() {
    setStatus("exporting");
    setMessage("");

    const data = await onExport();

    if (!data) {
      setStatus("error");
      setMessage("No organization selected. Cannot export.");
      return;
    }

    // Trigger download
    const blob = new Blob([JSON.stringify(data, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const brandName =
      data.easel_brand_rulebook?.rulebook?.brand_name || "brand";
    a.href = url;
    a.download = `${brandName.toLowerCase().replace(/\s+/g, "-")}-rulebook.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    setStatus("exported");
    setMessage("Rulebook exported and downloaded.");
    setTimeout(() => {
      setStatus("idle");
      setMessage("");
    }, 3000);
  }

  function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setStatus("importing");
    setMessage("");

    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const text = event.target?.result as string;
        const parsed = JSON.parse(text) as BrandRulebookExport;

        // Validate structure
        if (!parsed.easel_brand_rulebook) {
          throw new Error("Invalid file format — missing easel_brand_rulebook wrapper.");
        }
        if (parsed.easel_brand_rulebook.format_version !== "1.0.0") {
          throw new Error(
            `Unsupported format version: ${parsed.easel_brand_rulebook.format_version}`
          );
        }

        const success = await onImport(parsed);

        if (success) {
          setStatus("imported");
          setMessage("Rulebook imported successfully! Brand identity and DNA have been updated.");
        } else {
          setStatus("error");
          setMessage("Import failed — check the file format and try again.");
        }
      } catch (err) {
        setStatus("error");
        setMessage(
          err instanceof Error
            ? err.message
            : "Failed to parse import file. Ensure it is a valid EASEL rulebook JSON."
        );
      }

      // Reset file input
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }

      setTimeout(() => {
        setStatus("idle");
        setMessage("");
      }, 4000);
    };

    reader.onerror = () => {
      setStatus("error");
      setMessage("Failed to read file.");
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    };

    reader.readAsText(file);
  }

  return (
    <section className="bg-white rounded-lg border border-soft-grey p-6">
      <div className="flex items-center gap-2 mb-5">
        <div className="w-8 h-8 rounded-md bg-paper flex items-center justify-center">
          <FileJson className="w-4 h-4 text-ink-black" />
        </div>
        <h2 className="font-inter text-sm font-semibold text-ink-black uppercase tracking-wider">
          Export / Import
        </h2>
      </div>

      <p className="text-sm text-metadata-grey font-inter mb-5">
        Export your complete brand identity and DNA as a portable JSON file.
        Import a previously exported rulebook to restore or transfer a brand
        configuration.
      </p>

      <div className="flex flex-col sm:flex-row gap-3">
        <button
          onClick={handleExport}
          disabled={status === "exporting" || status === "importing"}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-ink-black text-white rounded-lg text-sm font-inter font-medium hover:bg-soft-black transition-colors disabled:opacity-50 whitespace-nowrap"
        >
          {status === "exporting" ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Download className="w-4 h-4" />
          )}
          {status === "exporting" ? "Exporting..." : "Export Rulebook"}
        </button>

        <button
          onClick={() => fileInputRef.current?.click()}
          disabled={status === "exporting" || status === "importing"}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-white border border-soft-grey text-ink-black rounded-lg text-sm font-inter font-medium hover:bg-paper transition-colors disabled:opacity-50 whitespace-nowrap"
        >
          {status === "importing" ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Upload className="w-4 h-4" />
          )}
          {status === "importing" ? "Importing..." : "Import Rulebook"}
        </button>

        <input
          ref={fileInputRef}
          type="file"
          accept=".json,application/json"
          onChange={handleFileSelect}
          className="hidden"
        />
      </div>

      {message && (
        <div
          className={`mt-4 p-3 rounded-lg flex items-start gap-2 ${
            status === "error"
              ? "bg-red-50 border border-red-200"
              : status === "imported" || status === "exported"
                ? "bg-green-50 border border-green-200"
                : "bg-amber-50 border border-amber-200"
          }`}
        >
          {status === "error" ? (
            <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-green-600 shrink-0 mt-0.5" />
          )}
          <p
            className={`text-xs font-inter ${
              status === "error" ? "text-red-700" : "text-green-700"
            }`}
          >
            {message}
          </p>
        </div>
      )}

      <div className="mt-4 p-3 rounded-lg bg-paper border border-soft-grey">
        <p className="text-[11px] text-metadata-grey font-inter leading-relaxed">
          The export format includes both your brand visual identity (colors,
          fonts, logos) and your brand DNA (voice, audience, content pillars,
          positioning). It can be imported into any EASEL workspace or the
          main Easel product.
        </p>
      </div>
    </section>
  );
}