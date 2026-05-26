import type { Express } from 'express';
import { createOrganizationStore } from './organization.store';
import { validateCreateOrganization, validateOrganizationId } from './organization.validation';

export function registerOrganizationRoutes(app: Express, repoRoot: string) {
  const store = createOrganizationStore(repoRoot);

  app.get('/api/organizations', (_req, res) => {
    res.json({ items: store.list() });
  });

  app.post('/api/organizations', validateCreateOrganization, (req, res) => {
    try {
      const organization = store.create({ name: String(req.body.name), slug: req.body.slug ? String(req.body.slug) : undefined });
      res.status(201).json({ organization });
    } catch (error) {
      if (error instanceof Error && error.message === 'duplicate_slug') {
        return res.status(409).json({ error: 'duplicate_slug', message: 'An organization with this slug already exists.' });
      }
      return res.status(500).json({ error: 'create_failed', message: 'Failed to create organization.' });
    }
  });

  app.get('/api/organizations/:id', validateOrganizationId, (req, res) => {
    const organization = store.get(req.params.id);
    if (!organization) return res.status(404).json({ error: 'organization_not_found' });
    res.json({ organization });
  });

  app.patch('/api/organizations/:id', validateOrganizationId, (req, res) => {
    const organization = store.update(req.params.id, req.body ?? {});
    if (!organization) return res.status(404).json({ error: 'organization_not_found' });
    res.json({ organization });
  });

  app.post('/api/organizations/:id/archive', validateOrganizationId, (req, res) => {
    const organization = store.update(req.params.id, { status: 'archived' });
    if (!organization) return res.status(404).json({ error: 'organization_not_found' });
    res.json({ organization });
  });
}
