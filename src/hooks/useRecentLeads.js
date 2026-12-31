import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';

/** Newest leads in the shared pool. One request, shared by every dashboard widget that needs them. */
export function useRecentLeads({ limit = 200, enabled = true } = {}) {
  return useQuery({
    queryKey: ['recent_leads'],
    queryFn: async () => {
      const res = await base44.functions.invoke('listSharedSurplusLeads', { sort: '-created_date', limit: 200 });
      return res.data.items || [];
    },
    select: (leads) => leads.slice(0, limit),
    enabled,
    staleTime: 60 * 1000,
  });
}
