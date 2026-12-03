import { WG01_THRESHOLDS } from '@/utils/wg01Constants';
import type {
  TankSeverity,
  TankStatus,
  Wg01CalculatedTank,
  Wg01TankHourly,
  Wg01TankSummary,
  Wg01WardAvailability,
  Wg01WardSummary,
} from '@/lib/api/wg01Types';

/**
 * Water Depth = Sensor Mount Height (or Tank Height) - Measured Ultrasonic Distance.
 * Returns null if tank dimensions or ultrasonic range validation fails.
 */
export function calculateWaterDepthM(params: {
  measuredDistanceCm: number | null;
  mountHeightM: number;
  maxWaterDepthM: number;
  blindZoneCm?: number;
  maxRangeCm?: number;
  qualityFlag?: string | null;
}): number | null {
  const {
    measuredDistanceCm,
    mountHeightM,
    maxWaterDepthM,
    blindZoneCm = 0,
    maxRangeCm = Number.POSITIVE_INFINITY,
    qualityFlag,
  } = params;

  if (
    measuredDistanceCm === null ||
    !Number.isFinite(measuredDistanceCm) ||
    !Number.isFinite(mountHeightM) ||
    !Number.isFinite(maxWaterDepthM) ||
    mountHeightM <= 0 ||
    maxWaterDepthM <= 0
  ) {
    return null;
  }

  if (qualityFlag === 'OUT_OF_RANGE' || qualityFlag === 'STUCK' || qualityFlag === 'MISSING') {
    return null;
  }

  if (measuredDistanceCm < blindZoneCm || measuredDistanceCm > maxRangeCm) {
    return null;
  }

  const rawDepthM = mountHeightM - measuredDistanceCm / 100;
  return Math.max(0, Math.min(maxWaterDepthM, rawDepthM));
}

/**
 * Water Level Percentage = (Water Depth / Tank Height) * 100
 */
export function calculateWaterLevelPct(
  waterDepthM: number | null,
  tankHeightM: number
): number | null {
  if (waterDepthM === null || !Number.isFinite(tankHeightM) || tankHeightM <= 0) {
    return null;
  }
  const pct = (waterDepthM / tankHeightM) * 100;
  return Math.max(0, Math.min(100, pct));
}

export function calculateRectangularVolumeLitres(
  lengthM: number,
  widthM: number,
  waterDepthM: number | null
): number | null {
  if (
    waterDepthM === null ||
    !Number.isFinite(lengthM) ||
    !Number.isFinite(widthM) ||
    lengthM <= 0 ||
    widthM <= 0
  ) {
    return null;
  }
  return lengthM * widthM * waterDepthM * 1000;
}

export function calculateCylindricalVolumeLitres(
  radiusM: number,
  waterDepthM: number | null
): number | null {
  if (waterDepthM === null || !Number.isFinite(radiusM) || radiusM <= 0) {
    return null;
  }
  return Math.PI * radiusM * radiusM * waterDepthM * 1000;
}

export function calculatePrismaticVolumeLitres(
  crossSectionM2: number,
  waterDepthM: number | null
): number | null {
  if (waterDepthM === null || !Number.isFinite(crossSectionM2) || crossSectionM2 <= 0) {
    return null;
  }
  return crossSectionM2 * waterDepthM * 1000;
}

export function calculateRemainingCapacityLitres(
  capacityKl: number,
  availableVolumeLitres: number | null
): number | null {
  if (!Number.isFinite(capacityKl) || capacityKl <= 0 || availableVolumeLitres === null) {
    return null;
  }
  return Math.max(0, capacityKl * 1000 - availableVolumeLitres);
}

/**
 * Available Storage per Capita = Available Stored Water (Litres) / Population Served.
 * Never labeled LPCD.
 */
export function calculateStoragePerCapitaLitres(
  availableStoredLitres: number | null,
  populationServed: number
): number | null {
  if (
    availableStoredLitres === null ||
    !Number.isFinite(availableStoredLitres) ||
    !Number.isFinite(populationServed) ||
    populationServed <= 0
  ) {
    return null;
  }
  return availableStoredLitres / populationServed;
}

export function classifyTankLevelSeverity(
  fillPct: number | null,
  status: TankStatus
): TankSeverity {
  if (!status || status === 'INACTIVE') return 'inactive';
  if (status === 'STUCK') return 'stuck';
  if (status === 'OFFLINE') return 'offline';
  if (fillPct === null) return 'offline';
  if (fillPct < WG01_THRESHOLDS.CRITICAL_LEVEL_PCT) return 'critical';
  if (fillPct < WG01_THRESHOLDS.LOW_LEVEL_PCT) return 'low';
  return 'normal';
}

