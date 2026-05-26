import type { CreateOrganizationRequest, CreateOrganizationResponse, Organization, OrganizationListResponse } from '@easel/shared';

export const organizationApi = {
  async list() {
    const res = await fetch('/api/organizations');
    if (!res.ok) throw new Error('list_failed');
    return (await res.json()) as OrganizationListResponse;
  },
  async create(payload: CreateOrganizationRequest) {
    const res = await fetch('/api/organizations', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error(String(data?.message || data?.error || 'create_failed'));
    }
    return (await res.json()) as CreateOrganizationResponse;
  },
  async get(id: string) { const res = await fetch(`/api/organizations/${id}`); if (!res.ok) throw new Error('not_found'); return (await res.json()) as { organization: Organization }; },
  async update(id: string, patch: Partial<Organization>) { const res = await fetch(`/api/organizations/${id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(patch) }); if (!res.ok) throw new Error('update_failed'); return (await res.json()) as { organization: Organization }; },
  async archive(id: string) { const res = await fetch(`/api/organizations/${id}/archive`, { method: 'POST' }); if (!res.ok) throw new Error('archive_failed'); return (await res.json()) as { organization: Organization }; },
};
