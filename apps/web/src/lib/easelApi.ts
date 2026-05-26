export interface ApiErrorDetails {
  status: number;
  message: string;
}

async function apiRequest<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    ...init,
    cache: "no-store",
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "no-cache",
      Pragma: "no-cache",
      ...(init?.headers || {}),
    },
  });

  const text = await res.text();
  const payload = text ? JSON.parse(text) : null;

  if (!res.ok) {
    const message = payload?.error?.message || payload?.message || res.statusText || "Request failed";
    const err = new Error(`${res.status} ${message}`) as Error & ApiErrorDetails;
    (err as Error & ApiErrorDetails).status = res.status;
    (err as Error & ApiErrorDetails).message = message;
    throw err;
  }

  return payload as T;
}

export const easelApi = {
  createSpecimenBatch: (body: { organization_id: number; batch: string; school?: string }) => {
    if (import.meta.env.DEV) console.info("[Easel API] creating specimen batch", body);
    return apiRequest<{ batch: { id: string } }>("/api/specimen-batches", { method: "POST", body: JSON.stringify(body) });
  },
  runSpecimenBatch: (id: string) => {
    if (import.meta.env.DEV) console.info("[Easel API] running specimen batch", { id });
    return apiRequest<{ ok: boolean }>(`/api/specimen-batches/${id}/run`, { method: "POST" });
  },
  getSpecimenBatchJobs: (id: string) => {
    if (import.meta.env.DEV) console.info("[Easel API] polling job", { id });
    return apiRequest<{ items: Array<{ id: string; status: string; progress?: number; message?: string; result?: { queued?: number; skipped_duplicates?: number; rejected?: number; weak?: string[]; superseded?: number } }> }>(`/api/specimen-batches/${id}/jobs?t=${Date.now()}`);
  },
  getSpecimens: (query = "") => {
    if (import.meta.env.DEV) console.info("[Easel API] loading specimens");
    const qs = query ? `?${query}` : "";
    return apiRequest<{ items: any[]; total?: number }>(`/api/specimens${qs}`);
  },
  approveSpecimen: (id: string, note?: string) => {
    if (import.meta.env.DEV) console.info("[Easel API] approve specimen", { id });
    return apiRequest(`/api/specimens/${id}/approve`, { method: "POST", body: JSON.stringify({ note }) });
  },
  rejectSpecimen: (id: string, reason: string) => {
    if (import.meta.env.DEV) console.info("[Easel API] reject specimen", { id });
    return apiRequest(`/api/specimens/${id}/reject`, { method: "POST", body: JSON.stringify({ reason }) });
  },
  dedupeSpecimens: () => apiRequest<{ duplicate_groups: number; rows_superseded: number; rows_kept: number }>("/api/specimens/dedupe", { method: "POST" }),
  getTemplates: () => apiRequest<{ items: any[] }>("/api/templates"),
  reseedTemplates: () => apiRequest<{ ok: boolean }>("/api/templates/reseed", { method: "POST" }),
};
