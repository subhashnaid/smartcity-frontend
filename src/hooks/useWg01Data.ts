import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import {
  fetchWg01Overview,
  fetchWg01WardGeoJson,
  fetchWg01WardHourly,
} from '@/lib/api/wg01Api';
import { computeWardAvailability, enrichTankCalculations } from '@/utils/wg01Calculations';
import { WG01_QUERY_KEYS } from '@/utils/wg01Constants';

function useWg01Overview(date?: string) {
  return useQuery({
    queryKey: ['wg01', 'overview', date ?? 'latest'] as const,
    queryFn: () => fetchWg01Overview(date),
    staleTime: 60_000,
    retry: 1,
  });
}

export function useWg01Kpis(date?: string) {
  const query = useWg01Overview(date);
  return {
    ...query,
    data: query.data?.kpis,
  };
}

export function useWg01Tanks() {
  const query = useWg01Overview();
  const tanks = query.data?.tanks;

  const calculatedTanks = useMemo(
    () => (tanks ? tanks.map(enrichTankCalculations) : []),
    [tanks]
  );

  return {
    ...query,
    data: tanks,
    calculatedTanks,
  };
}

export function useWg01Wards() {
  const query = useWg01Overview();
  const wards = query.data?.wards;
  const tanks = query.data?.tanks;

  const calculatedTanks = useMemo(
    () => (tanks ? tanks.map(enrichTankCalculations) : []),
    [tanks]
  );

  const wardAvailability = useMemo(
    () => (wards ? computeWardAvailability(wards, calculatedTanks) : []),
    [wards, calculatedTanks]
  );

  return {
    ...query,
    data: wards,
    wardAvailability,
  };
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
