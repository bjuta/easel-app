import { useEffect, useState, useCallback } from 'react';
import { organizationApi } from '@/lib/organizationApi';

export interface AdminOrg {
  id: string;
  name: string;
  slug: string;
}

const ACTIVE_ORG_KEY = 'easel.activeOrganizationId';

export function useAdminOrg() {
  const [org, setOrg] = useState<AdminOrg | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchOrg = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { items } = await organizationApi.list();
      if (!items.length) {
        setOrg(null);
        setLoading(false);
        return;
      }
      const storedId = localStorage.getItem(ACTIVE_ORG_KEY);
      const active = (storedId && items.find((item) => item.id === storedId)) || items[0];
      localStorage.setItem(ACTIVE_ORG_KEY, active.id);
      setOrg(active);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load organizations');
      setOrg(null);
    }
    setLoading(false);
  }, []);

  useEffect(() => { fetchOrg(); }, [fetchOrg]);

  return { org, loading, error, refresh: fetchOrg };
}
