import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import {
  fetchWg01Kpis,
  fetchWg01Tanks,
  fetchWg01WardGeoJson,
  fetchWg01WardHourly,
  fetchWg01Wards,
} from '@/lib/api/wg01Api';
import { computeWardAvailability, enrichTankCalculations } from '@/utils/wg01Calculations';
import { WG01_QUERY_KEYS } from '@/utils/wg01Constants';

export function useWg01Kpis(date?: string) {
  return useQuery({
    queryKey: WG01_QUERY_KEYS.kpis(date),
    queryFn: () => fetchWg01Kpis(date),
    staleTime: 60_000,
    retry: 1,
  });
}

export function useWg01Tanks() {
  const query = useQuery({
    queryKey: WG01_QUERY_KEYS.tanks(),
    queryFn: fetchWg01Tanks,
    staleTime: 60_000,
    retry: 1,
  });

  const calculatedTanks = useMemo(
    () => (query.data ? query.data.map(enrichTankCalculations) : []),
    [query.data]
  );

  return { ...query, calculatedTanks };
}

export function useWg01Wards() {
  const wardsQuery = useQuery({
    queryKey: WG01_QUERY_KEYS.wards(),
    queryFn: fetchWg01Wards,
    staleTime: 300_000,
    retry: 1,
  });
  const { calculatedTanks } = useWg01Tanks();

  const wardAvailability = useMemo(
    () => (wardsQuery.data ? computeWardAvailability(wardsQuery.data, calculatedTanks) : []),
    [wardsQuery.data, calculatedTanks]
  );

  return { ...wardsQuery, wardAvailability };
}

export function useWg01WardHourly(wardNo: number | null, date: string) {
  return useQuery({
    queryKey: WG01_QUERY_KEYS.wardHourly(wardNo ?? 0, date),
    queryFn: () => fetchWg01WardHourly(wardNo as number, date),
    enabled: Boolean(wardNo && date),
    staleTime: 60_000,
    retry: 1,
  });
}

export function useWg01WardGeoJson() {
  return useQuery({
    queryKey: WG01_QUERY_KEYS.wardGeo(),
    queryFn: fetchWg01WardGeoJson,
    staleTime: Infinity,
    retry: 1,
  });
}
