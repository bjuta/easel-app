import { useState, useCallback } from "react";
import { Download, Loader2 } from "lucide-react";
import { easelClient } from "@/lib/easel-api";

interface OrderItem {
  id: number;
  product_name: string;
  quantity: number;
  unit_price: number;
  final_price: number | null;
  subtotal: number | null;
}

interface Order {
  id: number;
  status: string;
  currency: string;
  subtotal_items: number | null;
  shipping_total: number | null;
  tax_total: number | null;
  discount_price: number | null;
  payment_provider: string;
  checkout_session_id: string | null;
  customer_notes: string | null;
  created_at: string;
  updated_at: string;
  order_items: OrderItem[];
  recipient?: {
    name?: string;
    email?: string;
    phone?: string;
    address?: string;
    city?: string;
    state?: string;
    zip?: string;
    country?: string;
  } | null;
}

export default function InvoiceDownloadButton({ order }: { order: Order }) {
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const generatePDF = useCallback(async () => {
    setGenerating(true);
    setError(null);
    try {
      const { data, error: fnError } = await easelClient.invokeFunction<{
        pdfBase64?: string;
        filename?: string;
        error?: string;
      }>("generate-invoice", { order });

      if (fnError) throw fnError;
      if (data?.error) throw new Error(data.error);
      if (!data?.pdfBase64) throw new Error("No PDF returned");

      // Decode base64 and trigger download
      const byteChars = atob(data.pdfBase64);
      const byteNumbers = new Array(byteChars.length);
      for (let i = 0; i < byteChars.length; i++) {
        byteNumbers[i] = byteChars.charCodeAt(i);
      }
      const byteArray = new Uint8Array(byteNumbers);
      const blob = new Blob([byteArray], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);

      const link = document.createElement("a");
      link.href = url;
      link.download = data.filename || `Easel-Invoice-${String(order.id).padStart(6, "0")}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error("Invoice generation failed:", err);
      setError(err instanceof Error ? err.message : "Failed to generate invoice");
    } finally {
      setGenerating(false);
    }
  }, [order]);

  return (
    <div className="flex flex-col items-end gap-1">
      <button
        onClick={generatePDF}
        disabled={generating}
        className="inline-flex items-center gap-1.5 text-[11px] font-inter font-medium text-metadata-grey hover:text-ink-black transition-colors disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
      >
        {generating ? (
          <Loader2 className="w-3 h-3 animate-spin" />
        ) : (
          <Download className="w-3 h-3" />
        )}
        {generating ? "Generating..." : "Invoice"}
      </button>
      {error && (
        <p className="text-[9px] text-red-500 font-inter max-w-[120px] text-right">{error}</p>
      )}
    </div>
  );
}