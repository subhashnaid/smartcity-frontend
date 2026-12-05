import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ackWg03Alert,
  batchCreateWg03ComplaintsJson,
  batchUploadWg03ComplaintsCsv,
  createWg03Complaint,
  fetchAllWg03Complaints,
  fetchWg03Alerts,
  fetchWg03ComplaintActions,
  fetchWg03Complaints,
  fetchWg03Overview,
  fetchWg03WardCorrelation,
  patchWg03Complaint,
  resolveWg03Alert,
  triggerWg03Evaluate,
} from '@/lib/api/wg03Api';
import type {
  Wg03ComplaintBatchPayload,
  Wg03ComplaintCreatePayload,
  Wg03ComplaintPatchPayload,
} from '@/lib/api/wg03Types';

const POLL_MS = 60_000;

export const WG03_QUERY_KEYS = {
  all: ['wg03'] as const,
  overview: (
    granularity = 'day',
    wardNo?: number,
    category?: string,
    from?: string,
    to?: string
  ) => ['wg03', 'overview', granularity, wardNo ?? 'all', category ?? 'all', from ?? '', to ?? ''] as const,
  kpis: () => ['wg03', 'kpis'] as const,
  categories: () => ['wg03', 'categories'] as const,
  hotspots: (wardNo?: number) => ['wg03', 'hotspots', wardNo ?? 'all'] as const,
  trends: (
    granularity: string,
    wardNo?: number,
    category?: string,
    from?: string,
    to?: string
  ) =>
    ['wg03', 'trends', granularity, wardNo ?? 'all', category ?? 'all', from ?? '', to ?? ''] as const,
  complaints: (filters: Record<string, unknown>) => ['wg03', 'complaints', filters] as const,
  complaintActions: (complaintId: number) => ['wg03', 'actions', complaintId] as const,
  alerts: (status?: string, wardNo?: number) =>
    ['wg03', 'alerts', status ?? 'all', wardNo ?? 'all'] as const,
  correlation: (wardNo: number, days: number) => ['wg03', 'correlation', wardNo, days] as const,
} as const;

function useWg03BaseOverview() {
  return useQuery({
    queryKey: WG03_QUERY_KEYS.overview('day'),
    queryFn: () => fetchWg03Overview({ granularity: 'day' }),
    staleTime: 30_000,
    refetchInterval: POLL_MS,
    retry: 1,
  });
}

export function useWg03Categories() {
  const query = useWg03BaseOverview();
  return {
    ...query,
    data: query.data?.categories,
  };
}

export function useWg03Kpis() {
  const query = useWg03BaseOverview();
  return {
    ...query,
    data: query.data?.kpis,
  };
}

export function useWg03Hotspots(wardNo?: number) {
  const query = useWg03BaseOverview();
  const hotspots = query.data?.hotspots;
  return {
    ...query,
    data: hotspots
      ? wardNo
        ? hotspots.filter((h) => h.ward_no === wardNo)
        : hotspots
      : undefined,
  };
}

export function useWg03Trends(
  granularity: 'day' | 'week' | 'month',
  wardNo?: number,
  category?: string,
  from?: string,
  to?: string
) {
  const query = useQuery({
    queryKey: WG03_QUERY_KEYS.overview(granularity, wardNo, category, from, to),
    queryFn: () => fetchWg03Overview({ granularity, wardNo, category, from, to }),
    staleTime: 30_000,
    refetchInterval: POLL_MS,
    retry: 1,
  });
  return {
    ...query,
    data: query.data?.trends,
  };
}

export function useWg03Complaints(
  filters: {
    wardNo?: number;
    category?: string;
    status?: string;
    locality?: string;
    from?: string;
    to?: string;
    limit?: number;
    offset?: number;
  },
  enabled = true
) {
  return useQuery({
    queryKey: WG03_QUERY_KEYS.complaints(filters),
    queryFn: () => fetchWg03Complaints(filters),
    enabled,
    staleTime: 20_000,
    refetchInterval: POLL_MS,
    retry: 1,
  });
}

export function useWg03SummaryComplaints(wardNo?: number) {
  return useQuery({
    queryKey: WG03_QUERY_KEYS.complaints({ scope: 'summary', wardNo: wardNo ?? 'all' }),
    queryFn: () => fetchAllWg03Complaints({ wardNo }),
    staleTime: 20_000,
    refetchInterval: POLL_MS,
    retry: 1,
  });
}

export function useWg03ComplaintActions(complaintId: number | null) {
  return useQuery({
    queryKey: WG03_QUERY_KEYS.complaintActions(complaintId ?? 0),
    queryFn: () => fetchWg03ComplaintActions(complaintId ?? 0),
    enabled: complaintId !== null && complaintId > 0,
    staleTime: 30_000,
    retry: 1,
  });
}

export function useWg03Alerts(status?: string, wardNo?: number) {
  return useQuery({
    queryKey: WG03_QUERY_KEYS.alerts(status, wardNo),
    queryFn: () => fetchWg03Alerts({ status, wardNo, limit: 100 }),
    staleTime: 20_000,
    refetchInterval: POLL_MS,
    retry: 1,
  });
}

export function useWg03WardCorrelation(wardNo: number | null, days = 14) {
  return useQuery({
    queryKey: WG03_QUERY_KEYS.correlation(wardNo ?? 0, days),
    queryFn: () => fetchWg03WardCorrelation(wardNo ?? 0, days),
    enabled: wardNo !== null && wardNo > 0,
    staleTime: 30_000,
    refetchInterval: POLL_MS,
    retry: 1,
  });
}

export function useWg03Mutations() {
  const qc = useQueryClient();
  const invalidateAll = () => qc.invalidateQueries({ queryKey: WG03_QUERY_KEYS.all });

  const createComplaint = useMutation({
    mutationFn: (payload: Wg03ComplaintCreatePayload) => createWg03Complaint(payload),
    onSuccess: invalidateAll,
  });

  const batchCreateJson = useMutation({
    mutationFn: (payload: Wg03ComplaintBatchPayload) => batchCreateWg03ComplaintsJson(payload),
    onSuccess: invalidateAll,
  });

  const batchUploadCsv = useMutation({
    mutationFn: (csvText: string) => batchUploadWg03ComplaintsCsv(csvText),
    onSuccess: invalidateAll,
  });

  const patchComplaint = useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: Wg03ComplaintPatchPayload }) =>
      patchWg03Complaint(id, payload),
    onSuccess: invalidateAll,
  });

  const ackAlert = useMutation({
    mutationFn: (riskAlertId: number) => ackWg03Alert(riskAlertId),
    onSuccess: invalidateAll,
  });

  const resolveAlert = useMutation({
    mutationFn: (riskAlertId: number) => resolveWg03Alert(riskAlertId),
    onSuccess: invalidateAll,
  });

  const evaluate = useMutation({
    mutationFn: () => triggerWg03Evaluate(),
    onSuccess: invalidateAll,
  });

  return {
    createComplaint,
    batchCreateJson,
    batchUploadCsv,
    patchComplaint,
    ackAlert,
    resolveAlert,
    evaluate,
  };
}
