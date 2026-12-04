import { apiFetch } from "@/lib/auth";
import { SEWERAGE_BASE_URL } from "@/helper/base_url";
import { fetchAnalyticsSlice } from "@/lib/api/devicesApi";

const DEVICES_BASE_URL = `${SEWERAGE_BASE_URL}/devices/sewerages`;
const INSPECTIONS_BASE_URL = `${SEWERAGE_BASE_URL}/inspections/sewerages`;

export type AccumulationLevel = "none" | "low" | "moderate" | "high" | "severe";
export type OverflowRiskClass = "Normal" | "Warning" | "Critical";
export type ManholeCondition = "Good" | "Fair" | "Damaged" | "Structural Defect";
export type MaintenanceActivity = "inspection" | "cleaning" | "desilting" | "blockage_removal" | "repair";
export type MaintenanceStatus = "none" | "scheduled" | "in_progress" | "completed";

export interface SewerOverviewAnalytics {
  city: string;
  area?: string | null;
  total_manholes: number;
  active_devices: number;
  offline_devices: number;
  normal_count: number;
  warning_count: number;
  critical_count: number;
  suspected_blockages: number;
  abnormal_rising_count: number;
  pending_maintenance: number;
  avg_sewage_level_percent: number;
}

export interface SewerRiskDistribution {
  city: string;
  area?: string | null;
  total_manholes: number;
  distribution: {
    normal: number;
    warning: number;
    critical: number;
    blocked: number;
  };
}

export interface SewerTrendPoint {
  timestamp: string;
  average_sewage_level_percent: number | null;
}

export interface SewerTrendResponse {
  city: string;
  area?: string | null;
  view: string;
  trend: SewerTrendPoint[];
}

export interface SewerManholeDashboard {
  device_id: string;
  title?: string;
  manhole_depth: number;
  warning_level_percent: number;
  critical_level_percent: number;
  city: string;
  area: string;
  location: { latitude: number; longitude: number };
  status: string;
  raw_metrics: {
    distance_cm?: number | null;
    temperature_celsius?: number | null;
    tilt_tamper?: string | null;
    battery_percent?: number | null;
    device_status?: string | null;
    node_type?: string | null;
    timestamp?: string | null;
  };
  real_time_kpis: {
    sewage_level_percent: number;
    is_critical_overflow: boolean;
    is_overflow_warning: boolean;
    is_abnormal_rise: boolean;
    overflow_risk_class: OverflowRiskClass;
  };
  historical_kpis: {
    rate_of_rise_percent_per_min: number;
    is_blockage_detected: boolean;
    battery_life_forecast_days: number;
  };
}

export interface SewerAssessment {
  device_id: string;
  title: string;
  city: string;
  area: string;
  location: { latitude: number; longitude: number };
  sensor_status: string;
  overflow_risk_class: OverflowRiskClass;
  risk_score: number;
  priority_rank: number;
  sewage_level_percent: number;
  manhole_depth: number;
  warning_level_percent: number;
  critical_level_percent: number;
  rate_of_rise_percent_per_min: number;
  is_abnormal_rise: boolean;
  is_blockage_detected: boolean;
  blockage_reason?: string | null;
  sludge_level: AccumulationLevel;
  silt_depth_cm: number;
  manhole_condition: ManholeCondition;
  maintenance_status: MaintenanceStatus;
  last_activity_type?: string | null;
  last_inspected_at?: string | null;
  last_cleaned_at?: string | null;
  active_alerts_count: number;
  recommended_action: string;
}

export interface SewerMaintenancePriorityResponse {
  city: string;
  area?: string | null;
  overview: {
    total_manholes: number;
    normal_count: number;
    warning_count: number;
    critical_count: number;
    suspected_blockages: number;
    pending_maintenance: number;
    active_alerts: number;
  };
  assessments: SewerAssessment[];
}

