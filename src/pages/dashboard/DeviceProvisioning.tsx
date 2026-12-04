import { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  AlertDialog, AlertDialogTrigger, AlertDialogContent, AlertDialogHeader, AlertDialogTitle,
  AlertDialogDescription, AlertDialogFooter, AlertDialogCancel, AlertDialogAction,
} from '@/components/ui/alert-dialog';
import {
  QrCode, Wand2, MapPin, X, Check, ChevronRight, ChevronLeft,
  Droplets, Trash2, Car, RotateCcw, Search, Info,
} from 'lucide-react';
import { DrainageIcon } from '@/components/icons/DrainageIcon';
import { Html5QrcodeScanner } from 'html5-qrcode';
import { toast } from 'sonner';
import LocationPickerDialog from '@/components/LocationPickerDialog';
import {
  getLookupList,
  checkDeviceExists,
  createDevice,
  updateDevice,
  deleteDevice,
  getDeviceProfiles,
  updateChannelPlan,
} from '@/lib/api/deviceProvisioningApi';
import { TANKS_BASE_URL, DUSTBINS_BASE_URL, DRAINAGE_BASE_URL, PARKING_BASE_URL } from '@/helper/base_url';

// ─────────────────────────────────────────────────────────────────────────────
// Device type configuration — maps the dropdown selection to each domain's
// own base URL/route prefix. Intentionally standalone from
// WaterTank.tsx/SmartBinSystem.tsx/DrainageMonitoring.tsx/SmartParking.tsx
// and their *Dialog.tsx components — this page is a separate, unified
// provisioning flow, not a refactor of those.
// ─────────────────────────────────────────────────────────────────────────────

type DeviceType = 'water_tank' | 'dustbin' | 'drainage' | 'parking';
type FlowMode = 'create' | 'update' | null;

const DEVICE_TYPE_CONFIG: Record<DeviceType, { label: string; icon: React.ElementType; apiBase: string }> = {
  water_tank: { label: 'Water Tank', icon: Droplets, apiBase: `${TANKS_BASE_URL}/devices/water-tanks` },
  dustbin: { label: 'Dustbin', icon: Trash2, apiBase: `${DUSTBINS_BASE_URL}/devices/dustbins` },
  drainage: { label: 'Drainage', icon: DrainageIcon, apiBase: `${DRAINAGE_BASE_URL}/devices/drainages` },
  parking: { label: 'Parking Slot', icon: Car, apiBase: `${PARKING_BASE_URL}/devices/parking` },
};

// Both create and update flows visit all 4 steps — update needs Channel
// Selection too, so the current channel can be highlighted and changed
// (which re-applies the channel plan on LORIOT, not just in our DB).
const STEPS = [
  { id: 1, title: 'Scan Device' },
  { id: 2, title: 'Channel Selection' },
  { id: 3, title: 'Meta Data' },
  { id: 4, title: 'Submit' },
];

interface ProvisioningFormData {
  devEUI: string;
  appEUI: string;
  appKey: string;
  deviceTemplateId: number;
  title: string;
  city: string;
  area: string;
  zone: string;
  latitude: number | '';
  longitude: number | '';
  tank_height: number | '';
  tank_capacity: number | '';
  bin_height: number | '';
  fire_alert_threshold_celsius: number | '';
  drain_height: number | '';
  critical_level_percent: number | '';
  parking_tariff_per_hour: number | '';
}

const EMPTY_FORM: ProvisioningFormData = {
  devEUI: '', appEUI: '', appKey: '', deviceTemplateId: 0,
  title: '', city: '', area: '', zone: '',
  latitude: '', longitude: '',
  tank_height: '', tank_capacity: '',
  bin_height: '', fire_alert_threshold_celsius: 60,
  drain_height: '', critical_level_percent: 90,
  parking_tariff_per_hour: '',
};

const generateRandomHex = (length: number): string =>
  Array.from({ length }, () => Math.floor(Math.random() * 16).toString(16).toUpperCase()).join('');

// Debounced lookup of a string list from a domain's cities/areas/zones endpoint.
function useLookupList(url: string | null): string[] {
  const [items, setItems] = useState<string[]>([]);
  useEffect(() => {
    if (!url) { setItems([]); return; }
    const handle = setTimeout(async () => {
      try {
        const res = await getLookupList(url);
        if (res.ok) setItems(await res.json());
      } catch {
        // best-effort lookup; leave previous list on failure
      }
    }, 300);
    return () => clearTimeout(handle);
  }, [url]);
  return items;
}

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
          'provisioning-qr-reader',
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
        <div id="provisioning-qr-reader" className="w-full min-h-[250px]"></div>
      </div>
      <p className="app-metadata-text text-center text-muted-foreground font-medium mt-3">
        Point your camera at the LoRaWAN QR code
      </p>
    </div>
  );
};

