import React, { useState, useEffect, useRef, useCallback } from 'react';

import {
  Activity,
  Wifi,
  AlertTriangle,
  Database,
  Droplets,
  Car,
  Trash2,
  Gauge,
  MapPin,
  CloudSun,
  Leaf,
} from 'lucide-react';

import { useNavigate } from "react-router-dom";
import AIInsightsSection from '@/pages/dashboard/AIInsightsSection';
import PageHeader from '@/components/PageHeader';

import { createDashboardWs } from '@/lib/websocket/dashboard';

const noop = () => { };

function useDashboardWs<T>(path: string, defaultValue: T): T {
  const [data, setData] = useState<T>(defaultValue);

  useEffect(() => {
    const manager = createDashboardWs<T>(path, {
      onMessage: (parsed) => setData(parsed),
      onError: (e) => console.error('[Dashboard WS] error', path, e),
      onClose: (e) => console.error('[Dashboard WS] closed', path),
      onOpen: () => console.log('[Dashboard WS] connecting:', path)
    });

    return () => {
      manager.disconnect();
    };
  }, [path]);

  return data;
}

interface SystemStatus {
  total: number;
  online: number;
  offline: number;
  not_connected: number;
}
interface WaterTankStatus extends SystemStatus {
  normal: number;
  low: number;
  critical: number;
}
interface DrainageStatus extends SystemStatus {
  normal: number;
  high: number;
  critical: number;
}
interface BinStatus extends SystemStatus {
  normal: number;
  need_collection: number;
  overflow: number;
}
interface ParkingStatus {
  total: number;
  occupied: number;
  available: number;
  reserved: number;
}
interface AlertStatus {
  active_alerts: number;
  change_from_yesterday: string;
  change_type: string;
}
interface DataPoints {
  data_points: string;
  raw_count: number;
  description: string;
}
interface DeviceHealth {
  total: number;
  healthy: number;
  overheating: number;
  low_battery: number;
  value: string;
  status: string;
  description: string;
}
interface GatewayStatus {
  total_networks: number;
  total_gateways: number;
  online: number;
  offline: number;
  never_seen: number;
}

const environmentData = {
  location: {
    label: 'LOCATION',
    value: 'Mangalagiri-Tadepalli',
    status: 'Live'
  },
  weather: {
    label: 'WEATHER',
    value: '31°C',
    status: 'Sunny'
  },
  airQuality: {
    label: 'AIR QUALITY',
    value: 'AQI 42',
    status: 'Good'
  }
};

const DEFAULT_SYSTEM: SystemStatus = { total: 0, online: 0, offline: 0, not_connected: 0 };
const DEFAULT_WATER_TANKS: WaterTankStatus = { ...DEFAULT_SYSTEM, normal: 0, low: 0, critical: 0 };
const DEFAULT_DRAINAGE: DrainageStatus = { ...DEFAULT_SYSTEM, normal: 0, high: 0, critical: 0 };
const DEFAULT_BINS: BinStatus = { ...DEFAULT_SYSTEM, normal: 0, need_collection: 0, overflow: 0 };
const DEFAULT_PARKING: ParkingStatus = { total: 0, occupied: 0, available: 0, reserved: 0 };
const DEFAULT_ALERTS: AlertStatus = { active_alerts: 0, change_from_yesterday: '—', change_type: 'neutral' };
const DEFAULT_DATA: DataPoints = { data_points: '—', raw_count: 0, description: 'Loading...' };
const DEFAULT_HEALTH: DeviceHealth = {
  total: 0,
  healthy: 0,
  overheating: 0,
  low_battery: 0,
  value: '—/—',
  status: 'online',
  description: 'Loading...',
};
const DEFAULT_GATEWAYS: GatewayStatus = { total_networks: 0, total_gateways: 0, online: 0, offline: 0, never_seen: 0 };

