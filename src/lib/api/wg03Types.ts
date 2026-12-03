export type Wg03ComplaintStatus = 'OPEN' | 'ASSIGNED' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED';
export type Wg03RiskSeverity = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
export type Wg03AlertStatus = 'OPEN' | 'ACK' | 'RESOLVED';
export type Wg03SignalType =
  | 'REPEATED_WARD_SPIKE'
  | 'LOCALITY_CLUSTER'
  | 'CHRONIC_LOW_PRESSURE'
  | 'QUALITY_CLUSTER'
  | 'RECURRENCE_AFTER_RESOLUTION'
  | 'WG01_UNCORROBORATED_GAP'
  | 'WG01_CORROBORATED';

export type Wg03CorroborationStatus =
  | 'WG01_CORROBORATED'
  | 'WG01_UNCORROBORATED_GAP'
  | 'NOT_OBSERVABLE'
  | 'INSUFFICIENT_DATA';

export type Wg03UserRole = 'viewer' | 'operator' | 'admin';

export interface Wg03Category {
  category_code: string;
  label: string;
  issue_domain: string;
  health_risk: boolean;
  severity_weight: number;
  sla_hours: number;
  default_department: string;
  is_active: boolean;
}

export interface Wg03ComplaintCreatePayload {
  external_ref?: string | null;
  reported_at: string;
  ward_no?: number | null;
  locality?: string | null;
  category_code: string;
  description?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  department?: string | null;
  assigned_officer_id?: string | null;
  assigned_officer_name?: string | null;
  tank_id?: string | null;
  source?: string;
}

export interface Wg03ComplaintBatchPayload {
  complaints: Wg03ComplaintCreatePayload[];
}

export interface Wg03ComplaintPatchPayload {
  status?: Wg03ComplaintStatus | null;
  department?: string | null;
  assigned_officer_id?: string | null;
  assigned_officer_name?: string | null;
  notes?: string | null;
}

export interface Wg03ComplaintAction {
  action_id: number;
  complaint_id: number;
  action_type: string;
  from_status: string | null;
  to_status: string | null;
  department: string | null;
  actor_user_id: string | null;
  actor_name: string | null;
  notes: string | null;
  acted_at: string;
}

export interface Wg03Complaint {
  complaint_id: number;
  external_ref: string | null;
  reported_at: string;
  ward_no: number;
  ward_name: string | null;
  locality: string | null;
  locality_key: string | null;
  category_code: string;
  category_label: string | null;
  health_risk: boolean;
  description: string | null;
  status: Wg03ComplaintStatus;
  latitude: number | null;
  longitude: number | null;
  department: string | null;
  assigned_officer_id: string | null;
  assigned_officer_name: string | null;
  tank_id: string | null;
  resolved_at: string | null;
  closed_at: string | null;
  reopened_count: number;
  source: string;
  created_at: string;
  updated_at: string;
}

export interface Wg03ComplaintsPage {
  items: Wg03Complaint[];
  total: number;
  limit: number;
  offset: number;
}

export interface Wg03BatchComplaintItemResult {
  row_index: number;
  external_ref: string | null;
  outcome: 'created' | 'duplicate' | 'rejected';
  complaint_id: number | null;
  ward_no: number | null;
  reason: string | null;
}

export interface Wg03BatchComplaintsResponse {
  created_count: number;
  duplicate_count: number;
  rejected_count: number;
  results: Wg03BatchComplaintItemResult[];
}

export interface Wg03RiskAlert {
  risk_alert_id: number;
  ward_no: number;
  ward_name: string | null;
  locality_key: string | null;
  category_code: string;
  tank_id: string | null;
  signal_type: Wg03SignalType;
  severity: Wg03RiskSeverity;
  health_risk: boolean;
  window_start: string;
  window_end: string;
  complaint_count: number;
  distinct_days: number;
  distinct_reporters_proxy: number | null;
  threshold_used: number;
  risk_score: number;
  wg01_supply_hours_avg: number | null;
  wg01_lpcd_avg: number | null;
  linked_wg01_alert_id: number | null;
  status: Wg03AlertStatus;
  dedupe_key: string | null;
  payload: Record<string, unknown> | null;
  raised_at: string;
  acknowledged_by: string | null;
  acknowledged_at: string | null;
  resolved_at: string | null;
}

export interface Wg03RiskAlertsPage {
  items: Wg03RiskAlert[];
  next_cursor: string | null;
}

export interface Wg03Kpis {
  as_of: string;
  total_complaints: number;
  open_complaints: number;
  resolved_complaints: number;
  avg_resolution_hours: number | null;
  sla_breach_pct: number;
  open_risk_alerts: number;
  critical_or_high_alerts: number;
  health_risk_clusters: number;
  reopened_complaints: number;
}

export interface Wg03TrendBucket {
  bucket: string;
  ward_no: number | null;
  category_code: string | null;
  total_complaints: number;
  open_complaints: number;
  health_risk_complaints: number;
}

export interface Wg03Hotspot {
  ward_no: number;
  ward_name: string | null;
  locality_key: string | null;
  category_code: string;
  category_label: string | null;
  signal_type: Wg03SignalType;
  severity: Wg03RiskSeverity;
  health_risk: boolean;
  is_emerging: boolean;
  has_recurrence: boolean;
  complaint_count: number;
  distinct_days: number;
  last_3d_count: number;
  prev_3d_count: number;
  risk_score: number;
  centroid_lat: number | null;
  centroid_lon: number | null;
  tank_id: string | null;
  corroboration_status: Wg03CorroborationStatus;
  wg01_supply_hours_avg: number | null;
  wg01_lpcd_avg: number | null;
  linked_wg01_alert_id: number | null;
  explanation: string;
  window_start: string;
  window_end: string;
}

export interface Wg03WardCorrelationDay {
  date: string;
  complaint_count: number;
  health_risk_complaints: number;
  wg01_hours_of_supply: number | null;
  wg01_lpcd: number | null;
  wg01_alert_types: string[];
}

export interface Wg03WardCorrelation {
  ward_no: number;
  ward_name: string;
  tank_id: string | null;
  corroboration_summary: Wg03CorroborationStatus;
  explanation: string;
  open_risk_alerts: number;
  timeline: Wg03WardCorrelationDay[];
  hotspots: Wg03Hotspot[];
}

export interface Wg03EvaluateResponse {
  evaluated_at: string;
  clusters_detected: number;
  alerts_created: number;
  alerts_auto_resolved: number;
  mirrored_to_wg01: number;
}