const Stepper = ({ steps, currentStep }: { steps: { id: number; title: string }[]; currentStep: number }) => (
  <div className="flex items-center w-full mb-2">
    {steps.map((step, idx) => (
      <div key={step.id} className="flex items-center flex-1 last:flex-none">
        <div className="flex flex-col items-center gap-1.5 min-w-0">
          <div
            className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0 transition-colors ${step.id < currentStep
                ? 'bg-success text-success-foreground'
                : step.id === currentStep
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-muted text-muted-foreground'
              }`}
          >
            {step.id < currentStep ? <Check className="h-4 w-4" /> : step.id}
          </div>
          <span className={`app-metadata-text font-medium text-center leading-tight max-w-[65px] sm:max-w-none ${step.id === currentStep ? 'text-foreground' : 'text-muted-foreground'}`}>
            {step.title}
          </span>
        </div>
        {idx < steps.length - 1 && (
          <div className={`flex-1 h-0.5 mx-1 sm:mx-2 mt-[-18px] ${step.id < currentStep ? 'bg-success' : 'bg-muted'}`} />
        )}
      </div>
    ))}
  </div>
);

const DeviceProvisioning = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [deviceType, setDeviceType] = useState<DeviceType | ''>('');

  useEffect(() => {
    const selected = location.state?.deviceType as DeviceType | undefined;
    if (selected) {
      setDeviceType(selected);
      navigate(location.pathname, {
        replace: true,
        state: null,
      });
    }
  }, [location, navigate]);
  const [step, setStep] = useState(1);
  const [mode, setMode] = useState<FlowMode>(null);
  const [checkingDevice, setCheckingDevice] = useState(false);
  const [formData, setFormData] = useState<ProvisioningFormData>(EMPTY_FORM);
  const [isScanning, setIsScanning] = useState(false);
  const [deviceProfiles, setDeviceProfiles] = useState<any[]>([]);
  const [loadingProfiles, setLoadingProfiles] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [existingChannelName, setExistingChannelName] = useState<string | null>(null);
  const [originalChannelId, setOriginalChannelId] = useState<number | null>(null);
  const [showLocationPicker, setShowLocationPicker] = useState(false);

  const config = deviceType ? DEVICE_TYPE_CONFIG[deviceType] : null;
  const apiBase = config?.apiBase ?? '';

  const handleDeviceTypeChange = (value: string) => {
    setDeviceType(value as DeviceType);
    resetFlow();
  };

  const resetFlow = () => {
    setStep(1);
    setMode(null);
    setFormData(EMPTY_FORM);
    setIsScanning(false);
    setExistingChannelName(null);
    setOriginalChannelId(null);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { id, value, type } = e.target;
    setFormData(prev => {
      if (id === 'city') return { ...prev, city: value, area: '', zone: '' };
      if (id === 'area') return { ...prev, area: value, zone: '' };
      return { ...prev, [id]: type === 'number' ? (value === '' ? '' : Number(value)) : value };
    });
  };

  const handleAutoGenerate = (field: 'appEUI' | 'appKey') => {
    const length = field === 'appEUI' ? 16 : 32;
    setFormData(prev => ({ ...prev, [field]: generateRandomHex(length) }));
    toast.success(`Generated new dummy ${field === 'appEUI' ? 'AppEUI' : 'AppKey'}!`);
  };

  const handleQRScanSuccess = (scannedData: string) => {
    let newDevEUI = formData.devEUI;
    let newAppEUI = formData.appEUI;
    let newAppKey = formData.appKey;
    let autoGenerated = false;

    try {
      const parsed = JSON.parse(scannedData);
      newDevEUI = parsed.devEUI || parsed.deveui || newDevEUI;
      newAppEUI = parsed.appEUI || parsed.appeui || newAppEUI;
      newAppKey = parsed.appKey || parsed.appkey || newAppKey;
    } catch {
      newDevEUI = scannedData.trim();
    }

    if (newDevEUI && newDevEUI.length >= 16 && !newAppEUI && !newAppKey) {
      newAppEUI = generateRandomHex(16);
      newAppKey = generateRandomHex(32);
      autoGenerated = true;
    }

    setFormData(prev => ({ ...prev, devEUI: newDevEUI, appEUI: newAppEUI, appKey: newAppKey }));
    setIsScanning(false);

    toast[autoGenerated ? 'info' : 'success'](
      autoGenerated ? 'Scanned DevEUI. Dummy keys auto-generated!' : 'LoRaWAN credentials scanned successfully!'
    );
  };

  // Maps a /dashboard/{device_id} response's static fields back into the
  // form, per device type — used to prefill the update flow. channel_id
  // becomes the pre-selected value in Step 2's dropdown, so the device's
  // current channel shows highlighted once the profile list loads.
  const prefillFromDashboard = (data: any) => {
    setFormData(prev => ({
      ...prev,
      deviceTemplateId: data.channel_id ?? 0,
      title: data.title ?? '',
      city: data.city ?? '',
      area: data.area ?? '',
      zone: data.zone ?? '',
      latitude: data.location?.latitude ?? 0,
      longitude: data.location?.longitude ?? 0,
      tank_height: data.tank_height ?? prev.tank_height,
      tank_capacity: data.tank_capacity ?? prev.tank_capacity,
      bin_height: data.bin_height ?? prev.bin_height,
      fire_alert_threshold_celsius: data.fire_alert_threshold_celsius ?? prev.fire_alert_threshold_celsius,
      drain_height: data.drain_height ?? prev.drain_height,
      critical_level_percent: data.critical_level_percent ?? prev.critical_level_percent,
      parking_tariff_per_hour: data.parking_tariff_per_hour ?? prev.parking_tariff_per_hour,
    }));
    setExistingChannelName(data.channel_name ?? null);
    setOriginalChannelId(data.channel_id ?? null);
  };

  // --- Step 1 -> Step 2: check whether this DevEUI is already registered ---
  const handleStep1Next = async () => {
    if (!apiBase || !formData.devEUI) return;
    setCheckingDevice(true);
    try {
      const res = await checkDeviceExists(apiBase, formData.devEUI);
      if (res.status === 404) {
        setMode('create');
        setStep(2);
      } else if (res.ok) {
        const data = await res.json();
        prefillFromDashboard(data);
        setMode('update');
        setStep(2);
        toast.info(`"${formData.devEUI}" is already registered — showing its current details for update.`);
      } else {
        throw new Error('Failed to look up device.');
      }
    } catch (e: any) {
      toast.error(e.message || 'Failed to check whether this device already exists.');
    } finally {
      setCheckingDevice(false);
    }
  };

  // --- Step 2: fetch this device type's LORIOT device profiles (both modes
  // — update needs the list too, to highlight/change the current channel) ---
  useEffect(() => {
    if (step !== 2 || !apiBase) return;
    const fetchProfiles = async () => {
      setLoadingProfiles(true);
      try {
        const res = await getDeviceProfiles(apiBase);
        if (res.ok) {
          const data = await res.json();
          setDeviceProfiles(data);
          // Only default to the first profile in create mode — in update
          // mode, formData.deviceTemplateId is already the device's real
          // current channel_id from prefillFromDashboard and must not be
          // overwritten just because the list finished loading after it.
          if (mode === 'create' && data.length > 0 && !formData.deviceTemplateId) {
            setFormData(prev => ({ ...prev, deviceTemplateId: data[0]._id }));
          }
        }
      } catch (error) {
        console.error('Failed to fetch device profiles', error);
      } finally {
        setLoadingProfiles(false);
      }
    };
    fetchProfiles();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, apiBase, mode]);

  // --- Step 3: city/area/zone lookups (zone only used for parking) ---
  const citiesUrl = step === 3 && apiBase ? `${apiBase}/filters` : null;
  const areasUrl = step === 3 && apiBase && formData.city ? `${apiBase}/filters?city=${encodeURIComponent(formData.city)}` : null;
  const zonesUrl = step === 3 && deviceType === 'parking' && formData.city && formData.area
    ? `${apiBase}/filters?city=${encodeURIComponent(formData.city)}&area=${encodeURIComponent(formData.area)}` : null;
  const cities = useLookupList(citiesUrl);
  const areas = useLookupList(areasUrl);
  const zones = useLookupList(zonesUrl);

  const canGoNextFromStep1 = !!formData.devEUI && !!formData.appEUI && !!formData.appKey;
  const canGoNextFromStep2 = !!formData.deviceTemplateId;
  const canGoNextFromStep3 =
    !!formData.title && !!formData.city && !!formData.area &&
    (deviceType !== 'parking' || !!formData.zone);

  const goNext = () => {
    if (step === 1) { handleStep1Next(); return; }
    if (step === 2) { setStep(3); return; }
    setStep(4);
  };
  const goBack = () => setStep(s => Math.max(1, s - 1));

  const buildTypeSpecificFields = () => {
    switch (deviceType) {
      case 'water_tank':
        return {
          tank_height: formData.tank_height === '' ? 0 : Number(formData.tank_height),
          tank_capacity: formData.tank_capacity === '' ? 0 : Number(formData.tank_capacity),
        };
      case 'dustbin':
        return {
          bin_height: formData.bin_height === '' ? 0 : Number(formData.bin_height),
          fire_alert_threshold_celsius: formData.fire_alert_threshold_celsius === '' ? 60 : Number(formData.fire_alert_threshold_celsius),
        };
      case 'drainage':
        return {
          drain_height: formData.drain_height === '' ? 0 : Number(formData.drain_height),
          critical_level_percent: formData.critical_level_percent === '' ? 90 : Number(formData.critical_level_percent),
        };
      case 'parking':
        return {
          zone: formData.zone,
          parking_tariff_per_hour: formData.parking_tariff_per_hour === '' ? 0 : Number(formData.parking_tariff_per_hour),
        };
      default:
        return {};
    }
  };

  const handleCreateSubmit = async () => {
    if (!deviceType || !config) return;
    setSubmitting(true);
    try {
      const selectedProfile = deviceProfiles.find(p => p._id === formData.deviceTemplateId);
      const payload = {
        device_id: formData.devEUI,
        title: formData.title,
        city: formData.city,
        area: formData.area,
        location: {
          latitude: formData.latitude === '' ? 0 : Number(formData.latitude),
          longitude: formData.longitude === '' ? 0 : Number(formData.longitude),
        },
        channel_id: Number(formData.deviceTemplateId),
        channel_name: selectedProfile?.name ?? null,
        devEUI: formData.devEUI,
        appEUI: formData.appEUI,
        appKey: formData.appKey,
        deviceTemplateId: Number(formData.deviceTemplateId),
        ...buildTypeSpecificFields(),
      };

      const res = await createDevice(apiBase, payload);
      const result = await res.json();
      if (!res.ok) throw new Error(result.detail || 'Failed to register device.');
      toast.success(`${config.label} "${formData.title}" (${formData.devEUI}) registered successfully.`);
      const registeredDevEUI = formData.devEUI;
      const DASHBOARD_ROUTES: Record<DeviceType, string> = {
        water_tank: '/water-tank',
        dustbin: '/bin-system',
        drainage: '/drainage',
        parking: '/parking',
      };
      const targetRoute = DASHBOARD_ROUTES[deviceType] || '/water-tank';
      const createdCity = formData.city;
      const createdArea = formData.area;
      resetFlow();
      navigate(targetRoute, {
        state: {
          selectedCity: createdCity,
          selectedArea: createdArea,
          newDevEUI: registeredDevEUI,
        },
      });
    } catch (e: any) {
      toast.error(`Registration failed: ${e.message}`);
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateSubmit = async () => {
    if (!deviceType || !config) return;
    setSubmitting(true);
    try {
      const channelChanged = formData.deviceTemplateId !== originalChannelId;

      // Channel changes have to actually be applied on LORIOT (not just
      // recorded in our DB) — that's a separate call from the metadata
      // PATCH, using the same channel-plan endpoint the *Dialog.tsx edit
      // flows already use.
      if (channelChanged) {
        const cpRes = await updateChannelPlan(apiBase, formData.devEUI, formData.deviceTemplateId);
        if (!cpRes.ok) {
          const cpResult = await cpRes.json();
          throw new Error(cpResult.detail || 'Failed to update channel plan on LORIOT.');
        }
      }

      const selectedProfile = deviceProfiles.find(p => p._id === formData.deviceTemplateId);
      const payload = {
        title: formData.title,
        city: formData.city,
        area: formData.area,
        location: {
          latitude: formData.latitude === '' ? 0 : Number(formData.latitude),
          longitude: formData.longitude === '' ? 0 : Number(formData.longitude),
        },
        // Only sent when actually changed — otherwise omitted so the
        // existing stored channel_id/channel_name stay untouched.
        ...(channelChanged
          ? { channel_id: formData.deviceTemplateId, channel_name: selectedProfile?.name ?? null }
          : {}),
        ...buildTypeSpecificFields(),
      };

      const res = await updateDevice(apiBase, formData.devEUI, payload);
      const result = await res.json();
      if (!res.ok) throw new Error(result.detail || result.message || 'Failed to update device.');
      toast.success(`${config.label} "${formData.devEUI}" updated successfully.`);
      resetFlow();
    } catch (e: any) {
      toast.error(`Update failed: ${e.message}`);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!apiBase || !config) return;
    setSubmitting(true);
    try {
      const res = await deleteDevice(apiBase, formData.devEUI);
      if (!res.ok && res.status !== 204) {
        const result = await res.json();
        throw new Error(result.detail || 'Failed to delete device.');
      }
      toast.success(`${config.label} "${formData.devEUI}" deleted.`);
      resetFlow();
    } catch (e: any) {
      toast.error(`Deletion failed: ${e.message}`);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="space-y-1">
        {/* Breadcrumbs (D-01) */}
        <div className="flex items-center gap-1.5 text-xs text-muted-foreground font-medium mb-1">
          <span>Device Management</span>
          <ChevronRight className="h-3 w-3 text-slate-400" />
          <span className="text-[#0E7390] font-semibold">Provisioning</span>
        </div>
        <h1 className="app-page-title text-2xl font-bold text-foreground">Device Provisioning</h1>
        <p className="text-sm text-muted-foreground">Register, configure OTAA credentials, and provision smart IoT nodes across subsystems</p>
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
              <QrCode className="w-6 h-6 stroke-[2]" />
            </div>
            <div>
              <h3 className="text-base font-bold text-foreground">Choose a Device Subsystem to Begin</h3>
              <p className="text-xs sm:text-sm text-muted-foreground mt-1 leading-relaxed">
                Provision new sensors or update existing OTAA keys, frequency channel plans, and geolocation parameters on LORIOT.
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
              <CardTitle className="app-card-title font-semibold text-foreground">
                {mode === 'update' ? `Updating ${config.label} "${formData.devEUI}"` : `Provisioning a new ${config.label}`}
              </CardTitle>
            </div>
            <CardDescription className="app-body-text text-muted-foreground">
              {mode === 'update'
                ? 'This device is already registered — review and update its details, or remove it entirely.'
                : 'Follow the steps below to register and configure the device on LORIOT.'}
            </CardDescription>
            <div className="pt-4">
              <Stepper steps={STEPS} currentStep={step} />
            </div>
          </CardHeader>
          <CardContent>
            {/* --- Step 1: Scan Device --- */}
            {step === 1 && (
              <div className="space-y-4 max-w-xl">
                <div className="flex justify-between items-center">
                  <Label className="app-body-text font-bold text-primary flex items-center gap-2">
                    <QrCode className="h-4 w-4" /> LoRaWAN Registration (OTAA)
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
                  <Input id="devEUI" value={formData.devEUI} onChange={handleChange} placeholder="e.g. C6E108BBC65B50FB" className="font-mono uppercase" />
                  <p className="app-metadata-text text-muted-foreground">We'll check whether this device is already registered when you click Next.</p>
                </div>
                <div className="grid gap-1">
                  <div className="flex justify-between items-center">
                    <Label htmlFor="appEUI">Application EUI (AppEUI)</Label>
                    <button type="button" onClick={() => handleAutoGenerate('appEUI')} className="text-[#0ea5e9] hover:text-[#0284c7] flex items-center app-metadata-text font-semibold bg-transparent border-none cursor-pointer tracking-wide">
                      <Wand2 className="h-3 w-3 mr-1" /> Autogenerate
                    </button>
                  </div>
                  <Input id="appEUI" value={formData.appEUI} onChange={handleChange} placeholder="e.g. 99A3B4F457EA9357" className="font-mono uppercase" />
                </div>
                <div className="grid gap-1">
                  <div className="flex justify-between items-center">
                    <Label htmlFor="appKey">Application Key (AppKey)</Label>
                    <button type="button" onClick={() => handleAutoGenerate('appKey')} className="text-[#0ea5e9] hover:text-[#0284c7] flex items-center app-metadata-text font-semibold bg-transparent border-none cursor-pointer tracking-wide">
                      <Wand2 className="h-3 w-3 mr-1" /> Autogenerate
                    </button>
                  </div>
                  <Input id="appKey" value={formData.appKey} onChange={handleChange} placeholder="e.g. 457A03F9B60B3D5282A44D65B5BD64DB" className="font-mono uppercase" />
                </div>
              </div>
            )}

            {/* --- Step 2: Channel Selection --- */}
            {step === 2 && (
              <div className="space-y-4 max-w-xl">
                <Label htmlFor="deviceTemplateId">LORIOT Device Template / Channel Plan</Label>
                {mode === 'update' && (
                  <div className="flex items-start gap-2 app-metadata-text text-muted-foreground bg-muted/40 border rounded-md p-3">
                    <Info className="h-4 w-4 shrink-0 mt-0.5" />
                    <span>
                      Currently on{existingChannelName ? ` "${existingChannelName}"` : ' an unrecorded channel'} — pre-selected below.
                      Choosing a different channel here re-applies the channel plan on LORIOT when you update.
                    </span>
                  </div>
                )}
                <Select
                  value={formData.deviceTemplateId.toString()}
                  onValueChange={(val) => setFormData(prev => ({ ...prev, deviceTemplateId: Number(val) }))}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select template..." />
                  </SelectTrigger>
                  <SelectContent>
                    {loadingProfiles ? (
                      <SelectItem value="loading" disabled>Loading templates from network...</SelectItem>
                    ) : deviceProfiles.length === 0 ? (
                      <SelectItem value="0" disabled>No device templates available</SelectItem>
                    ) : (
                      deviceProfiles.map((profile) => (
                        <SelectItem key={profile._id} value={profile._id.toString()}>
                          {profile.name} (ID: {profile._id}){profile.channelPlan?.region ? ` — ${profile.channelPlan.region}` : ''}
                          {mode === 'update' && profile._id === originalChannelId ? ' — current' : ''}
                        </SelectItem>
                      ))
                    )}
                  </SelectContent>
                </Select>
              </div>
            )}

            {/* --- Step 3: Meta Data --- */}
            {step === 3 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-2xl">
                {mode === 'update' && (
                  <div className="col-span-2 flex items-start gap-2 app-metadata-text text-muted-foreground bg-muted/40 border rounded-md p-3">
                    <Info className="h-4 w-4 shrink-0 mt-0.5" />
                    <span>
                      Loaded existing details for "{formData.devEUI}". Editing here updates the device; LoRaWAN keys (AppEUI/AppKey) are unchanged.
                    </span>
                  </div>
                )}

                <div className="col-span-2 grid gap-2">
                  <Label htmlFor="title">Device Name (Custom Title)</Label>
                  <Input id="title" value={formData.title} onChange={handleChange} placeholder="e.g., MTMC-Sensor-01" />
                </div>

                {deviceType === 'parking' && (
                  <div className="col-span-2 grid gap-2">
                    <Label htmlFor="zone">Zone</Label>
                    <Input
                      id="zone" list="provisioning-zones-list" value={formData.zone} onChange={handleChange}
                      placeholder="Select an existing zone or type a new name"
                      disabled={!formData.city || !formData.area}
                    />
                    <datalist id="provisioning-zones-list">
                      {zones.map((z) => <option key={z} value={z} />)}
                    </datalist>
                    {formData.city && formData.area && formData.zone && !zones.includes(formData.zone) && (
                      <p className="app-metadata-text text-muted-foreground">"{formData.zone}" doesn't exist yet — it will be created with this slot.</p>
                    )}
                  </div>
                )}

                {deviceType === 'water_tank' && (
                  <div className="col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="grid gap-2 min-w-0">
                      <Label htmlFor="tank_height" className="leading-snug">Tank Height (cm)</Label>
                      <Input id="tank_height" type="number" min="0" value={formData.tank_height} onChange={handleChange} placeholder="e.g. 500" />
                    </div>
                    <div className="grid gap-2 min-w-0">
                      <Label htmlFor="tank_capacity" className="leading-snug">Tank Capacity (liters)</Label>
                      <Input id="tank_capacity" type="number" min="0" value={formData.tank_capacity} onChange={handleChange} placeholder="e.g. 10000" />
                    </div>
                  </div>
                )}

                {deviceType === 'dustbin' && (
                  <div className="col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="grid gap-2 min-w-0">
                      <Label htmlFor="bin_height" className="leading-snug">Bin Height (cm)</Label>
                      <Input id="bin_height" type="number" min="0" value={formData.bin_height} onChange={handleChange} placeholder="e.g. 120" />
                    </div>
                    <div className="grid gap-2 min-w-0">
                      <Label htmlFor="fire_alert_threshold_celsius" className="leading-snug">Fire Alert Threshold (°C)</Label>
                      <Input id="fire_alert_threshold_celsius" type="number" min="0" value={formData.fire_alert_threshold_celsius} onChange={handleChange} placeholder="e.g. 60" />
                    </div>
                  </div>
                )}

                {deviceType === 'drainage' && (
                  <div className="col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="grid gap-2 min-w-0">
                      <Label htmlFor="drain_height" className="leading-snug">Drain Height (cm)</Label>
                      <Input id="drain_height" type="number" min="0" value={formData.drain_height} onChange={handleChange} placeholder="e.g. 50" />
                    </div>
                    <div className="grid gap-2 min-w-0">
                      <Label htmlFor="critical_level_percent" className="leading-snug">Critical Level (%)</Label>
                      <Input id="critical_level_percent" type="number" min="0" max="100" value={formData.critical_level_percent} onChange={handleChange} placeholder="e.g. 90" />
                    </div>
                  </div>
                )}

                {deviceType === 'parking' && (
                  <div className="col-span-2 grid gap-2">
                    <Label htmlFor="parking_tariff_per_hour">Tariff (per hour)</Label>
                    <Input id="parking_tariff_per_hour" type="number" min="0" step="0.01" value={formData.parking_tariff_per_hour} onChange={handleChange} placeholder="e.g. 20" />
                  </div>
                )}

                <div className="col-span-2 border-t pt-4">
                  <div className="flex justify-between items-center mb-3">
                    <Label className="app-body-text font-bold flex items-center gap-2"><MapPin className="h-4 w-4" /> Location</Label>
                    <Button type="button" variant="outline" size="sm" onClick={() => setShowLocationPicker(true)} className="h-7 px-2 md:h-9 md:px-3 text-sm font-medium shrink-0">
                      <MapPin className="h-3 w-3 md:h-4 md:w-4 mr-2" /> Point on Map
                    </Button>
                  </div>
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="grid gap-2 min-w-0">
                        <Label htmlFor="city">City</Label>
                        <Select value={formData.city} onValueChange={(val) => setFormData(prev => ({ ...prev, city: val, area: '', zone: '' }))}>
                          <SelectTrigger className="w-full">
                            <SelectValue placeholder="Select city" />
                          </SelectTrigger>
                          <SelectContent>
                            {formData.city && !cities.includes(formData.city) && (
                              <SelectItem value={formData.city}>{formData.city}</SelectItem>
                            )}
                            {cities.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="grid gap-2 min-w-0">
                        <Label htmlFor="area">Area/Colony</Label>
                        <Select disabled={!formData.city} value={formData.area} onValueChange={(val) => setFormData(prev => ({ ...prev, area: val, zone: '' }))}>
                          <SelectTrigger className="w-full">
                            <SelectValue placeholder="Select area" />
                          </SelectTrigger>
                          <SelectContent>
                            {formData.area && !areas.includes(formData.area) && (
                              <SelectItem value={formData.area}>{formData.area}</SelectItem>
                            )}
                            {areas.map((a) => <SelectItem key={a} value={a}>{a}</SelectItem>)}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="grid gap-2 min-w-0">
                        <Label htmlFor="latitude">Latitude</Label>
                        <Input id="latitude" type="number" step="any" value={formData.latitude} onChange={handleChange} placeholder="e.g. 16.4456" />
                      </div>
                      <div className="grid gap-2 min-w-0">
                        <Label htmlFor="longitude">Longitude</Label>
                        <Input id="longitude" type="number" step="any" value={formData.longitude} onChange={handleChange} placeholder="e.g. 80.5852" />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* --- Step 4: Submit / Update (Review) --- */}
            {step === 4 && (
              <div className="max-w-2xl space-y-4">
                <div className="grid grid-cols-2 gap-x-4 gap-y-3 app-body-text border rounded-lg p-4 bg-muted/30">
                  <div className="min-w-0"><p className="app-metadata-text text-muted-foreground uppercase">Device Type</p><p className="font-medium truncate">{config.label}</p></div>
                  <div className="min-w-0"><p className="app-metadata-text text-muted-foreground uppercase">DevEUI</p><p className="font-mono truncate">{formData.devEUI}</p></div>
                  <div className="min-w-0">
                    <p className="app-metadata-text text-muted-foreground uppercase">Channel Template</p>
                    <p className="font-medium truncate">
                      {deviceProfiles.find(p => p._id === formData.deviceTemplateId)?.name ?? formData.deviceTemplateId}
                      {mode === 'update' && (
                        formData.deviceTemplateId === originalChannelId
                          ? ' (unchanged)'
                          : ' (changed)'
                      )}
                    </p>
                  </div>
                  <div className="min-w-0"><p className="app-metadata-text text-muted-foreground uppercase">Title</p><p className="font-medium truncate">{formData.title || '—'}</p></div>
                  <div className="min-w-0"><p className="app-metadata-text text-muted-foreground uppercase">Location</p><p className="font-medium truncate">{formData.area}, {formData.city}</p></div>
                  {deviceType === 'parking' && (
                    <div className="min-w-0"><p className="app-metadata-text text-muted-foreground uppercase">Zone</p><p className="font-medium truncate">{formData.zone}</p></div>
                  )}
                  <div className="min-w-0"><p className="app-metadata-text text-muted-foreground uppercase">GPS</p><p className="font-mono app-metadata-text truncate">{formData.latitude}, {formData.longitude}</p></div>
                  {deviceType === 'water_tank' && (
                    <div className="min-w-0"><p className="app-metadata-text text-muted-foreground uppercase">Height / Capacity</p><p className="font-medium truncate">{formData.tank_height} cm / {formData.tank_capacity} L</p></div>
                  )}
                  {deviceType === 'dustbin' && (
                    <div className="min-w-0"><p className="app-metadata-text text-muted-foreground uppercase">Height / Fire Threshold</p><p className="font-medium truncate">{formData.bin_height} cm / {formData.fire_alert_threshold_celsius}°C</p></div>
                  )}
                  {deviceType === 'drainage' && (
                    <div className="min-w-0"><p className="app-metadata-text text-muted-foreground uppercase">Height / Critical Level</p><p className="font-medium truncate">{formData.drain_height} cm / {formData.critical_level_percent}%</p></div>
                  )}
                  {deviceType === 'parking' && (
                    <div className="min-w-0"><p className="app-metadata-text text-muted-foreground uppercase">Tariff</p><p className="font-medium truncate">₹{formData.parking_tariff_per_hour}/hr</p></div>
                  )}
                </div>
                <Badge variant="outline" className="app-metadata-text">
                  {mode === 'update'
                    ? 'Updating will save these changes to the existing device record.'
                    : 'Submitting will register this device on LORIOT and add it to the database.'}
                </Badge>
              </div>
            )}

            {/* --- Step navigation --- */}
            <div className="flex justify-between items-center mt-8 pt-4 border-t max-w-2xl">
              <Button type="button" variant="outline" onClick={goBack} disabled={step === 1} className="h-7 px-2 md:h-9 md:px-3 text-sm font-medium shrink-0">
                <ChevronLeft className="h-3 w-3 md:h-4 md:w-4 mr-1" /> Back
              </Button>
              {step < 4 ? (
                <Button
                  type="button"
                  onClick={goNext}
                  disabled={
                    checkingDevice ||
                    (step === 1 && !canGoNextFromStep1) ||
                    (step === 2 && !canGoNextFromStep2) ||
                    (step === 3 && !canGoNextFromStep3)
                  }
                  className="h-7 px-2 md:h-9 md:px-3 text-sm font-medium shrink-0"
                >
                  {step === 1 && checkingDevice ? (
                    <>Checking... <Search className="h-3 w-3 md:h-4 md:w-4 ml-1 animate-pulse" /></>
                  ) : (
                    <>Next <ChevronRight className="h-3 w-3 md:h-4 md:w-4 ml-1" /></>
                  )}
                </Button>
              ) : (
                <div className="flex gap-2">
                  {mode === 'update' && (
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button type="button" variant="destructive" disabled={submitting} className="h-7 px-2 md:h-9 md:px-3 text-sm font-medium shrink-0">
                          <Trash2 className="h-3 w-3 md:h-4 md:w-4 mr-1" /> Delete Device
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Delete this device?</AlertDialogTitle>
                          <AlertDialogDescription>
                            This permanently removes "{formData.devEUI}" from the {config.label} table and LORIOT. This action cannot be undone.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction onClick={handleDelete}>Delete</AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  )}
                  <Button type="button" variant="outline" onClick={resetFlow} disabled={submitting} className="h-7 px-2 md:h-9 md:px-3 text-sm font-medium shrink-0">
                    <RotateCcw className="h-3 w-3 md:h-4 md:w-4 mr-1" /> Start Over
                  </Button>
                  <Button type="button" onClick={mode === 'update' ? handleUpdateSubmit : handleCreateSubmit} disabled={submitting} className="h-7 px-2 md:h-9 md:px-3 text-sm font-medium shrink-0">
                    {submitting ? (mode === 'update' ? 'Updating...' : 'Registering...') : (mode === 'update' ? 'Update Device' : 'Submit')}
                  </Button>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      <LocationPickerDialog
        open={showLocationPicker}
        onClose={() => setShowLocationPicker(false)}
        initialLatitude={formData.latitude}
        initialLongitude={formData.longitude}
        onSetLocation={({ latitude, longitude, city, area }) => {
          setFormData(prev => ({
            ...prev,
            latitude,
            longitude,
            city: city || prev.city,
            area: area || prev.area,
            zone: '',
          }));
        }}
      />
    </div>
  );
};

export default DeviceProvisioning;
