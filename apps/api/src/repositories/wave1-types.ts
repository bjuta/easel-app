export type Status = 'active' | 'inactive' | 'archived';
export type Organization = { id: string; name: string; slug?: string; plan?: string; status?: Status; createdAt: string; updatedAt: string; metadata?: Record<string, unknown> };
export type Brand = { id: string; organizationId: string; name: string; slug?: string; description?: string; logoUrl?: string; colors?: unknown; typography?: unknown; voice?: unknown; status?: 'active' | 'draft' | 'archived'; metadata?: Record<string, unknown>; createdAt: string; updatedAt: string };
export type BasicEntity = { id: string; organizationId?: string; createdAt: string; updatedAt: string; [k: string]: unknown };
