export type Organization = {
  id: string;
  name: string;
  slug: string;
  status: 'active' | 'archived';
  created_at: string;
  updated_at: string;
  metadata?: Record<string, unknown>;
};

export type CreateOrganizationRequest = {
  name: string;
  slug?: string;
};

export type CreateOrganizationResponse = {
  organization: Organization;
};

export type OrganizationListResponse = {
  items: Organization[];
};