export function enrichTankCalculations(tank: Wg01TankSummary): Wg01CalculatedTank {
  const depthFromRaw = calculateWaterDepthM({
    measuredDistanceCm: tank.latest_distance_cm,
    mountHeightM: tank.sensor_mount_height_m,
    maxWaterDepthM: tank.max_water_depth_m,
    blindZoneCm: tank.sensor_blind_zone_cm,
    maxRangeCm: tank.sensor_max_range_cm,
    qualityFlag: tank.latest_data_quality,
  });

  const waterDepthM = depthFromRaw ?? tank.latest_level_m;
  const waterLevelPct =
    calculateWaterLevelPct(waterDepthM, tank.max_water_depth_m) ?? tank.latest_fill_pct;
  const availableVolumeLitres =
    calculatePrismaticVolumeLitres(tank.tank_cross_section_m2, waterDepthM) ??
    (tank.latest_volume_kl !== null ? tank.latest_volume_kl * 1000 : null);
  const remainingCapacityLitres = calculateRemainingCapacityLitres(
    tank.capacity_kl,
    availableVolumeLitres
  );
  const storagePerCapitaLitres = calculateStoragePerCapitaLitres(
    availableVolumeLitres,
    tank.population_served
  );

  return {
    ...tank,
    waterDepthM,
    waterLevelPct,
    availableVolumeLitres,
    remainingCapacityLitres,
    storagePerCapitaLitres,
    severity: classifyTankLevelSeverity(waterLevelPct, tank.status),
  };
}

export function computeWardAvailability(
  wards: Wg01WardSummary[],
  tanks: Wg01CalculatedTank[]
): Wg01WardAvailability[] {
  const tankMap = new Map(tanks.map((t) => [t.tank_id, t]));
  return wards.map((w) => {
    const tank = w.tank_id ? tankMap.get(w.tank_id) : undefined;
    const share = w.share_pct ?? null;
    const allocatedStorageLitres =
      tank && tank.availableVolumeLitres !== null && share !== null
        ? tank.availableVolumeLitres * (share / 100)
        : null;
    const storagePerCapitaLitres = calculateStoragePerCapitaLitres(
      allocatedStorageLitres,
      w.population
    );
    return {
      ...w,
      allocatedStorageLitres,
      storagePerCapitaLitres,
      feedingTankFillPct: tank?.waterLevelPct ?? null,
      feedingTankStatus: tank?.status ?? null,
      severity: tank ? tank.severity : 'unmapped',
    };
  });
}

export interface FillDepletionSummary {
  totalInflowKl: number;
  totalOutflowKl: number;
  netChangeKl: number;
  refillHours: number;
  depletionHours: number;
  idleHours: number;
  unknownHours: number;
  peakInflowKl: number;
  peakOutflowKl: number;
}

export function analyzeFillingAndDepletion(rows: Wg01TankHourly[]): FillDepletionSummary {
  let totalInflowKl = 0;
  let totalOutflowKl = 0;
  let refillHours = 0;
  let depletionHours = 0;
  let idleHours = 0;
  let unknownHours = 0;
  let peakInflowKl = 0;
  let peakOutflowKl = 0;

  for (const r of rows) {
    if (r.net_change_kl === null) {
      unknownHours += 1;
      continue;
    }
    const inf = r.est_inflow_kl ?? 0;
    const out = r.est_outflow_kl ?? 0;
    totalInflowKl += inf;
    totalOutflowKl += out;
    if (inf > peakInflowKl) peakInflowKl = inf;
    if (out > peakOutflowKl) peakOutflowKl = out;

    if (inf > 0) refillHours += 1;
    else if (r.is_supplying) depletionHours += 1;
    else idleHours += 1;
  }

  return {
    totalInflowKl,
    totalOutflowKl,
    netChangeKl: totalInflowKl - totalOutflowKl,
    refillHours,
    depletionHours,
    idleHours,
    unknownHours,
    peakInflowKl,
    peakOutflowKl,
  };
}

export function formatLitresCompact(litres: number | null): string {
  if (litres === null || !Number.isFinite(litres)) return '—';
  if (litres >= 1_000_000) return `${(litres / 1_000_000).toFixed(2)} ML`;
  if (litres >= 1_000) return `${(litres / 1_000).toFixed(1)} kL`;
  return `${Math.round(litres).toLocaleString()} L`;
}