export interface SewerInspectionRecord {
  id: string;
  device_id: string;
  manhole_title?: string | null;
  city?: string | null;
  area?: string | null;
  inspector_name: string;
  inspected_at: string;
  sludge_level: AccumulationLevel;
  silt_depth_cm: number;
  manhole_condition: ManholeCondition;
  blockage_observed: boolean;
  blockage_location?: string | null;
  activity_type: MaintenanceActivity;
  observed_risk_class: OverflowRiskClass;
  maintenance_status: MaintenanceStatus;
  cleaning_performed: boolean;
  cleaned_at?: string | null;
  cleaned_by?: string | null;
  notes?: string | null;
  created_at: string;
}

export interface SewerInspectionCreatePayload {
  inspector_name?: string;
  sludge_level: AccumulationLevel;
  silt_depth_cm: number;
  manhole_condition: ManholeCondition;
  blockage_observed: boolean;
  blockage_location?: string;
  activity_type: MaintenanceActivity;
  maintenance_status: MaintenanceStatus;
  cleaning_performed: boolean;
  cleaned_by?: string;
  notes?: string;
}

const buildScopeParams = (city: string, area?: string) => {
  const params = new URLSearchParams({ city });
  if (area && area !== "All Areas") params.set("area", area);
  return params;
};

export const fetchSewerageOverview = async (city: string, area?: string) => {
  return await fetchAnalyticsSlice(SEWERAGE_BASE_URL, "sewerages", "overview", { city, area });
};

export const fetchSewerageStatusDistribution = async (city: string, area?: string) => {
  return await fetchAnalyticsSlice(SEWERAGE_BASE_URL, "sewerages", "distribution", { city, area });
};

export const fetchSewerageTrend = async (city: string, area?: string, view = "weekly") => {
  return await fetchAnalyticsSlice(SEWERAGE_BASE_URL, "sewerages", "trend", { city, area, view });
};

export const fetchSewerManholes = async (city: string, area?: string, limit = 24, offset = 0) => {
  const params = buildScopeParams(city, area);
  params.set("limit", String(limit));
  params.set("offset", String(offset));
  return await apiFetch(`${DEVICES_BASE_URL}?${params.toString()}`);
};

export const createSewerManhole = async (payload: {
  device_id: string;
  title: string;
  city: string;
  area: string;
  manhole_depth: number;
  warning_level_percent: number;
  critical_level_percent: number;
  location: { latitude: number; longitude: number };
}) => {
  return await apiFetch(DEVICES_BASE_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
};

export const deleteSewerManhole = async (deviceId: string) => {
  return await apiFetch(`${DEVICES_BASE_URL}?device_id=${encodeURIComponent(deviceId)}`, {
    method: "DELETE",
  });
};

export const fetchSewerMaintenancePriorities = async (city: string, area?: string) => {
  return await apiFetch(`${INSPECTIONS_BASE_URL}/priorities?${buildScopeParams(city, area).toString()}`);
};

export const fetchSewerInspections = async (opts: { city?: string; area?: string; device_id?: string; limit?: number } = {}) => {
  const params = new URLSearchParams();
  if (opts.city) params.set("city", opts.city);
  if (opts.area && opts.area !== "All Areas") params.set("area", opts.area);
  if (opts.device_id) params.set("device_id", opts.device_id);
  if (opts.limit) params.set("limit", String(opts.limit));
  return await apiFetch(`${INSPECTIONS_BASE_URL}?${params.toString()}`);
};

export const createSewerInspection = async (deviceId: string, payload: SewerInspectionCreatePayload) => {
  return await apiFetch(`${INSPECTIONS_BASE_URL}/${encodeURIComponent(deviceId)}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
};

export const updateSewerInspection = async (inspectionId: string, payload: Partial<SewerInspectionCreatePayload>) => {
  return await apiFetch(`${INSPECTIONS_BASE_URL}/${encodeURIComponent(inspectionId)}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
};
