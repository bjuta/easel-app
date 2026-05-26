import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { PDFDocument, rgb, StandardFonts } from "https://esm.sh/pdf-lib@1.17.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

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

function formatCurrency(amount: number | null, currency = "USD"): string {
  if (amount == null) return "$0.00";
  return new Intl.NumberFormat("en-US", { style: "currency", currency }).format(amount);
}

function orderTotal(order: Order): number {
  const subtotal = order.subtotal_items ?? 0;
  const shipping = order.shipping_total ?? 0;
  const tax = order.tax_total ?? 0;
  const discount = order.discount_price ?? 0;
  return Math.max(0, subtotal + shipping + tax - discount);
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const body = await req.json();
    const order = body.order as Order;

    if (!order || !order.id) {
      return new Response(JSON.stringify({ error: "Order data required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const pdfDoc = await PDFDocument.create();
    const page = pdfDoc.addPage([612, 792]);
    const { width, height } = page.getSize();
    const margin = 50;
    let y = height - margin;

    const boldFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
    const regularFont = await pdfDoc.embedFont(StandardFonts.Helvetica);

    const dark = rgb(0.1, 0.1, 0.1);
    const mid = rgb(0.35, 0.35, 0.35);
    const light = rgb(0.55, 0.55, 0.55);
    const lineColor = rgb(0.85, 0.85, 0.85);
    const green = rgb(0.32, 0.76, 0.25);

    page.drawText("Easel", { x: margin, y, size: 24, font: boldFont, color: dark });
    page.drawText("Invoice", { x: width - margin, y: y - 2, size: 12, font: regularFont, color: light });
    y -= 28;

    page.drawText(`Order #${String(order.id).padStart(6, "0")}`, {
      x: width - margin, y, size: 10, font: regularFont, color: light, align: "right",
    });
    y -= 14;
    page.drawText(new Date(order.created_at).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" }), {
      x: width - margin, y, size: 9, font: regularFont, color: light, align: "right",
    });
    y -= 36;

    const recipient = order.recipient || {};
    page.drawText("Billed To", { x: margin, y, size: 11, font: boldFont, color: dark });
    y -= 16;

    const lines = [
      recipient.name || "Customer",
      recipient.email || "",
      recipient.phone || "",
      [recipient.address, recipient.city, recipient.state, recipient.zip].filter(Boolean).join(", ") || "",
      recipient.country || "",
    ].filter(Boolean);

    for (const line of lines) {
      page.drawText(line, { x: margin, y, size: 10, font: regularFont, color: mid });
      y -= 14;
    }
    y -= 18;

    const colX = {
      item: margin,
      qty: width - margin - 180,
      unit: width - margin - 120,
      total: width - margin - 50,
    };

    page.drawText("Item", { x: colX.item, y, size: 10, font: boldFont, color: dark });
    page.drawText("Qty", { x: colX.qty, y, size: 10, font: boldFont, color: dark });
    page.drawText("Unit", { x: colX.unit, y, size: 10, font: boldFont, color: dark });
    page.drawText("Total", { x: colX.total, y, size: 10, font: boldFont, color: dark });
    y -= 4;
    page.drawLine({ start: { x: margin, y }, end: { x: width - margin, y }, thickness: 1, color: lineColor });
    y -= 16;

    const items = order.order_items || [];
    for (const item of items) {
      const unitPrice = item.final_price ?? item.unit_price;
      const total = item.subtotal ?? unitPrice * item.quantity;

      page.drawText(item.product_name, { x: colX.item, y, size: 10, font: regularFont, color: mid });
      page.drawText(String(item.quantity), { x: colX.qty + 10, y, size: 10, font: regularFont, color: mid });
      page.drawText(formatCurrency(unitPrice, order.currency), { x: colX.unit, y, size: 10, font: regularFont, color: mid });
      page.drawText(formatCurrency(total, order.currency), { x: colX.total, y, size: 10, font: regularFont, color: mid });
      y -= 16;
    }

    y -= 8;
    page.drawLine({ start: { x: margin, y }, end: { x: width - margin, y }, thickness: 1, color: lineColor });
    y -= 20;

    const labelX = width - margin - 160;
    const valueX = width - margin;

    const drawTotalLine = (label: string, value: string, isBold = false, color = dark) => {
      page.drawText(label, { x: labelX, y, size: 10, font: isBold ? boldFont : regularFont, color });
      page.drawText(value, { x: valueX, y, size: 10, font: isBold ? boldFont : regularFont, color, align: "right" });
      y -= 16;
    };

    drawTotalLine("Subtotal", formatCurrency(order.subtotal_items, order.currency));
    if ((order.shipping_total ?? 0) > 0) drawTotalLine("Shipping", formatCurrency(order.shipping_total, order.currency));
    if ((order.tax_total ?? 0) > 0) drawTotalLine("Tax", formatCurrency(order.tax_total, order.currency));
    if ((order.discount_price ?? 0) > 0) drawTotalLine("Discount", `-${formatCurrency(order.discount_price, order.currency)}`, false, green);
    y -= 4;
    page.drawLine({ start: { x: labelX - 20, y: y + 8 }, end: { x: valueX, y: y + 8 }, thickness: 1, color: lineColor });
    drawTotalLine("Total", formatCurrency(orderTotal(order), order.currency), true);

    y -= 16;
    page.drawText(`Payment method: ${order.payment_provider}`, { x: margin, y, size: 9, font: regularFont, color: light });
    y -= 14;
    page.drawText(`Status: ${order.status.replace(/_/g, " ")}`, { x: margin, y, size: 9, font: regularFont, color: light });
    if (order.checkout_session_id) {
      y -= 14;
      page.drawText(`Transaction: ${order.checkout_session_id}`, { x: margin, y, size: 9, font: regularFont, color: light });
    }

    const footerY = margin;
    page.drawText("Thank you for choosing Easel.", { x: margin, y: footerY, size: 9, font: regularFont, color: light });
    page.drawText("support@easel.design", { x: width - margin, y: footerY, size: 9, font: regularFont, color: light, align: "right" });

    const pdfBytes = await pdfDoc.save();
    const base64 = btoa(String.fromCharCode(...pdfBytes));

    return new Response(
      JSON.stringify({ pdfBase64: base64, filename: `Easel-Invoice-${String(order.id).padStart(6, "0")}.pdf` }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return new Response(JSON.stringify({ error: msg }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});