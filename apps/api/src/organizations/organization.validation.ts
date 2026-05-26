import type { Request, Response, NextFunction } from 'express';

export function validateCreateOrganization(req: Request, res: Response, next: NextFunction) {
  const name = String(req.body?.name ?? '').trim();
  if (!name) return res.status(400).json({ error: 'validation_error', message: 'Organization name is required.' });
  next();
}

export function validateOrganizationId(req: Request, res: Response, next: NextFunction) {
  const id = String(req.params.id ?? '').trim();
  if (!id) return res.status(400).json({ error: 'validation_error', message: 'Organization id is required.' });
  next();
}