const Dashboard: React.FC = () => {
  const navigate = useNavigate();

  const waterTanks = useDashboardWs<WaterTankStatus>('/dashboard/water-tanks-status', DEFAULT_WATER_TANKS);
  const drainage = useDashboardWs<DrainageStatus>('/dashboard/drainage-status', DEFAULT_DRAINAGE);
  const smartBins = useDashboardWs<BinStatus>('/dashboard/smart-bins-status', DEFAULT_BINS);
  const parking = useDashboardWs<ParkingStatus>('/dashboard/smart-parking-status', DEFAULT_PARKING);

  const alerts = useDashboardWs<AlertStatus>('/dashboard/active-alerts-status', DEFAULT_ALERTS);
  const dataPoints = useDashboardWs<DataPoints>('/dashboard/data-points-status', DEFAULT_DATA);
  const deviceHealth = useDashboardWs<DeviceHealth>('/dashboard/device-health-status', DEFAULT_HEALTH);
  const gateways = useDashboardWs<GatewayStatus>('/dashboard/gateways-status', DEFAULT_GATEWAYS);

  const tankValue = waterTanks.total > 0 ? `${waterTanks.online}/${waterTanks.total}` : '—';
  const drainValue = drainage.total > 0 ? `${drainage.online}/${drainage.total}` : '—';
  const binsValue = smartBins.total > 0 ? `${smartBins.online}/${smartBins.total}` : '—';
  const parkingValue = parking.total > 0 ? `${parking.available}/${parking.total}` : '—';
  const parkingDesc = parking.total > 0 ? `${parking.total} slots monitored` : 'Loading...';

  const tankDesc = waterTanks.total > 0 ? `${waterTanks.not_connected} not connected` : 'Loading...';
  const drainDesc = drainage.total > 0 ? `${drainage.offline} offline sensors` : 'Loading...';
  const binsDesc = smartBins.total > 0 ? `${smartBins.not_connected} not connected` : 'Loading...';

  const totalOnline = waterTanks.online + drainage.online + smartBins.online;
  const totalDevices = waterTanks.total + drainage.total + smartBins.total;


  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
        <div className="space-y-2">
          <h1 className="app-page-title font-bold text-foreground">Dashboard Overview</h1>
          <p className="text-muted-foreground">Real-time monitoring of your smart city infrastructure</p>
        </div>
        <div className="hidden md:flex flex-row items-center gap-3 w-full lg:w-auto">
          {/* Location Card */}
          <div className="flex flex-col sm:flex-row items-center justify-center sm:justify-start gap-1 sm:gap-2.5 bg-card border border-border rounded-lg p-1.5 sm:py-2 sm:px-3 shadow-sm w-full sm:w-auto text-center sm:text-left">
            <div className="flex items-center justify-center w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-blue-500/10 text-blue-600 dark:text-blue-400 shrink-0">
              <MapPin className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <div className="flex flex-col overflow-hidden w-full items-center sm:items-start">
              <span className="text-[10px] sm:text-[10px] font-semibold text-muted-foreground tracking-wider leading-tight w-full truncate">{environmentData.location.label}</span>
              <span className="app-metadata-text sm:app-body-text font-bold text-foreground w-full truncate">{environmentData.location.value}</span>
              <span className="text-[10px] sm:app-metadata-text text-muted-foreground leading-tight w-full truncate">{environmentData.location.status}</span>
            </div>
          </div>

          {/* Weather Card */}
          <div className="flex flex-col sm:flex-row items-center justify-center sm:justify-start gap-1 sm:gap-2.5 bg-card border border-border rounded-lg p-1.5 sm:py-2 sm:px-3 shadow-sm w-full sm:w-auto text-center sm:text-left">
            <div className="flex items-center justify-center w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 shrink-0">
              <CloudSun className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <div className="flex flex-col overflow-hidden w-full items-center sm:items-start">
              <span className="text-[10px] sm:text-[10px] font-semibold text-muted-foreground tracking-wider leading-tight w-full truncate">{environmentData.weather.label}</span>
              <span className="app-metadata-text sm:app-body-text font-bold text-foreground w-full truncate">{environmentData.weather.value}</span>
              <span className="text-[10px] sm:app-metadata-text text-muted-foreground leading-tight w-full truncate">{environmentData.weather.status}</span>
            </div>
          </div>

          {/* Air Quality Card */}
          <div className="flex flex-col sm:flex-row items-center justify-center sm:justify-start gap-1 sm:gap-2.5 bg-card border border-border rounded-lg p-1.5 sm:py-2 sm:px-3 shadow-sm w-full sm:w-auto text-center sm:text-left">
            <div className="flex items-center justify-center w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-green-500/10 text-green-600 dark:text-green-400 shrink-0">
              <Leaf className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <div className="flex flex-col overflow-hidden w-full items-center sm:items-start">
              <span className="text-[10px] sm:text-[10px] font-semibold text-muted-foreground tracking-wider leading-tight w-full truncate">{environmentData.airQuality.label}</span>
              <span className="app-metadata-text sm:app-body-text font-bold text-foreground w-full truncate">{environmentData.airQuality.value}</span>
              <span className="text-[10px] sm:app-metadata-text text-muted-foreground leading-tight w-full truncate">{environmentData.airQuality.status}</span>
            </div>
          </div>
        </div>
      </div>

      {/* <AIInsightsSection /> */}

      {/* Main Metrics Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-3">

        {/* Devices Online */}
        <div className="card-kpi">
          <h3 className="m-0 text-[11px] font-semibold text-foreground tracking-[0.02em]">Devices Online</h3>
          <p className="kpi-value">{totalOnline > 0 ? `${totalOnline}` : '—'}</p>

          {(() => {
            const active = waterTanks.total > 0 ? waterTanks.online + drainage.online + smartBins.normal : 0;
            const inactive = waterTanks.total > 0 ? waterTanks.not_connected + drainage.offline + smartBins.overflow : 0;
            const offline = 0;
            const total = active + inactive + offline;
            const pct = (v: number) => (total > 0 ? (v / total) * 100 : 0);

            return (
              <div className="kpi-progress-list">
                <div className="row">
                  <div className="label-group">
                    <div className="dot" style={{ background: '#2ecc71' }}></div>
                    <span className="kpis-state-lable text-foreground/90">Active</span>
                  </div>
                  <div className="bars"><div className="bar" style={{ height: '50%', background: '#2ecc71' }}></div><div className="bar" style={{ height: '70%', background: '#2ecc71' }}></div><div className="bar" style={{ height: '100%', background: '#2ecc71' }}></div><div className="bar" style={{ height: '80%', background: '#2ecc71' }}></div></div>
                  <div className="val">{active}</div>
                </div>

                <div className="row">
                  <div className="label-group">
                    <div className="dot" style={{ background: '#f1c40f' }}></div>
                    <span className="text-foreground/90">Inactive</span>
                  </div>
                  <div className="bars"><div className="bar" style={{ height: '40%', background: '#f1c40f' }}></div><div className="bar" style={{ height: '60%', background: '#f1c40f' }}></div><div className="bar" style={{ height: '100%', background: '#f1c40f' }}></div><div className="bar" style={{ height: '50%', background: '#f1c40f' }}></div></div>
                  <div className="val">{inactive}</div>
                </div>

                <div className="row">
                  <div className="label-group">
                    <div className="dot" style={{ background: '#e74c3c' }}></div>
                    <span className="text-foreground/90">Offline</span>
                  </div>
                  <div className="bars"><div className="bar" style={{ height: '50%', background: '#e74c3c' }}></div><div className="bar" style={{ height: '70%', background: '#e74c3c' }}></div><div className="bar" style={{ height: '100%', background: '#e74c3c' }}></div><div className="bar" style={{ height: '60%', background: '#e74c3c' }}></div></div>
                  <div className="val">{offline}</div>
                </div>
              </div>
            );
          })()}

          <p className="kpi-subtext">{totalDevices > 0 ? `${totalDevices} total registered` : 'Loading...'}</p>
        </div>

        {/* Gateway */}
        <div className="card-kpi">
          <h3 className="m-0 text-[11px] font-semibold text-foreground tracking-[0.02em]">Gateways</h3>
          <p className="kpi-value">{gateways.total_gateways > 0 ? gateways.total_gateways : '—'}</p>

          {(() => {
            const active = gateways.online;
            const inactive = gateways.never_seen;
            const offline = gateways.offline;
            const total = active + inactive + offline;
            const pct = (v: number) => (total > 0 ? (v / total) * 100 : 0);

            return (
              <div className="kpi-progress-list">
                <div className="row">
                  <div className="label-group">
                    <div className="dot" style={{ background: '#2ecc71' }}></div>
                    <span className="text-foreground/90">Active</span>
                  </div>
                  <div className="bars"><div className="bar" style={{ height: '50%', background: '#2ecc71' }}></div><div className="bar" style={{ height: '70%', background: '#2ecc71' }}></div><div className="bar" style={{ height: '100%', background: '#2ecc71' }}></div><div className="bar" style={{ height: '80%', background: '#2ecc71' }}></div></div>
                  <div className="val">{active}</div>
                </div>

                <div className="row">
                  <div className="label-group">
                    <div className="dot" style={{ background: '#f1c40f' }}></div>
                    <span className="text-foreground/90">Inactive</span>
                  </div>
                  <div className="bars"><div className="bar" style={{ height: '40%', background: '#f1c40f' }}></div><div className="bar" style={{ height: '60%', background: '#f1c40f' }}></div><div className="bar" style={{ height: '100%', background: '#f1c40f' }}></div><div className="bar" style={{ height: '50%', background: '#f1c40f' }}></div></div>
                  <div className="val">{inactive}</div>
                </div>

                <div className="row">
                  <div className="label-group">
                    <div className="dot" style={{ background: '#e74c3c' }}></div>
                    <span className="text-foreground/90">Offline</span>
                  </div>
                  <div className="bars"><div className="bar" style={{ height: '50%', background: '#e74c3c' }}></div><div className="bar" style={{ height: '70%', background: '#e74c3c' }}></div><div className="bar" style={{ height: '100%', background: '#e74c3c' }}></div><div className="bar" style={{ height: '60%', background: '#e74c3c' }}></div></div>
                  <div className="val">{offline}</div>
                </div>
              </div>
            );
          })()}

          <p className="kpi-subtext">{gateways.total_gateways > 0 ? `${gateways.total_networks} networks` : 'Loading...'}</p>
        </div>

        {/* Active Alerts */}
        <div className="card-kpi">
          <h3 className="m-0 text-[11px] font-semibold text-foreground tracking-[0.02em]">Active Alerts</h3>
          <p className="kpi-value">{`${alerts.active_alerts}`}</p>

          {(() => {
            const critical = alerts.active_alerts;
            const warning = 0;
            const healthy = 0;
            const total = critical + warning + healthy;
            const pct = (v: number) => (total > 0 ? (v / total) * 100 : 0);

            return (
              <div className="kpi-progress-list">
                <div className="row">
                  <div className="label-group">
                    <div className="dot" style={{ background: '#e74c3c' }}></div>
                    <span className="text-foreground/90">Critical</span>
                  </div>
                  <div className="bars"><div className="bar" style={{ height: '50%', background: '#e74c3c' }}></div><div className="bar" style={{ height: '70%', background: '#e74c3c' }}></div><div className="bar" style={{ height: '100%', background: '#e74c3c' }}></div><div className="bar" style={{ height: '60%', background: '#e74c3c' }}></div></div>
                  <div className="val">{critical}</div>
                </div>

                <div className="row">
                  <div className="label-group">
                    <div className="dot" style={{ background: '#f1c40f' }}></div>
                    <span className="text-foreground/90">Warning</span>
                  </div>
                  <div className="bars"><div className="bar" style={{ height: '40%', background: '#f1c40f' }}></div><div className="bar" style={{ height: '60%', background: '#f1c40f' }}></div><div className="bar" style={{ height: '100%', background: '#f1c40f' }}></div><div className="bar" style={{ height: '50%', background: '#f1c40f' }}></div></div>
                  <div className="val">{warning}</div>
                </div>

                <div className="row">
                  <div className="label-group">
                    <div className="dot" style={{ background: '#2ecc71' }}></div>
                    <span className="text-foreground/90">Healthy</span>
                  </div>
                  <div className="bars"><div className="bar" style={{ height: '50%', background: '#2ecc71' }}></div><div className="bar" style={{ height: '70%', background: '#2ecc71' }}></div><div className="bar" style={{ height: '100%', background: '#2ecc71' }}></div><div className="bar" style={{ height: '80%', background: '#2ecc71' }}></div></div>
                  <div className="val">{healthy}</div>
                </div>
              </div>
            );
          })()}

          <p className="kpi-subtext">{alerts.change_from_yesterday}</p>
        </div>

        {/* Data Points (24h) */}
        <div className="card-kpi">
          <h3 className="m-0 text-[11px] font-semibold text-foreground tracking-[0.02em]">Data Points (24h)</h3>
          <p className="kpi-value">{dataPoints.data_points}</p>

          {(() => {
            const healthy = dataPoints.raw_count || 0;
            const review = 0;
            const total = healthy + review;
            const pct = (v: number) => (total > 0 ? (v / total) * 100 : 0);

            return (
              <div className="kpi-progress-list">
                <div className="row">
                  <div className="label-group">
                    <div className="dot" style={{ background: '#2ecc71' }}></div>
                    <span className="text-foreground/90">Healthy</span>
                  </div>
                  <div className="bars"><div className="bar" style={{ height: '50%', background: '#2ecc71' }}></div><div className="bar" style={{ height: '70%', background: '#2ecc71' }}></div><div className="bar" style={{ height: '100%', background: '#2ecc71' }}></div><div className="bar" style={{ height: '80%', background: '#2ecc71' }}></div></div>
                  <div className="val">{healthy}</div>
                </div>

                <div className="row">
                  <div className="label-group">
                    <div className="dot" style={{ background: '#3498db' }}></div>
                    <span className="text-foreground/90">Review</span>
                  </div>
                  <div className="bars"><div className="bar" style={{ height: '40%', background: '#3498db' }}></div><div className="bar" style={{ height: '60%', background: '#3498db' }}></div><div className="bar" style={{ height: '100%', background: '#3498db' }}></div><div className="bar" style={{ height: '50%', background: '#3498db' }}></div></div>
                  <div className="val">{review}</div>
                </div>
              </div>
            );
          })()}

          <p className="kpi-subtext">{dataPoints.description}</p>
        </div>

        {/* Device Health */}
        <div className="card-kpi">
          <h3 className="m-0 text-[11px] font-semibold text-foreground tracking-[0.02em]">Device Health</h3>
          <p className="kpi-value">{deviceHealth.value}</p>

          {(() => {
            const healthy = deviceHealth.healthy;
            const overheating = deviceHealth.overheating;
            const lowBattery = deviceHealth.low_battery;
            const total = healthy + overheating + lowBattery;
            const pct = (v: number) => (total > 0 ? (v / total) * 100 : 0);

            return (
              <div className="kpi-progress-list">
                <div className="row">
                  <div className="label-group">
                    <div className="dot" style={{ background: '#2ecc71' }}></div>
                    <span className="text-foreground/90">Healthy</span>
                  </div>
                  <div className="bars"><div className="bar" style={{ height: '50%', background: '#2ecc71' }}></div><div className="bar" style={{ height: '70%', background: '#2ecc71' }}></div><div className="bar" style={{ height: '100%', background: '#2ecc71' }}></div><div className="bar" style={{ height: '80%', background: '#2ecc71' }}></div></div>
                  <div className="val">{healthy}</div>
                </div>

                <div className="row">
                  <div className="label-group">
                    <div className="dot" style={{ background: '#f1c40f' }}></div>
                    <span className="text-foreground/90">Overheating</span>
                  </div>
                  <div className="bars"><div className="bar" style={{ height: '40%', background: '#f1c40f' }}></div><div className="bar" style={{ height: '60%', background: '#f1c40f' }}></div><div className="bar" style={{ height: '100%', background: '#f1c40f' }}></div><div className="bar" style={{ height: '50%', background: '#f1c40f' }}></div></div>
                  <div className="val">{overheating}</div>
                </div>

                <div className="row">
                  <div className="label-group">
                    <div className="dot" style={{ background: '#e74c3c' }}></div>
                    <span className="text-foreground/90">Low battery</span>
                  </div>
                  <div className="bars"><div className="bar" style={{ height: '50%', background: '#e74c3c' }}></div><div className="bar" style={{ height: '70%', background: '#e74c3c' }}></div><div className="bar" style={{ height: '100%', background: '#e74c3c' }}></div><div className="bar" style={{ height: '60%', background: '#e74c3c' }}></div></div>
                  <div className="val">{lowBattery}</div>
                </div>
              </div>
            );
          })()}

          <p className="kpi-subtext">{deviceHealth.description}</p>
        </div>
      </div>

      {/* Smart Systems Grid */}
      <div className="space-y-2">
        <h2 className="app-section-title font-semibold text-foreground">Smart Systems Status</h2>
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3">
          <div className="card-kpi">
            <h3 className="m-0 text-[11px] font-semibold text-foreground tracking-[0.02em]">Water Tanks</h3>
            <div className="kpi-chart-row">
              <p className="kpi-value">{tankValue}</p>
              <div className="kpi-donut donut-devices" aria-hidden="true" />
              <ul className="kpi-stat-list">
                <li className="kpi-stat-item">
                  <div className="kpi-stat-label-group">
                    <span className="kpi-dot kpi-dot-active" />
                    <span className="kpi-stat-label text-foreground/90">Normal Level</span>
                  </div>
                  <span className="kpi-stat-value">{waterTanks.total > 0 ? waterTanks.normal : 0}</span>
                </li>
                <li className="kpi-stat-item">
                  <div className="kpi-stat-label-group">
                    <span className="kpi-dot kpi-dot-inactive" />
                    <span className="kpi-stat-label text-foreground/90">Low level</span>
                  </div>
                  <span className="kpi-stat-value">{waterTanks.total > 0 ? waterTanks.low : 0}</span>
                </li>
                <li className="kpi-stat-item">
                  <div className="kpi-stat-label-group">
                    <span className="kpi-dot kpi-dot-offline" />
                    <span className="kpi-stat-label text-foreground/90">Critical level</span>
                  </div>
                  <span className="kpi-stat-value">{waterTanks.total > 0 ? waterTanks.critical : 0}</span>
                </li>
              </ul>
            </div>
            <p className="kpi-subtext">{tankDesc}</p>
          </div>

          <div className="card-kpi">
            <h3 className="m-0 text-[11px] font-semibold text-foreground tracking-[0.02em]">Smart Bins</h3>
            <div className="kpi-chart-row">
              <p className="kpi-value">{binsValue}</p>
              <div className="kpi-donut donut-bin" aria-hidden="true" />
              <ul className="kpi-stat-list">
                <li className="kpi-stat-item">
                  <div className="kpi-stat-label-group">
                    <span className="kpi-dot kpi-dot-active" />
                    <span className="kpi-stat-label text-foreground/90">Normal</span>
                  </div>
                  <span className="kpi-stat-value">{smartBins.total > 0 ? smartBins.normal : 0}</span>
                </li>
                <li className="kpi-stat-item">
                  <div className="kpi-stat-label-group">
                    <span className="kpi-dot kpi-dot-inactive" />
                    <span className="kpi-stat-label text-foreground/90">Need collection</span>
                  </div>
                  <span className="kpi-stat-value">{smartBins.total > 0 ? smartBins.not_connected : 0}</span>
                </li>
                <li className="kpi-stat-item">
                  <div className="kpi-stat-label-group">
                    <span className="kpi-dot kpi-dot-offline" />
                    <span className="kpi-stat-label text-foreground/90">Overflow</span>
                  </div>
                  <span className="kpi-stat-value">{smartBins.total > 0 ? smartBins.overflow : 0}</span>
                </li>
              </ul>
            </div>
            <p className="kpi-subtext">{binsDesc}</p>
          </div>

          <div className="card-kpi">
            <h3 className="m-0 text-[11px] font-semibold text-foreground tracking-[0.02em]">Drainage</h3>
            <div className="kpi-chart-row">
              <p className="kpi-value">{drainValue}</p>
              <div className="kpi-donut donut-alerts" aria-hidden="true" />
              <ul className="kpi-stat-list">
                <li className="kpi-stat-item">
                  <div className="kpi-stat-label-group">
                    <span className="kpi-dot kpi-dot-active" />
                    <span className="kpi-stat-label text-foreground/90">Normal Flow</span>
                  </div>
                  <span className="kpi-stat-value">{drainage.total > 0 ? drainage.normal : 0}</span>
                </li>
                <li className="kpi-stat-item">
                  <div className="kpi-stat-label-group">
                    <span className="kpi-dot kpi-dot-inactive" />
                    <span className="kpi-stat-label text-foreground/90">High Flow</span>
                  </div>
                  <span className="kpi-stat-value">{drainage.total > 0 ? drainage.high : 0}</span>
                </li>
                <li className="kpi-stat-item">
                  <div className="kpi-stat-label-group">
                    <span className="kpi-dot kpi-dot-offline" />
                    <span className="kpi-stat-label text-foreground/90">Critical Flow</span>
                  </div>
                  <span className="kpi-stat-value">{drainage.total > 0 ? drainage.critical : 0}</span>
                </li>
              </ul>
            </div>
            <p className="kpi-subtext">{drainDesc}</p>
          </div>

          <div className="card-kpi">
            <h3 className="m-0 text-[11px] font-semibold text-foreground tracking-[0.02em]">Smart Parking</h3>
            <div className="kpi-chart-row">
              <p className="kpi-value">{parkingValue}</p>
              <div className="kpi-donut donut-health" aria-hidden="true" />
              <ul className="kpi-stat-list">
                <li className="kpi-stat-item">
                  <div className="kpi-stat-label-group">
                    <span className="kpi-dot kpi-dot-active" />
                    <span className="kpi-stat-label text-foreground/90">Occupied</span>
                  </div>
                  <span className="kpi-stat-value">{parking.total > 0 ? parking.occupied : 0}</span>
                </li>
                <li className="kpi-stat-item">
                  <div className="kpi-stat-label-group">
                    <span className="kpi-dot kpi-dot-inactive" />
                    <span className="kpi-stat-label text-foreground/90">Available</span>
                  </div>
                  <span className="kpi-stat-value">{parking.total > 0 ? parking.available : 0}</span>
                </li>
                <li className="kpi-stat-item">
                  <div className="kpi-stat-label-group">
                    <span className="kpi-dot kpi-dot-offline" />
                    <span className="kpi-stat-label text-foreground/90">Reserved</span>
                  </div>
                  <span className="kpi-stat-value">{parking.total > 0 ? parking.reserved : 0}</span>
                </li>
              </ul>
            </div>
            <p className="kpi-subtext">{parkingDesc}</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;