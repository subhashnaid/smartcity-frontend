import { apiFetch } from "@/lib/auth";
import { BASE_URL, DRAINAGE_BASE_URL } from '@/helper/base_url';
import { fetchAnalyticsSlice, fetchDomainLookupList } from '@/lib/api/devicesApi';

const API_BASE_URL = `${DRAINAGE_BASE_URL}/devices/drainages`;
const INSPECTIONS_BASE_URL = `${DRAINAGE_BASE_URL}/inspections/drainages`;

export const createDrainage = async (payload: any) => {
  return await apiFetch(API_BASE_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
};

export const updateDrainage = async (deviceId: string, updatePayload: any) => {
  return await apiFetch(`${API_BASE_URL}/${encodeURIComponent(deviceId)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(updatePayload),
  });
};

export const deleteDrainage = async (deviceId: string) => {
  return await apiFetch(`${API_BASE_URL}?device_id=${encodeURIComponent(deviceId)}`, { method: 'DELETE' });
};

export const sendDrainageDownlink = async (devEUI: string, payload: any) => {
  return await apiFetch(`${BASE_URL}/mqtt/${encodeURIComponent(devEUI)}/downlink`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
};

export const fetchLookupList = async (url: string) => {
  return await fetchDomainLookupList(url);
};

export const getDeviceProfiles = async () => {
  return await apiFetch(`${BASE_URL}/mqtt/profiles`);
};

export const updateChannelPlan = async (devEUI: string, cpTemplateId: number) => {
  return await apiFetch(
    `${BASE_URL}/mqtt/${encodeURIComponent(devEUI)}/channel-plan?device_template_id=${cpTemplateId}`,
    { method: "POST" }
  );
};

export const getDrainageByDevEUI = async (devEUI: string) => {
  return await apiFetch(`${API_BASE_URL}?device_id=${encodeURIComponent(devEUI)}`);
};

export const fetchDrainageAnalyticsOverview = async (city: string) => {
  return await fetchAnalyticsSlice(DRAINAGE_BASE_URL, 'drainages', 'overview', { city });
};

export const fetchDrainageStatusDistribution = async (city: string, area: string) => {
  return await fetchAnalyticsSlice(DRAINAGE_BASE_URL, 'drainages', 'distribution', { city, area });
};

export const fetchDrainageTrend = async (city: string, area: string, view: string) => {
  return await fetchAnalyticsSlice(DRAINAGE_BASE_URL, 'drainages', 'trend', { city, area, view });
};

// --- UF-03: Drain Condition Monitoring, Inspections & Maintenance ---

export type SiltWasteLevel = 'none' | 'low' | 'moderate' | 'high' | 'severe';
export type DrainConditionClass = 'Normal' | 'Warning' | 'Critical';
export type MaintenanceStatus = 'none' | 'scheduled' | 'in_progress' | 'completed';

export interface DrainConditionAssessment {
  device_id: string;
  title: string;
  city: string;
  area: string;
  location: { latitude: number; longitude: number };
  condition_class: DrainConditionClass;
  risk_score: number;
  priority_rank: number;
  water_level_percent: number;
  drain_height: number;
  critical_level_percent: number;
  rate_of_rise_percent_per_min: number;
  is_blockage_detected: boolean;
  blockage_reason?: string | null;
  silt_level: SiltWasteLevel;
  silt_depth_cm: number;
  solid_waste_level: SiltWasteLevel;
  maintenance_status: MaintenanceStatus;
  last_inspected_at?: string | null;
  last_cleaned_at?: string | null;
  active_alerts_count: number;
  recommended_action: string;
}

export interface DrainConditionOverview {
  total_drains: number;
  normal_count: number;
  warning_count: number;
  critical_count: number;
  suspected_blockages: number;
  pending_maintenance: number;
  active_condition_alerts: number;
}

export interface DrainageMaintenancePriorityResponse {
  city: string;
  area?: string | null;
  overview: DrainConditionOverview;
  assessments: DrainConditionAssessment[];
}

export interface DrainInspectionRecord {
  id: string;
  device_id: string;
  drain_title?: string | null;
  city?: string | null;
  area?: string | null;
  inspector_name: string;
  inspected_at: string;
  silt_level: SiltWasteLevel;
  silt_depth_cm: number;
  solid_waste_level: SiltWasteLevel;
  blockage_observed: boolean;
  blockage_location?: string | null;
  observed_condition: DrainConditionClass;
  maintenance_status: MaintenanceStatus;
  cleaning_performed: boolean;
  cleaned_at?: string | null;
  cleaned_by?: string | null;
  notes?: string | null;
  created_at: string;
}

export interface DrainConditionAlertRecord {
  id: string;
  device_id: string;
  drain_title?: string | null;
  city?: string | null;
  area?: string | null;
  alert_type: string;
  severity: 'Warning' | 'Critical';
  title: string;
  description: string;
  is_active: boolean;
  acknowledged_at?: string | null;
  acknowledged_by?: string | null;
  resolved_at?: string | null;
  created_at: string;
}

export interface DrainInspectionCreatePayload {
  inspector_name?: string;
  silt_level: SiltWasteLevel;
  silt_depth_cm: number;
  solid_waste_level: SiltWasteLevel;
  blockage_observed: boolean;
  blockage_location?: string;
  maintenance_status: MaintenanceStatus;
  cleaning_performed: boolean;
  cleaned_by?: string;
  notes?: string;
}

export const fetchDrainConditionPriorities = async (city: string, area?: string) => {
  const params = new URLSearchParams({ city });
  if (area && area !== 'All Areas') params.set('area', area);
  return await apiFetch(`${INSPECTIONS_BASE_URL}/priorities?${params.toString()}`);
};

export const fetchDrainInspections = async (opts: { city?: string; area?: string; device_id?: string; limit?: number } = {}) => {
  const params = new URLSearchParams();
  if (opts.city) params.set('city', opts.city);
  if (opts.area && opts.area !== 'All Areas') params.set('area', opts.area);
  if (opts.device_id) params.set('device_id', opts.device_id);
  if (opts.limit) params.set('limit', String(opts.limit));
  return await apiFetch(`${INSPECTIONS_BASE_URL}?${params.toString()}`);
};

export const createDrainInspection = async (deviceId: string, payload: DrainInspectionCreatePayload) => {
  return await apiFetch(`${INSPECTIONS_BASE_URL}/${encodeURIComponent(deviceId)}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
};

export const updateDrainInspection = async (inspectionId: string, payload: Partial<DrainInspectionCreatePayload>) => {
  return await apiFetch(`${INSPECTIONS_BASE_URL}/${encodeURIComponent(inspectionId)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
};

export const fetchDrainConditionAlerts = async (_opts: { city?: string; area?: string; active_only?: boolean } = {}) => {
  return await apiFetch(`${BASE_URL}/alerts/?filter=drain_condition`);
};

export const acknowledgeDrainConditionAlert = async (alertId: string) => {
  return await apiFetch(`${BASE_URL}/alerts/acknowledge/${encodeURIComponent(alertId)}`, {
    method: 'PUT',
  });
};

export const resolveDrainConditionAlert = async (alertId: string) => {
  return await apiFetch(`${BASE_URL}/alerts/resolve/${encodeURIComponent(alertId)}`, {
    method: 'PUT',
  });
};
