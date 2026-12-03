import axios from 'axios';
import { BASE_URL } from '@/helper/base_url';
import { apiFetch } from '@/lib/auth';

const BASE_URL_Alerts = `${BASE_URL}/alerts`;

// Interfaces matching those in AlertsPage.tsx
export interface Alert {
  alert_id: string;
  device_id: string;
  node_type: 'water_tank' | 'dustbin' | 'drainage' | 'drain_condition' | 'parking';
  alert_title: string;
  message: string;
  city: string;
  area: string;
  is_active: boolean;
  acknowledge_at: string | null;
  resolved_at: string | null;
  gateway_id: string;
  created_at?: string; 
}

export interface AlertSummary {
  active_alerts: number;
  acknowledged: number;
  resolved_today: number;
  total_alerts: number;
}

export const getAlerts = async () => {
  return await axios.get<Alert[]>(`${BASE_URL_Alerts}/?filter=all`);
};

export const getAlertSummary = async () => {
  return await axios.get<AlertSummary>(`${BASE_URL_Alerts}/summary`);
};

export const resolveAlert = async (id: string) => {
  return await apiFetch(`${BASE_URL_Alerts}/resolve/${id}`, { method: 'PUT' });
};

export const acknowledgeAlert = async (id: string) => {
  return await apiFetch(`${BASE_URL_Alerts}/acknowledge/${id}`, { method: 'PUT' });
};
