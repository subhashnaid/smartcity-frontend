import { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { QrCode, X, Send, Droplets, Trash2, Car, ChevronRight, ChevronLeft } from 'lucide-react';
import { DrainageIcon } from '@/components/icons/DrainageIcon';
import { Html5QrcodeScanner } from 'html5-qrcode';
import { toast } from 'sonner';
import { sendDeviceDownlink } from '@/lib/api/deviceConfigurationApi';
import { TANKS_BASE_URL, DUSTBINS_BASE_URL, DRAINAGE_BASE_URL, PARKING_BASE_URL } from '@/helper/base_url';

// ─────────────────────────────────────────────────────────────────────────────
// Standalone downlink-configuration flow — separate from the four existing
// domain tabs and their *Dialog.tsx components, same as DeviceProvisioning.tsx.
// ─────────────────────────────────────────────────────────────────────────────

type DeviceType = 'water_tank' | 'dustbin' | 'drainage' | 'parking';

const DEVICE_TYPE_CONFIG: Record<DeviceType, { label: string; icon: React.ElementType; apiBase: string }> = {
  water_tank: { label: 'Water Tank', icon: Droplets, apiBase: `${TANKS_BASE_URL}/devices/water-tanks` },
  dustbin: { label: 'Dustbin', icon: Trash2, apiBase: `${DUSTBINS_BASE_URL}/devices/dustbins` },
  drainage: { label: 'Drainage', icon: DrainageIcon, apiBase: `${DRAINAGE_BASE_URL}/devices/drainages` },
  parking: { label: 'Parking Slot', icon: Car, apiBase: `${PARKING_BASE_URL}/devices/parking` },
};

const QRScannerWidget = ({ onScanSuccess, onCancel }: { onScanSuccess: (data: string) => void; onCancel: () => void }) => {
  useEffect(() => {
    let html5QrcodeScanner: any = null;

    const initializeScanner = () => {
      if (!window.isSecureContext) {
        toast.error('Camera scanning requires localhost or HTTPS.');
        onCancel();
        return;
      }
      if (!navigator.mediaDevices?.getUserMedia) {
        toast.error('Camera access is not supported in this browser.');
        onCancel();
        return;
      }
      try {
        html5QrcodeScanner = new Html5QrcodeScanner(
          'device-config-qr-reader',
          { fps: 10, qrbox: { width: 250, height: 250 } },
          false
        );
        html5QrcodeScanner.render(
          (decodedText: string) => {
            onScanSuccess(decodedText);
            if (html5QrcodeScanner) html5QrcodeScanner.clear();
          },
          (_errorMessage: string) => { }
        );
      } catch (error) {
        console.error('QR scanner initialization failed', error);
        toast.error('Camera scanner could not be started. Please allow camera access and retry.');
        onCancel();
      }
    };

    initializeScanner();

    return () => {
      if (html5QrcodeScanner) {
        try { html5QrcodeScanner.clear(); } catch (e) { console.error('Cleanup error', e); }
      }
    };
  }, [onScanSuccess, onCancel]);

  return (
    <div className="bg-slate-100 dark:bg-slate-900 p-4 rounded-lg border-2 border-dashed border-slate-300 dark:border-slate-700 flex flex-col items-center justify-center mb-4 relative">
      <Button
        variant="ghost" size="icon"
        className="absolute top-2 right-2 h-8 w-8 bg-background/50 hover:bg-background/80 z-20 rounded-full shadow-sm"
        onClick={onCancel}
      >
        <X className="h-4 w-4" />
      </Button>
      <div className="w-full max-w-[300px] bg-black rounded-lg overflow-hidden relative shadow-inner">
        <div id="device-config-qr-reader" className="w-full min-h-[250px]"></div>
      </div>
      <p className="app-metadata-text text-center text-muted-foreground font-medium mt-3">
        Point your camera at the LoRaWAN QR code
      </p>
    </div>
  );
};

const DeviceConfig = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [deviceType, setDeviceType] = useState<DeviceType | ''>('');
  const [devEUI, setDevEUI] = useState('');
  const [euiConfirmed, setEuiConfirmed] = useState(false);
  const [isScanning, setIsScanning] = useState(false);

  // Arriving straight from a just-completed device registration (Device
  // Provisioning hands off here) — pre-fill the device and skip the manual
  // EUI-entry step.
  useEffect(() => {
    const incomingType = location.state?.deviceType as DeviceType | undefined;
    const incomingEUI = location.state?.devEUI as string | undefined;
    if (incomingType && incomingEUI) {
      setDeviceType(incomingType);
      setDevEUI(incomingEUI);
      setEuiConfirmed(true);
      navigate(location.pathname, { replace: true, state: null });
    }
  }, [location, navigate]);

  const [port, setPort] = useState<number | ''>(2);
  const [priority, setPriority] = useState(0);
  const [confirmed, setConfirmed] = useState(false);
  const [sending, setSending] = useState(false);

  // New configuration options
  const [resetDevice, setResetDevice] = useState(false);
  const [alarmInterval, setAlarmInterval] = useState('');

  const config = deviceType ? DEVICE_TYPE_CONFIG[deviceType] : null;
  const apiBase = config?.apiBase ?? '';

  const resetDeviceSelection = () => {
    setDevEUI('');
    setEuiConfirmed(false);
    setIsScanning(false);
    setPort(2);
    setPriority(0);
    setResetDevice(false);
    setAlarmInterval('');
    setConfirmed(false);
  };

  const handleDeviceTypeChange = (value: string) => {
    setDeviceType(value as DeviceType);
    resetDeviceSelection();
  };

  const handleQRScanSuccess = (scannedData: string) => {
    let scannedEUI = scannedData.trim();
    try {
      const parsed = JSON.parse(scannedData);
      scannedEUI = parsed.devEUI || parsed.deveui || scannedEUI;
    } catch {
      // plain-text QR — use as-is
    }
    setDevEUI(scannedEUI);
    setIsScanning(false);
    toast.success('Device EUI scanned successfully!');
  };

  const getOperationModeHex = (type: DeviceType): string => {
    switch (type) {
      case 'dustbin': return '00';    // Smart Bin
      case 'drainage': return '01';   // Drainage
      case 'parking': return '02';    // Parking
      case 'water_tank': return '03'; // Water Tank
      default: return '';
    }
  };

  const generatePayload = (): string => {
    let generatedPayload = '';

    // 1. Reset Device (if selected)
    if (resetDevice) {
      generatedPayload += 'FF00';
    }

    // 2. Operation Mode (derived from Device Type)
    if (deviceType) {
      const modeHex = getOperationModeHex(deviceType);
      if (modeHex) {
        generatedPayload += `0101${modeHex}`;
      }
    }

    // 3. Alarm Interval (if provided and valid)
    if (alarmInterval !== '') {
      const minutes = Number(alarmInterval);
      if (!isNaN(minutes) && minutes >= 1 && minutes <= 180) {
        // Convert to 2-digit hex
        let hexMinutes = minutes.toString(16).toUpperCase();
        if (hexMinutes.length === 1) hexMinutes = '0' + hexMinutes;
        generatedPayload += `0201${hexMinutes}`;
      }
    }

    return generatedPayload;
  };

  const handleSendDownlink = async () => {
    if (!apiBase || !devEUI) return;

    // Validate Alarm Interval if provided
    if (alarmInterval !== '') {
      const minutes = Number(alarmInterval);
      if (isNaN(minutes) || minutes < 1 || minutes > 180) {
        toast.error('Alarm Interval must be between 1 and 180 minutes.');
        return;
      }
    }

    const payload = generatePayload();
    if (!payload) {
      toast.error('Payload cannot be empty.');
      return;
    }

    setSending(true);
    try {
      const res = await sendDeviceDownlink(apiBase, devEUI, { port: Number(port) || 2, priority, confirmed, data: payload });
      const result = await res.json();
      if (!res.ok) throw new Error(result.detail || 'Failed to enqueue downlink.');
      toast.success(result.message || `Downlink enqueued for ${devEUI}.`);

      // Clear options on success
      setResetDevice(false);
      setAlarmInterval('');
    } catch (e: any) {
      toast.error(`Downlink failed: ${e.message}`);
    } finally {
      setSending(false);
    }
  };

  const isIntervalValid = alarmInterval === '' || (Number(alarmInterval) >= 1 && Number(alarmInterval) <= 180);
  const currentPayload = generatePayload();

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="space-y-1">
        {/* Breadcrumbs (D-01) */}
        <div className="flex items-center gap-1.5 text-xs text-muted-foreground font-medium mb-1">
          <span>Device Management</span>
          <ChevronRight className="h-3 w-3 text-slate-400" />
          <span className="text-[#0E7390] font-semibold">Device Config</span>
        </div>
        <h1 className="app-page-title text-2xl font-bold text-foreground">Device Configuration</h1>
        <p className="text-sm text-muted-foreground">Send downlink commands and configure operational parameters for registered devices</p>
      </div>

      <Card>
        <CardContent className="pt-6">
          <div className="grid gap-2 max-w-sm">
            <Label htmlFor="deviceType" className="text-sm font-semibold text-foreground">Select Subsystem Device Type</Label>
            <Select value={deviceType} onValueChange={handleDeviceTypeChange}>
              <SelectTrigger className="w-full h-10 border-slate-300 dark:border-slate-700 bg-card text-foreground">
                <SelectValue placeholder="Select a device type..." />
              </SelectTrigger>
              <SelectContent className="bg-card border-border shadow-lg z-50">
                {Object.entries(DEVICE_TYPE_CONFIG).map(([key, cfg]) => (
                  <SelectItem key={key} value={key}>{cfg.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {!deviceType && (
        <Card className="border border-dashed border-slate-300 dark:border-slate-700 bg-card/60 p-6 sm:p-8">
          <div className="text-center max-w-xl mx-auto space-y-4">
            <div className="w-12 h-12 rounded-full bg-[#0E7390]/10 text-[#0E7390] flex items-center justify-center mx-auto">
              <Send className="w-6 h-6 stroke-[2]" />
            </div>
            <div>
              <h3 className="text-base font-bold text-foreground">Select a Device Subsystem to Transmit Downlinks</h3>
              <p className="text-xs sm:text-sm text-muted-foreground mt-1 leading-relaxed">
                Transmit payload commands to registered sensors on LORIOT to adjust reporting intervals, threshold limits, and sensor calibration.
              </p>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
              {Object.entries(DEVICE_TYPE_CONFIG).map(([key, cfg]) => {
                const Icon = cfg.icon;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => handleDeviceTypeChange(key as DeviceType)}
                    className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:border-[#0E7390] hover:bg-[#0E7390]/5 flex flex-col items-center justify-center gap-2 transition-all cursor-pointer group"
                  >
                    <Icon className="w-5 h-5 text-slate-500 group-hover:text-[#0E7390] transition-colors" />
                    <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 group-hover:text-[#0E7390] transition-colors">
                      {cfg.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </Card>
      )}

      {deviceType && config && (
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <config.icon className="h-5 w-5 text-primary" />
              <CardTitle className="app-card-title font-semibold text-foreground">Downlink to {config.label}</CardTitle>
            </div>
            <CardDescription className="app-body-text text-muted-foreground">
              {euiConfirmed ? `Sending a downlink to "${devEUI}".` : 'Scan or enter the Device EUI to configure a downlink.'}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {!euiConfirmed ? (
              <div className="space-y-4 max-w-xl">
                <div className="flex justify-between items-center">
                  <Label className="app-body-text font-bold text-primary flex items-center gap-2">
                    <QrCode className="h-4 w-4" /> Device EUI
                  </Label>
                  {!isScanning && (
                    <Button type="button" variant="secondary" size="sm" onClick={() => setIsScanning(true)} className="h-7 px-2 md:h-9 md:px-3 text-sm font-medium shrink-0">
                      <QrCode className="h-3 w-3 md:h-4 md:w-4 mr-2" /> Scan QR
                    </Button>
                  )}
                </div>

                {isScanning && <QRScannerWidget onScanSuccess={handleQRScanSuccess} onCancel={() => setIsScanning(false)} />}

                <div className="grid gap-1">
                  <Label htmlFor="devEUI">Device EUI (DevEUI)</Label>
                  <Input id="devEUI" value={devEUI} onChange={(e) => setDevEUI(e.target.value)} placeholder="e.g. C6E108BBC65B50FB" className="font-mono uppercase" />
                </div>

                <div className="flex justify-end pt-2">
                  <Button type="button" onClick={() => setEuiConfirmed(true)} disabled={!devEUI} className="h-7 px-2 md:h-9 md:px-3 text-sm font-medium shrink-0">
                    Next <ChevronRight className="h-3 w-3 md:h-4 md:w-4 ml-1" />
                  </Button>
                </div>
              </div>
            ) : (
              <div className="space-y-4 max-w-xl">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="grid gap-2 min-w-0">
                    <Label htmlFor="port">Port (1-223)</Label>
                    <Input id="port" type="number" min={1} max={223} value={port} onChange={(e) => setPort(e.target.value === '' ? '' : Number(e.target.value))} />
                  </div>
                  <div className="grid gap-2 min-w-0">
                    <Label htmlFor="priority">Priority</Label>
                    <Select value={priority.toString()} onValueChange={(value) => setPriority(Number(value))}>
                      <SelectTrigger className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="0">0 (Lowest)</SelectItem>
                        <SelectItem value="1">1</SelectItem>
                        <SelectItem value="2">2 (Highest)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {/* Configuration Options Section */}
                <div className="grid gap-4 p-4 border rounded-md bg-slate-50 dark:bg-slate-900/50">
                  <Label className="app-body-text font-semibold">Payload Configuration</Label>

                  <div className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      id="resetDevice"
                      checked={resetDevice}
                      onChange={(e) => setResetDevice(e.target.checked)}
                      className="h-4 w-4 rounded border-gray-300 text-[#0ea5e9] focus:ring-[#0ea5e9] cursor-pointer"
                    />
                    <Label htmlFor="resetDevice" className="cursor-pointer font-normal">Reset Device (Appends FF00)</Label>
                  </div>

                  <div className="grid gap-2">
                    <Label htmlFor="alarmInterval">Alarm Interval (minutes)</Label>
                    <Input
                      id="alarmInterval"
                      type="number"
                      min={1}
                      max={180}
                      value={alarmInterval}
                      onChange={(e) => setAlarmInterval(e.target.value)}
                      placeholder="e.g. 15 (Optional, 1 to 180)"
                    />
                    {!isIntervalValid && (
                      <span className="app-metadata-text text-rose-500 dark:text-rose-400">Alarm Interval must be between 1 and 180.</span>
                    )}
                  </div>

                  <div className="pt-2 border-t mt-2">
                    <div className="app-body-text text-muted-foreground flex items-center justify-between">
                      <span className="font-semibold">Generated Payload:</span>
                      <span className="font-mono text-primary font-bold">{currentPayload || 'None'}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    id="confirmed"
                    checked={confirmed}
                    onChange={(e) => setConfirmed(e.target.checked)}
                    className="h-4 w-4 rounded border-gray-300 text-[#0ea5e9] focus:ring-[#0ea5e9] cursor-pointer"
                  />
                  <Label htmlFor="confirmed" className="cursor-pointer">Require confirmation</Label>
                </div>

                <div className="flex justify-between items-center pt-4 border-t">
                  <Button type="button" variant="outline" onClick={() => setEuiConfirmed(false)} className="h-7 px-2 md:h-9 md:px-3 text-sm font-medium shrink-0">
                    <ChevronLeft className="h-3 w-3 md:h-4 md:w-4 mr-1" /> Back
                  </Button>
                  <Button
                    type="button"
                    onClick={handleSendDownlink}
                    disabled={sending || !isIntervalValid || !currentPayload}
                    className="h-7 px-2 md:h-9 md:px-3 text-sm font-medium shrink-0"
                  >
                    <Send className="h-3 w-3 md:h-4 md:w-4 mr-1" /> {sending ? 'Sending...' : 'Send Downlink'}
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default DeviceConfig;