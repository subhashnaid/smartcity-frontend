import { useState, useEffect } from 'react';

export interface SystemData {
  name: string;
  icon: any;
  status: 'online' | 'warning' | 'offline';
  devices: number;
  alerts: number;
  efficiency: number;
  color: string;
  image: string;
  realTimeData: {
    temperature?: number;
    humidity?: number;
    waterLevel?: number;
    occupiedSpots?: number;
    totalSpots?: number;
    flowRate?: number;
    fillLevel?: number;
    lastUpdate: string;
  };
}

export interface NetworkStats {
  totalDevices: number;
  onlineDevices: number;
  offlineDevices: number;
  warningDevices: number;
  gateways: number;
  dataPoints: string;
  uptime: number;
  signalStrength: number;
  packetsReceived: number;
  packetsLost: number;
  totalCities: number;
  totalUsers: number;
  recentActivity24h: number;
  recentActivity7d: number;
  totalAlerts: number;
  criticalAlerts: number;
  aiAccuracy: number;
}

export function useRealtimeData() {
  const [systemsData, setSystemsData] = useState<SystemData[]>([]);
  const [networkStats, setNetworkStats] = useState<NetworkStats>({
    totalDevices: 16,
    onlineDevices: 15,
    offlineDevices: 1,
    warningDevices: 2,
    gateways: 4,
    dataPoints: "2.4M",
    uptime: 99.7,
    signalStrength: 85,
    packetsReceived: 24567,
    packetsLost: 12,
    totalCities: 8,
    totalUsers: 2847,
    recentActivity24h: 1564,
    recentActivity7d: 12847,
    totalAlerts: 5,
    criticalAlerts: 1,
    aiAccuracy: 96.4
  });

  // Simulate real-time data updates
  useEffect(() => {
    const updateData = () => {
      const now = new Date().toLocaleTimeString();
      
      setSystemsData([
        {
          name: "Smart Water Tank",
          icon: null,
          status: Math.random() > 0.1 ? "online" : "warning",
          devices: 900,
          alerts: Math.random() > 0.7 ? 1 : 0,
          efficiency: 85 + Math.random() * 10,
          color: "text-blue-500",
          image: "smart-water-tank.jpg",
          realTimeData: {
            waterLevel: 70 + Math.random() * 20,
            temperature: 22 + Math.random() * 3,
            flowRate: 15 + Math.random() * 10,
            lastUpdate: now
          }
        },
        {
          name: "Smart Parking",
          icon: null,
          status: Math.random() > 0.05 ? "online" : "warning",
          devices: 600,
          alerts: Math.random() > 0.8 ? 1 : 0,
          efficiency: 88 + Math.random() * 10,
          color: "text-green-500",
          image: "smart-parking.jpg",
          realTimeData: {
            occupiedSpots: Math.floor(150 + Math.random() * 450),
            totalSpots: 600,
            lastUpdate: now
          }
        },
        {
          name: "Drainage Monitoring",
          icon: null,
          status: Math.random() > 0.2 ? "online" : "warning",
          devices: 1500,
          alerts: Math.random() > 0.6 ? 2 : Math.random() > 0.8 ? 1 : 0,
          efficiency: 75 + Math.random() * 15,
          color: "text-yellow-500",
          image: "drainage-monitoring.jpg",
          realTimeData: {
            flowRate: 120 + Math.random() * 40,
            waterLevel: 30 + Math.random() * 20,
            lastUpdate: now
          }
        },
        {
          name: "Smart Bin",
          icon: null,
          status: Math.random() > 0.05 ? "online" : "warning",
          devices: 2500,
          alerts: Math.random() > 0.9 ? 1 : 0,
          efficiency: 90 + Math.random() * 8,
          color: "text-purple-500",
          image: "smart-bin.jpg",
          realTimeData: {
            fillLevel: 20 + Math.random() * 60,
            temperature: 18 + Math.random() * 4,
            lastUpdate: now
          }
        }
      ]);

      // Update network stats
      setNetworkStats(prev => {
        const onlineDevices = Math.max(14, Math.min(16, prev.onlineDevices + (Math.random() > 0.5 ? 1 : -1)));
        const offlineDevices = prev.totalDevices - onlineDevices - prev.warningDevices;
        
        return {
          ...prev,
          onlineDevices,
          offlineDevices: Math.max(0, offlineDevices),
          warningDevices: Math.max(0, Math.min(3, prev.warningDevices + (Math.random() > 0.8 ? (Math.random() > 0.5 ? 1 : -1) : 0))),
          uptime: Math.max(98, Math.min(100, prev.uptime + (Math.random() - 0.5) * 0.2)),
          signalStrength: Math.max(75, Math.min(95, prev.signalStrength + (Math.random() - 0.5) * 5)),
          packetsReceived: prev.packetsReceived + Math.floor(Math.random() * 10),
          packetsLost: Math.max(0, prev.packetsLost + (Math.random() > 0.9 ? 1 : 0)),
          recentActivity24h: Math.max(1200, Math.min(2000, prev.recentActivity24h + Math.floor((Math.random() - 0.5) * 50))),
          recentActivity7d: Math.max(10000, Math.min(15000, prev.recentActivity7d + Math.floor((Math.random() - 0.5) * 200))),
          totalAlerts: Math.max(0, Math.min(10, prev.totalAlerts + (Math.random() > 0.9 ? (Math.random() > 0.5 ? 1 : -1) : 0))),
          criticalAlerts: Math.max(0, Math.min(3, prev.criticalAlerts + (Math.random() > 0.95 ? (Math.random() > 0.5 ? 1 : -1) : 0))),
          aiAccuracy: Math.max(94, Math.min(99, prev.aiAccuracy + (Math.random() - 0.5) * 0.5))
        };
      });
    };

    // Initial data
    updateData();

    // Update every 3 seconds
    const interval = setInterval(updateData, 3000);
    return () => clearInterval(interval);
  }, []);

  return { systemsData, networkStats }; 

}