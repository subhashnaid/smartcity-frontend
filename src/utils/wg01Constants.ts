export const WG01_THRESHOLDS = {
  CRITICAL_LEVEL_PCT: 15,
  LOW_LEVEL_PCT: 30,
  HEALTHY_LEVEL_PCT: 60,
} as const;

export const WG01_QUERY_KEYS = {
  kpis: (date?: string) => ['wg01', 'kpis', date ?? 'latest'] as const,
  tanks: () => ['wg01', 'tanks'] as const,
  wards: () => ['wg01', 'wards'] as const,
  wardHourly: (wardNo: number, date: string) => ['wg01', 'ward-hourly', wardNo, date] as const,
  wardGeo: () => ['wg01', 'ward-geojson'] as const,
} as const;

export const WARD_CHOROPLETH_RAMP = {
  noData: '#64748b',
  critical: '#ef4444',
  low: '#f59e0b',
  moderate: '#08b7c2',
  healthy: '#10b981',
} as const;
