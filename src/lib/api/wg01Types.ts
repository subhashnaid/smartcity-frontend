export type IndicatorClassification =
  | 'MEASURED'
  | 'CALCULATED'
  | 'ESTIMATED'
  | 'PREDICTED'
  | 'NOT_AVAILABLE';

/** Backward-compatible alias */
export type IndicatorProvenance = IndicatorClassification;

export type TankStatus = 'ONLINE' | 'OFFLINE' | 'STUCK' | 'INACTIVE';

export type TankSeverity = 'critical' | 'low' | 'normal' | 'offline' | 'stuck' | 'inactive';

export type ConfidenceLevel = 'HIGH' | 'LOW' | 'NONE';

export interface Wg01UnavailableIndicator {
  value: number | null;
  classification: IndicatorClassification;
  reason: string;
  required_sensor: string;
}

export interface Wg01FutureMeterStatus {
  meter_type: 'WARD_INLET_ULTRASONIC_FLOW' | 'PIPELINE_PRESSURE' | 'HOUSEHOLD_SMART_METER';
  label: string;
  active: boolean;
  status: 'NOT_INSTALLED' | 'CONFIGURED_INACTIVE' | 'ACTIVE';
  classification: IndicatorClassification;
  unlocks_indicator: string;
  limitation_note: string;
}

export interface Wg01TankSummary {
  tank_id: string;
  tank_name: string;
  tank_type: string | null;
  capacity_kl: number;
  max_water_depth_m: number;
  tank_cross_section_m2: number;
  sensor_mount_height_m: number;
  sensor_blind_zone_cm: number;
  sensor_max_range_cm: number;
  latitude: number | null;
  longitude: number | null;
  device_id: string;
  deveui: string | null;
  commissioned_on: string | null;
  known_fill_hours: string | null;
  known_supply_hours: string | null;
  is_active: boolean;
  latest_fill_pct: number | null;
  latest_level_m: number | null;
  latest_volume_kl: number | null;
  latest_distance_cm: number | null;
  latest_temperature_c: number | null;
  latest_data_quality: string | null;
  wards_count: number;
  population_served: number;
  last_seen: string | null;
  battery_v: number | null;
  battery_percent: number | null;
  rssi_dbm: number | null;
  status: TankStatus;
  classification?: IndicatorClassification;
}

export interface Wg01TankWardShare {
  ward_no: number;
  ward_name: string;
  population: number;
  share_pct: number;
}

export interface Wg01TankDetail extends Wg01TankSummary {
  wards_served: Wg01TankWardShare[];
}

export interface Wg01TankHourly {
  tank_id: string;
  ts: string;
  level_m: number | null;
  volume_kl: number | null;
  fill_pct: number | null;
  net_change_kl: number | null;
  est_outflow_kl: number | null;
  est_inflow_kl: number | null;
  is_supplying: boolean | null;
  supply_minutes: number | null;
  data_quality: string;
  confidence: ConfidenceLevel;
  distance_cm: number | null;
  provenance: string;
}

export interface Wg01SensorHealthPoint {
  ts: string;
  battery_v: number | null;
  battery_percent: number | null;
  rssi_dbm: number | null;
  temperature_c: number | null;
  raw_quality_flag: string | null;
  derived_quality: string | null;
}

export interface Wg01SensorHealthResponse {
  tank_id: string;
  device_id: string;
  deveui: string | null;
  last_seen: string | null;
  quality_counts: Record<string, number>;
  series: Wg01SensorHealthPoint[];
}

export interface Wg01WardSummary {
  ward_no: number;
  ward_name: string;
  ward_area_km2: number | null;
  population: number;
  households: number | null;
  water_connections: number | null;
  water_pipeline_length_km: number | null;
  centroid_lat: number | null;
  centroid_lon: number | null;
  data_year: number | null;
  tank_id: string | null;
  tank_name: string | null;
  share_pct: number | null;
  latest_date: string | null;
  lpcd: number | null;
  hours_of_supply: number | null;
  data_completeness_pct: number | null;
  confidence: ConfidenceLevel;
  meets_lpcd_benchmark: boolean | null;
  meets_hours_benchmark: boolean | null;
  provenance: string;
  classification?: IndicatorClassification;
  allocation_valid?: boolean;
  allocation_note?: string | null;
  actual_ward_delivery_kl?: number | null;
  actual_household_consumption_kl?: number | null;
}

export interface Wg01WardDaily {
  ward_no: number;
  tank_id: string;
  date: string;
  population_served: number | null;
  hours_of_supply: number;
  supplied_kl: number | null;
  low_conf_hours: number | null;
  data_completeness_pct: number | null;
  lpcd: number | null;
  meets_lpcd_benchmark: boolean | null;
  meets_hours_benchmark: boolean | null;
  provenance: string;
  classification?: IndicatorClassification;
}

export interface Wg01WardHourly {
  ward_no: number;
  tank_id: string;
  ts: string;
  supplied_kl: number | null;
  is_supplying: boolean | null;
  confidence: ConfidenceLevel;
  population_served: number;
  provenance: string;
  classification?: IndicatorClassification;
}

export interface Wg01KpisResponse {
  date: string;
  city_lpcd: {
    value: number | null;
    confidence: ConfidenceLevel;
    provenance: string;
    classification?: IndicatorClassification;
  };
  pop_weighted_hours: {
    value: number | null;
    confidence: ConfidenceLevel;
    provenance: string;
    classification?: IndicatorClassification;
  };
  wards_meeting_lpcd: { met: number; total: number };
  wards_meeting_hours: { met: number; total: number };
  sensors_online: { online: number; total: number };
  data_completeness_pct: number;
  benchmarks: Record<string, number>;
  as_of: string;
  provenance: string;
  field_classifications?: Record<string, IndicatorClassification>;
  actual_ward_delivery?: Wg01UnavailableIndicator;
  actual_household_consumption?: Wg01UnavailableIndicator;
  availability_forecast?: Wg01UnavailableIndicator;
}

export interface Wg01Alert {
  alert_id: number;
  tank_id: string | null;
  ward_no: number | null;
  raised_at: string;
  alert_type: string;
  severity: string;
  message: string | null;
  status: 'OPEN' | 'ACK' | 'RESOLVED';
  dedupe_key: string | null;
  acknowledged_by: string | null;
  acknowledged_at: string | null;
  resolved_at: string | null;
  source: string | null;
  external_alert_id: string | null;
}

export interface Wg01AlertsPage {
  items: Wg01Alert[];
  next_cursor: string | null;
}

export interface Wg01CalculatedTank extends Wg01TankSummary {
  waterDepthM: number | null;
  waterLevelPct: number | null;
  availableVolumeLitres: number | null;
  remainingCapacityLitres: number | null;
  storagePerCapitaLitres: number | null;
  severity: TankSeverity;
}

export interface Wg01WardAvailability extends Wg01WardSummary {
  allocatedStorageLitres: number | null;
  storagePerCapitaLitres: number | null;
  feedingTankFillPct: number | null;
  feedingTankStatus: TankStatus | null;
  severity: TankSeverity | 'unmapped';
}
