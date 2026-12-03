import React, { useState, useEffect } from 'react';
import { MapPin, Wifi, WifiOff, AlertTriangle, Activity, Filter, Search } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import GoogleMap from './Maps';
import PageHeader from '@/components/PageHeader';

interface Device {
  id: string;
  name: string;
  type: 'water' | 'parking' | 'drainage' | 'bin';
  status: 'online' | 'offline' | 'warning';
  location: { lat: number; lng: number };
  battery: number;
  lastSeen: string;
  data: Record<string, unknown>;
}

const DeviceMap: React.FC = () => {
  const [devices, setDevices] = useState<Device[]>([]);
  const [filter, setFilter] = useState<string>('all');
  const [search, setSearch] = useState<string>('');

  const deviceTypes = [
    { value: 'all', label: 'All Devices' },
    { value: 'water', label: 'Water Tanks' },
    { value: 'parking', label: 'Parking Sensors' },
    { value: 'drainage', label: 'Drainage Monitors' },
    { value: 'bin', label: 'Smart Bins' }
  ];

  useEffect(() => {
    // Simulate real-time device data
    const mockDevices: Device[] = [
      {
        id: 'WT001', name: 'Water Tank A-1', type: 'water', status: 'online',
        location: { lat: 16.4456, lng: 80.5852 }, battery: 85, lastSeen: '2 min ago',
        data: { level: 75, temperature: 22, pressure: 2.1 }
      },
      {
        id: 'WT002', name: 'Water Tank B-2', type: 'water', status: 'warning',
        location: { lat: 16.4820, lng: 80.6097 }, battery: 92, lastSeen: '1 min ago',
        data: { level: 18, temperature: 24, pressure: 1.8 }
      },
      {
        id: 'PK001', name: 'Parking Zone 1', type: 'parking', status: 'online',
        location: { lat: 16.4307, lng: 80.5522 }, battery: 78, lastSeen: '30 sec ago',
        data: { occupied: 45, total: 60, turnover: 2.3 }
      },
      {
        id: 'DR001', name: 'Drain Monitor A', type: 'drainage', status: 'offline',
        location: { lat: 16.4633, lng: 80.5790 }, battery: 15, lastSeen: '2 hours ago',
        data: { flow: 0, level: 30, blockage: true }
      },
      {
        id: 'BN001', name: 'Smart Bin Plaza', type: 'bin', status: 'online',
        location: { lat: 16.4408, lng: 80.6184 }, battery: 67, lastSeen: '45 sec ago',
        data: { fill: 82, weight: 45, collections: 12 }
      }
    ];

    setDevices(mockDevices);

    // Simulate real-time updates
    const interval = setInterval(() => {
      setDevices(prev => prev.map(device => ({
        ...device,
        battery: Math.max(10, device.battery - Math.random() * 2),
        lastSeen: Math.random() > 0.7 ? 'Just now' : device.lastSeen
      })));
    }, 5000);

    return () => clearInterval(interval);
  }, []);

  const filteredDevices = devices.filter(device => {
    const matchesFilter = filter === 'all' || device.type === filter;
    const matchesSearch = device.name.toLowerCase().includes(search.toLowerCase()) ||
      device.id.toLowerCase().includes(search.toLowerCase());
    return matchesFilter && matchesSearch;
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'online': return 'bg-metrics-online text-success-foreground';
      case 'offline': return 'bg-metrics-offline text-destructive-foreground';
      case 'warning': return 'bg-metrics-warning text-warning-foreground';
      default: return 'bg-muted text-muted-foreground';
    }
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'water': return '💧';
      case 'parking': return '🚗';
      case 'drainage': return '🌊';
      case 'bin': return '🗑️';
      default: return '📍';
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader
        title="Device Map"
        titleClassName="text-[#0E7390] dark:text-[#38bdf8] font-bold"
        subtitle="Real-time monitoring of all LoRa devices across the city"
      />

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search devices..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10"
          />
        </div>
        <Select value={filter} onValueChange={setFilter}>
          <SelectTrigger className="w-full sm:w-48">
            <Filter className="h-4 w-4 mr-2" />
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {deviceTypes.map(type => (
              <SelectItem key={type.value} value={type.value}>
                {type.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Map Visualization */}
      <Card className="col-span-full border border-[rgba(8,166,195,0.2)] dark:border-2 dark:border-[#0096C7]/50 dark:border-t-2 dark:border-t-[#00A3FF] rounded-[14px] bg-white dark:bg-gradient-to-b dark:from-[#061C35] dark:to-[#041324] shadow-[0_4px_16px_-2px_rgba(8,183,194,0.08),0_2px_6px_-1px_rgba(0,0,0,0.03)] dark:shadow-[0_0_16px_rgba(0,150,200,0.18)] overflow-hidden">
        <CardHeader>
          <CardTitle className="relative pl-3.5 font-bold text-[#0E7390] dark:text-[#38bdf8] flex items-center gap-2 before:content-[''] before:absolute before:left-0 before:top-[15%] before:bottom-[15%] before:w-1 before:rounded-full before:bg-gradient-to-b before:from-[#10B981] before:to-[#08B7C2]">
            <MapPin className="h-5 w-5 text-[#08B7C2]" />
            Interactive City Map
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-96 bg-gradient-to-br from-blue-100 to-indigo-100 dark:from-blue-900 dark:to-indigo-900 rounded-lg relative overflow-hidden">
            {/* Map Grid Background */}



            <div>
              <GoogleMap
                locations={filteredDevices.map(d => ({
                  latitude: d.location.lat,
                  longitude: d.location.lng,
                  name: d.name,
                  type: (d.type === 'water' ? 'tank' : d.type === 'drainage' ? 'drain' : d.type) as 'tank' | 'bin' | 'drain' | 'parking'
                }))}
              />
            </div>



            {/* Device Markers */}
            {filteredDevices.map((device, index) => (
              <div
                key={device.id}
                className="absolute animate-scale-in"
                style={{
                  left: `${20 + (index * 15) % 60}%`,
                  top: `${20 + (index * 20) % 60}%`,
                }}
              >
                <div className="relative group cursor-pointer">
                  <div className={`w-8 h-8 rounded-full border-2 border-white shadow-lg flex items-center justify-center text-sm ${getStatusColor(device.status)}`}>
                    {getTypeIcon(device.type)}
                  </div>

                  {/* Pulse Animation for Online Devices */}
                  {device.status === 'online' && (
                    <div className="absolute inset-0 rounded-full bg-metrics-online animate-ping opacity-20" />
                  )}

                  {/* Tooltip */}
                  <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 opacity-0 group-hover:opacity-100 transition-opacity bg-background border border-border rounded-lg p-3 shadow-lg z-10 w-48">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-medium app-body-text">{device.name}</span>
                        <Badge className={getStatusColor(device.status)}>
                          {device.status}
                        </Badge>
                      </div>
                      <div className="app-metadata-text text-muted-foreground space-y-1">
                        <div>ID: {device.id}</div>
                        <div>Battery: {device.battery.toFixed(0)}%</div>
                        <div>Last seen: {device.lastSeen}</div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))}

            {/* Legend */}
            <div className="absolute bottom-4 right-4 bg-white/95 dark:bg-[#1B3439] backdrop-blur-md rounded-[10px] p-3 border border-[rgba(8,166,195,0.25)] dark:border-[rgba(45,212,191,0.18)] shadow-[0_4px_14px_rgba(0,0,0,0.12)] dark:shadow-[0_4px_18px_rgba(0,0,0,0.5)] z-20">
              <div className="app-body-text font-medium mb-2">Device Status</div>
              <div className="space-y-1 app-metadata-text">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-metrics-online" />
                  <span>Online</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-metrics-warning" />
                  <span>Warning</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-metrics-offline" />
                  <span>Offline</span>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Device List */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredDevices.map((device) => (
          <Card key={device.id} className="border border-[rgba(8,166,195,0.18)] dark:border dark:border-[#0096C7]/50 border-t-[3.5px] border-t-[#08B7C2] dark:border-t-2 dark:border-t-[#00A3FF] hover:border-t-[#0BB8A1] dark:hover:border-[#00D2FF]/80 rounded-xl bg-white dark:bg-gradient-to-b dark:from-[#071F3B] dark:to-[#05152A] shadow-[0_2px_10px_-2px_rgba(8,183,194,0.06)] hover:shadow-[0_8px_24px_-2px_rgba(8,183,194,0.18)] dark:shadow-[0_0_16px_rgba(0,150,200,0.18)] transition-all duration-200">
            <CardContent className="p-6">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h3 className="font-semibold text-foreground">{device.name}</h3>
                  <p className="app-body-text text-muted-foreground">{device.id}</p>
                </div>
                <Badge className={getStatusColor(device.status)}>
                  {device.status}
                </Badge>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="app-body-text text-muted-foreground">Battery</span>
                  <span className="app-body-text font-medium">{device.battery.toFixed(0)}%</span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="app-body-text text-muted-foreground">Last Seen</span>
                  <span className="app-body-text font-medium">{device.lastSeen}</span>
                </div>

                <div className="pt-2 border-t border-border">
                  <div className="app-metadata-text text-muted-foreground mb-2">Device Data:</div>
                  {Object.entries(device.data).map(([key, value]) => (
                    <div key={key} className="flex justify-between app-metadata-text">
                      <span className="capitalize">{key}:</span>
                      <span>{typeof value === 'boolean' ? (value ? 'Yes' : 'No') : String(value)}</span>
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
};

export default DeviceMap;