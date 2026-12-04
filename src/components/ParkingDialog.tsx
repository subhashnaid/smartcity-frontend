import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { MapPin, Crosshair, Plus, Edit, Trash2, QrCode, X, Wand2, Send } from 'lucide-react';
import { Html5QrcodeScanner } from 'html5-qrcode';
import { PARKING_BASE_URL } from '@/helper/base_url';
import { fetchLookupList, getDeviceProfiles, updateChannelPlan, sendSlotDownlink, fetchZoneSlots, createSlot, updateSlot, deleteSlot } from '@/lib/api/parkingApi';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';

const API_BASE = `${PARKING_BASE_URL}/devices/parking`;

// --- Types ---

export interface SlotFormData {
  devEUI: string; // also serves as device_id (the Postgres primary key)
  appEUI: string;
  appKey: string;
  deviceTemplateId: number;
  title: string;
  city: string;
  area: string;
  zone: string;
  latitude: number;
  longitude: number;
  parking_tariff_per_hour: number;
}

interface ZoneLock {
  city: string;
  area: string;
  zone: string;
}

interface ZoneSlot {
  device_id: string;
  title?: string;
  city: string;
  area: string;
  zone: string;
  location: { latitude: number; longitude: number };
  parking_tariff_per_hour: number;
  booking_status?: string;
  raw_metrics: { occupied: boolean; battery_percent: number; device_status: string };
}

// --- LoRaWAN helpers (mirrors WaterTankDialog.tsx) ---

const generateRandomHex = (length: number): string =>
  Array.from({ length }, () => Math.floor(Math.random() * 16).toString(16).toUpperCase()).join('');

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
          "parking-qr-reader",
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
        try {
          html5QrcodeScanner.clear();
        } catch (e) {
          console.error("Cleanup error", e);
        }
      }
    };
  }, [onScanSuccess, onCancel]);

  return (
    <div className="bg-slate-100 dark:bg-slate-900 p-4 rounded-lg border-2 border-dashed border-slate-300 dark:border-slate-700 flex flex-col items-center justify-center mb-4 relative">
      <Button
        variant="ghost"
        size="icon"
        className="absolute top-2 right-2 h-8 w-8 bg-background/50 hover:bg-background/80 z-20 rounded-full shadow-sm"
        onClick={onCancel}
      >
        <X className="h-4 w-4" />
      </Button>
      <div className="w-full max-w-[300px] bg-black rounded-lg overflow-hidden relative shadow-inner">
        <div id="parking-qr-reader" className="w-full min-h-[250px]"></div>
      </div>
      <p className="app-metadata-text text-center text-muted-foreground font-medium mt-3">
        Point your camera at the LoRaWAN QR code
      </p>
    </div>
  );
};

// --- Debounced lookup of a string list from a /parking filter endpoint ---
function useLookupList(url: string | null): string[] {
  const [items, setItems] = useState<string[]>([]);

  useEffect(() => {
    if (!url) {
      setItems([]);
      return;
    }
    const handle = setTimeout(async () => {
      try {
        const res = await fetchLookupList(url);
        if (res.ok) setItems(await res.json());
      } catch {
        // best-effort lookup; leave previous list on failure
      }
    }, 300);
    return () => clearTimeout(handle);
  }, [url]);

  return items;
}

// --- Single slot device create/edit form ---

interface ParkingSlotFormDialogProps {
  trigger: React.ReactNode;
  mode: 'create' | 'edit';
  slotData?: Partial<SlotFormData> & { device_id?: string };
  /** When set, city/area/zone are pre-filled and locked (adding a slot to a known zone). */
  lockedZone?: ZoneLock;
  onSubmit: (data: SlotFormData) => Promise<void> | void;
}

export function ParkingSlotFormDialog({ trigger, mode, slotData, lockedZone, onSubmit }: ParkingSlotFormDialogProps) {
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [deviceProfiles, setDeviceProfiles] = useState<any[]>([]);
  const [loadingProfiles, setLoadingProfiles] = useState(false);

  // --- Downlink state (edit mode) ---
  const [dlPort, setDlPort] = useState<number | ''>(2);
  const [dlPriority, setDlPriority] = useState<number>(0);
  const [dlPayload, setDlPayload] = useState<string>('');
  const [dlConfirmed, setDlConfirmed] = useState<boolean>(false);
  const [dlSending, setDlSending] = useState<boolean>(false);

  // --- Channel plan update state (edit mode) ---
  const [cpTemplateId, setCpTemplateId] = useState<number>(0);
  const [cpProfiles, setCpProfiles] = useState<any[]>([]);
  const [cpLoadingProfiles, setCpLoadingProfiles] = useState(false);
  const [cpUpdating, setCpUpdating] = useState(false);

  type SlotFormState = Omit<SlotFormData, 'parking_tariff_per_hour' | 'latitude' | 'longitude'> & {
    parking_tariff_per_hour: number | '';
    latitude: number | '';
    longitude: number | '';
  };

  const extractInitialState = (): SlotFormState => ({
    devEUI: slotData?.device_id || slotData?.devEUI || '',
    appEUI: slotData?.appEUI || '',
    appKey: slotData?.appKey || '',
    deviceTemplateId: slotData?.deviceTemplateId || 0,
    title: slotData?.title || '',
    city: lockedZone?.city ?? slotData?.city ?? '',
    area: lockedZone?.area ?? slotData?.area ?? '',
    zone: lockedZone?.zone ?? slotData?.zone ?? '',
    latitude: slotData?.latitude ?? '',
    longitude: slotData?.longitude ?? '',
    parking_tariff_per_hour: slotData?.parking_tariff_per_hour ?? (mode === 'edit' ? 0 : ''),
  });

  const [formData, setFormData] = useState<SlotFormState>(extractInitialState());
  const zoneIsLocked = !!lockedZone;

  // Fetched regardless of zoneIsLocked — the City/Area <select> elements
  // need a matching <option> to actually display the locked value; without
  // this, they'd silently fall back to the empty placeholder even though
  // formData.city/area is set correctly.
  const citiesUrl = open ? `${API_BASE}/filters` : null;
  const areasUrl = open && formData.city
    ? `${API_BASE}/filters?city=${encodeURIComponent(formData.city)}` : null;
  const zonesUrl = open && !zoneIsLocked && formData.city && formData.area
    ? `${API_BASE}/filters?city=${encodeURIComponent(formData.city)}&area=${encodeURIComponent(formData.area)}` : null;

  const cities = useLookupList(citiesUrl);
  const areas = useLookupList(areasUrl);
  const zones = useLookupList(zonesUrl);

  const handleOpenChange = (isOpen: boolean) => {
    setOpen(isOpen);
    if (isOpen) {
      setFormData(extractInitialState());
      setIsScanning(false);
      setDlPayload('');
    }
  };

  // --- Fetch LORIOT device profiles (create: template picker; edit: channel-plan section) ---
  useEffect(() => {
    if (open && mode === 'create') {
      const fetchProfiles = async () => {
        setLoadingProfiles(true);
        try {
          const response = await getDeviceProfiles();
          if (response.ok) {
            const data = await response.json();
            setDeviceProfiles(data);
            if (data.length > 0) setFormData(prev => ({ ...prev, deviceTemplateId: data[0]._id }));
          }
        } catch (error) {
          console.error("Failed to fetch device profiles", error);
        } finally {
          setLoadingProfiles(false);
        }
      };
      fetchProfiles();
    }
    if (open && mode === 'edit') {
      const fetchCpProfiles = async () => {
        setCpLoadingProfiles(true);
        try {
          const response = await getDeviceProfiles();
          if (response.ok) {
            const data = await response.json();
            setCpProfiles(data);
            if (data.length > 0) setCpTemplateId(data[0]._id);
          }
        } catch (error) {
          console.error("Failed to fetch device profiles for channel plan", error);
        } finally {
          setCpLoadingProfiles(false);
        }
      };
      fetchCpProfiles();
    }
  }, [open, mode]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { id, value, type } = e.target;

    setFormData(prev => {
      if (id === 'city') {
        return { ...prev, city: value, area: '', zone: '' };
      }

      if (id === 'area') {
        return { ...prev, area: value, zone: '' };
      }

      return {
        ...prev,
        [id]: type === 'number' ? (value === '' ? '' : Number(value)) : value,
      };
    });
  };

  const handleAutoGenerate = (field: 'appEUI' | 'appKey') => {
    const length = field === 'appEUI' ? 16 : 32;
    setFormData(prev => ({ ...prev, [field]: generateRandomHex(length) }));
    toast.success(`Generated new dummy ${field === 'appEUI' ? 'AppEUI' : 'AppKey'}!`);
  };

  const fetchCurrentLocation = () => {
    if (!('geolocation' in navigator)) {
      toast.error('Geolocation is not supported by your browser');
      return;
    }
    toast.info('Fetching current location...', { duration: 2000 });
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setFormData(prev => ({
          ...prev,
          latitude: parseFloat(position.coords.latitude.toFixed(6)),
          longitude: parseFloat(position.coords.longitude.toFixed(6)),
        }));
        toast.success('Location updated successfully!');
      },
      (error) => toast.error(`Failed to get location: ${error.message}`),
      { enableHighAccuracy: true, timeout: 5000, maximumAge: 0 }
    );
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
    fetchCurrentLocation();

    if (autoGenerated) {
      toast.info("Scanned DevEUI. Dummy keys auto-generated!");
    } else {
      toast.success("LoRaWAN credentials scanned successfully!");
    }
  };

  const handleChannelPlanUpdate = async () => {
    if (!cpTemplateId) {
      toast.error("Please select a device template.");
      return;
    }
    setCpUpdating(true);
    try {
      const response = await updateChannelPlan(formData.devEUI, cpTemplateId);
      const result = await response.json();
      if (!response.ok) throw new Error(result.detail || "Failed to update channel plan.");
      toast.success(result.message || "Channel plan updated successfully.");
    } catch (error: any) {
      toast.error(`Channel plan update failed: ${error.message}`);
    } finally {
      setCpUpdating(false);
    }
  };

  const handleDownlinkSubmit = async () => {
    if (!dlPayload.trim()) {
      toast.error("Payload cannot be empty");
      return;
    }
    setDlSending(true);
    try {
      const payload = {
        port: Number(dlPort) || 2,
        priority: dlPriority,
        confirmed: dlConfirmed,
        data: dlPayload.trim()
      };
      const response = await sendSlotDownlink(formData.devEUI, payload);
      const result = await response.json();
      if (!response.ok) throw new Error(result.detail || 'Failed to enqueue downlink.');
      toast.success(result.message || `Downlink enqueued successfully for ${formData.devEUI}.`);
      setDlPayload('');
    } catch (error: any) {
      toast.error(`Downlink failed: ${error.message}`);
    } finally {
      setDlSending(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await onSubmit({
        ...formData,
        parking_tariff_per_hour: formData.parking_tariff_per_hour === '' ? 0 : Number(formData.parking_tariff_per_hour),
        latitude: formData.latitude === '' ? 0 : Number(formData.latitude),
        longitude: formData.longitude === '' ? 0 : Number(formData.longitude),
      });
      setOpen(false);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="sm:max-w-[550px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{mode === 'create' ? 'Create New' : 'Edit'} Parking Slot</DialogTitle>
          <DialogDescription>
            {zoneIsLocked
              ? `Adding a slot device to zone "${lockedZone?.zone}" in ${lockedZone?.area}, ${lockedZone?.city}.`
              : 'Register the slot device below. Pick an existing zone or type a new name to create it.'}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="mt-2">

          {/* --- LoRaWAN OTAA Registration Section --- */}
          <div className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-lg border border-slate-200 dark:border-slate-700 mb-6 space-y-4">
            <div className="flex justify-between items-center mb-2">
              <Label className="app-body-text font-bold text-primary flex items-center gap-2">
                <QrCode className="h-4 w-4" /> LoRaWAN Registration (OTAA)
              </Label>
              {!isScanning && mode === 'create' && (
                <Button type="button" variant="secondary" size="sm" onClick={() => setIsScanning(true)}>
                  <QrCode className="h-4 w-4 mr-2" /> Scan QR
                </Button>
              )}
            </div>

            {isScanning && (
              <QRScannerWidget onScanSuccess={handleQRScanSuccess} onCancel={() => setIsScanning(false)} />
            )}

            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2 grid gap-1">
                <Label htmlFor="devEUI">Device EUI (DevEUI) - Database ID</Label>
                <Input
                  id="devEUI"
                  value={formData.devEUI}
                  onChange={handleChange}
                  placeholder="e.g. C6E108BBC65B50FB"
                  className="font-mono uppercase"
                  required
                  readOnly={mode === 'edit'}
                  disabled={mode === 'edit'}
                />
              </div>

              {mode === 'create' && (
                <>
                  <div className="col-span-2 grid gap-1 mt-1">
                    <div className="flex justify-between items-center">
                      <Label htmlFor="appEUI">Application EUI (AppEUI)</Label>
                      <button
                        type="button"
                        onClick={() => handleAutoGenerate('appEUI')}
                        className="text-[#0ea5e9] hover:text-[#0284c7] flex items-center app-metadata-text font-semibold bg-transparent border-none cursor-pointer tracking-wide"
                      >
                        <Wand2 className="h-3 w-3 mr-1" /> Autogenerate
                      </button>
                    </div>
                    <Input
                      id="appEUI"
                      value={formData.appEUI}
                      onChange={handleChange}
                      placeholder="e.g. 99A3B4F457EA9357"
                      className="font-mono uppercase"
                      required
                    />
                  </div>

                  <div className="col-span-2 grid gap-1 mt-1">
                    <div className="flex justify-between items-center">
                      <Label htmlFor="appKey">Application Key (AppKey)</Label>
                      <button
                        type="button"
                        onClick={() => handleAutoGenerate('appKey')}
                        className="text-[#0ea5e9] hover:text-[#0284c7] flex items-center app-metadata-text font-semibold bg-transparent border-none cursor-pointer tracking-wide"
                      >
                        <Wand2 className="h-3 w-3 mr-1" /> Autogenerate
                      </button>
                    </div>
                    <Input
                      id="appKey"
                      value={formData.appKey}
                      onChange={handleChange}
                      placeholder="e.g. 457A03F9B60B3D5282A44D65B5BD64DB"
                      className="font-mono uppercase"
                      required
                    />
                  </div>

                  <div className="col-span-2 grid gap-2 mt-2 pt-3 border-t border-slate-200 dark:border-slate-700">
                    <Label htmlFor="deviceTemplateId">LORIOT Device Template</Label>
                    <Select
                      value={formData.deviceTemplateId?.toString() || undefined}
                      onValueChange={(val) => handleChange({ target: { id: 'deviceTemplateId', value: val, type: 'number' } } as any)}
                    >
                      <SelectTrigger id="deviceTemplateId" className="w-full">
                        <SelectValue placeholder="Select template" />
                      </SelectTrigger>
                      <SelectContent>
                        {loadingProfiles ? (
                          <SelectItem value="loading" disabled>Loading templates from network...</SelectItem>
                        ) : (
                          deviceProfiles.map((profile) => (
                            <SelectItem key={profile._id} value={profile._id.toString()}>
                              {profile.name} (ID: {profile._id})
                            </SelectItem>
                          ))
                        )}
                      </SelectContent>
                    </Select>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* --- Slot Details Section --- */}
          <div className="grid grid-cols-2 gap-4 pb-4">
            <div className="col-span-2 grid gap-2">
              <Label htmlFor="title">Device Name (Custom Title)</Label>
              <Input id="title" value={formData.title} onChange={handleChange} placeholder="e.g., Zone1-Slot-01" />
            </div>

            <div className="grid gap-2 min-w-0">
              <Label htmlFor="city">City</Label>
              <Select
                value={formData.city || undefined}
                onValueChange={(val) => handleChange({ target: { id: 'city', value: val, type: 'select-one' } } as any)}
                disabled={zoneIsLocked}
              >
                <SelectTrigger id="city" className="w-full">
                  <SelectValue placeholder="Select city" />
                </SelectTrigger>
                <SelectContent>
                  {cities.map((city) => (
                    <SelectItem key={city} value={city}>{city}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2 min-w-0">
              <Label htmlFor="area">Area/Colony</Label>
              <Select
                value={formData.area || undefined}
                onValueChange={(val) => handleChange({ target: { id: 'area', value: val, type: 'select-one' } } as any)}
                disabled={zoneIsLocked || !formData.city}
              >
                <SelectTrigger id="area" className="w-full">
                  <SelectValue placeholder="Select area" />
                </SelectTrigger>
                <SelectContent>
                  {areas.map((area) => (
                    <SelectItem key={area} value={area}>{area}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="col-span-2 grid gap-2">
              <Label htmlFor="zone">Zone</Label>
              <Input
                id="zone"
                list="parking-zones-list"
                value={formData.zone}
                onChange={handleChange}
                placeholder="Select an existing zone or type a new name"
                required
                readOnly={zoneIsLocked}
                disabled={zoneIsLocked || !formData.city || !formData.area}
              />
              <datalist id="parking-zones-list">
                {zones.map((zone) => <option key={zone} value={zone} />)}
              </datalist>
              {!zoneIsLocked && formData.city && formData.area && !zones.includes(formData.zone) && (
                <p className="app-metadata-text text-muted-foreground">
                  "{formData.zone}" doesn't exist yet in {formData.area} — it will be created with this slot.
                </p>
              )}
            </div>

            <div className="col-span-2 grid gap-2">
              <Label htmlFor="parking_tariff_per_hour">Tariff (per hour)</Label>
              <Input
                id="parking_tariff_per_hour"
                type="number"
                min="0"
                step="0.01"
                value={formData.parking_tariff_per_hour}
                onChange={handleChange}
                placeholder="e.g. 20"
                required
              />
            </div>
          </div>

          {/* --- Location Section --- */}
          <div className="border-t pt-4">
            <div className="flex justify-between items-center mb-4">
              <Label className="app-body-text font-bold flex items-center gap-2">
                <MapPin className="h-4 w-4" /> GPS Coordinates
              </Label>
              <Button type="button" variant="outline" size="sm" onClick={fetchCurrentLocation}>
                <Crosshair className="h-4 w-4 mr-2" /> Get Current Location
              </Button>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2 min-w-0">
                <Label htmlFor="latitude">Latitude</Label>
                <Input id="latitude" type="number" step="any" value={formData.latitude} onChange={handleChange} placeholder="e.g. 16.4456" required />
              </div>
              <div className="grid gap-2 min-w-0">
                <Label htmlFor="longitude">Longitude</Label>
                <Input id="longitude" type="number" step="any" value={formData.longitude} onChange={handleChange} placeholder="e.g. 80.5852" required />
              </div>
            </div>
          </div>

          {/* --- Channel Plan Update Section (Edit Mode Only) --- */}
          {mode === 'edit' && (
            <div className="border-t pt-4 mt-4">
              <div className="flex justify-between items-center mb-3">
                <Label className="app-body-text font-bold flex items-center gap-2 text-primary">
                  <QrCode className="h-4 w-4" /> Update Channel Plan
                </Label>
              </div>
              <div className="grid gap-4 bg-slate-50 dark:bg-slate-800/50 p-4 rounded-lg border border-slate-200 dark:border-slate-700">
                <div className="grid gap-2">
                  <Label>LORIOT Device Template</Label>
                  <Select
                    value={cpTemplateId?.toString() || undefined}
                    onValueChange={(val) => setCpTemplateId(Number(val))}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Select template" />
                    </SelectTrigger>
                    <SelectContent>
                      {cpLoadingProfiles ? (
                        <SelectItem value="loading" disabled>Loading templates from network...</SelectItem>
                      ) : (
                        cpProfiles.map((profile) => (
                          <SelectItem key={profile._id} value={profile._id.toString()}>
                            {profile.name} (ID: {profile._id})
                          </SelectItem>
                        ))
                      )}
                    </SelectContent>
                  </Select>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleChannelPlanUpdate}
                  disabled={cpUpdating || cpLoadingProfiles}
                  className="w-full"
                >
                  {cpUpdating ? 'Updating...' : 'Apply Channel Plan'}
                </Button>
              </div>
            </div>
          )}

          {/* --- Downlink Section (Edit Mode Only) --- */}
          {mode === 'edit' && (
            <div className="border-t pt-4 mt-4">
              <div className="flex justify-between items-center mb-3">
                <Label className="app-body-text font-bold flex items-center gap-2 text-[#0ea5e9]">
                  <Send className="h-4 w-4" /> Enqueue Downlink
                </Label>
              </div>
              <div className="grid grid-cols-2 gap-4 bg-slate-50 dark:bg-slate-800/50 p-4 rounded-lg border border-slate-200 dark:border-slate-700">
                <div className="grid gap-2 min-w-0">
                  <Label htmlFor="dlPort">Port (1-223)</Label>
                  <Input id="dlPort" type="number" min="1" max="223" value={dlPort} onChange={(e) => setDlPort(e.target.value === '' ? '' : Number(e.target.value))} />
                </div>
                <div className="grid gap-2 min-w-0">
                  <Label htmlFor="dlPriority">Priority</Label>
                  <Select
                    value={dlPriority.toString()}
                    onValueChange={(val) => setDlPriority(Number(val))}
                  >
                    <SelectTrigger id="dlPriority" className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="0">0 (Lowest)</SelectItem>
                      <SelectItem value="1">1</SelectItem>
                      <SelectItem value="2">2 (Highest)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="col-span-2 grid gap-2">
                  <Label htmlFor="dlPayload">Payload (hex string)</Label>
                  <Input id="dlPayload" type="text" placeholder="e.g. 01235f" value={dlPayload} onChange={(e) => setDlPayload(e.target.value)} className="font-mono" />
                </div>
                <div className="col-span-2 flex items-center justify-between mt-2">
                  <div className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      id="dlConfirmed"
                      checked={dlConfirmed}
                      onChange={(e) => setDlConfirmed(e.target.checked)}
                      className="h-4 w-4 rounded border-gray-300 text-[#0ea5e9] focus:ring-[#0ea5e9] cursor-pointer"
                    />
                    <Label htmlFor="dlConfirmed" className="cursor-pointer">Request confirmation</Label>
                  </div>
                  <Button type="button" size="sm" onClick={handleDownlinkSubmit} disabled={dlSending || !dlPayload.trim()}>
                    {dlSending ? 'Enqueuing...' : 'Enqueue'}
                  </Button>
                </div>
              </div>
            </div>
          )}

          <DialogFooter className="mt-6">
            <Button type="button" variant="outline" onClick={() => setOpen(false)} disabled={submitting}>Cancel</Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? 'Saving...' : mode === 'create' ? 'Create Slot' : 'Update Slot'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// --- Zone manager: lists a zone's slot devices, and lets you add/edit/delete them ---

interface ManageZoneDialogProps {
  trigger: React.ReactNode;
  city: string;
  area: string;
  zone: string;
  /** Called after any add/edit/delete so the parent zone-card list can refresh its aggregates. */
  onSlotChanged: () => void;
}

export function ManageZoneDialog({ trigger, city, area, zone, onSlotChanged }: ManageZoneDialogProps) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [slots, setSlots] = useState<ZoneSlot[]>([]);

  const fetchSlots = async () => {
    setLoading(true);
    try {
      const res = await fetchZoneSlots(city, area, zone);
      if (!res.ok) throw new Error('Failed to load slots for this zone.');
      setSlots(await res.json());
    } catch (e: any) {
      toast.error(e.message || 'Failed to load zone slots.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open) fetchSlots();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const handleCreateSlot = async (data: SlotFormData) => {
    try {
      const res = await createSlot({
        device_id: data.devEUI,
        title: data.title,
        city: data.city,
        area: data.area,
        zone: data.zone,
        parking_tariff_per_hour: data.parking_tariff_per_hour,
        location: { latitude: data.latitude, longitude: data.longitude },
        devEUI: data.devEUI,
        appEUI: data.appEUI,
        appKey: data.appKey,
        deviceTemplateId: Number(data.deviceTemplateId),
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.detail || 'Failed to create slot.');
      toast.success(`Slot '${data.devEUI}' created.`);
      fetchSlots();
      onSlotChanged();
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  const handleEditSlot = async (deviceId: string, data: SlotFormData) => {
    try {
      const res = await updateSlot(deviceId, {
        title: data.title,
        city: data.city,
        area: data.area,
        zone: data.zone,
        parking_tariff_per_hour: data.parking_tariff_per_hour,
        location: { latitude: data.latitude, longitude: data.longitude },
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.detail || 'Failed to update slot.');
      toast.success(result.message || `Slot '${deviceId}' updated.`);
      fetchSlots();
      onSlotChanged();
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  const handleDeleteSlot = async (deviceId: string) => {
    try {
      const res = await deleteSlot(deviceId);
      if (!res.ok) {
        const result = await res.json();
        throw new Error(result.detail || 'Failed to delete slot.');
      }
      toast.success(`Slot '${deviceId}' deleted.`);
      fetchSlots();
      onSlotChanged();
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Manage Zone: {zone}</DialogTitle>
          <DialogDescription>{area}, {city} — {slots.length} slot device(s)</DialogDescription>
        </DialogHeader>

        <div className="flex justify-end">
          <ParkingSlotFormDialog
            mode="create"
            lockedZone={{ city, area, zone }}
            onSubmit={handleCreateSlot}
            trigger={
              <Button size="sm">
                <Plus className="h-4 w-4 mr-1" /> Add Slot
              </Button>
            }
          />
        </div>

        <div className="space-y-2 mt-2">
          {loading && <p className="app-body-text text-muted-foreground">Loading slots...</p>}
          {!loading && slots.length === 0 && (
            <p className="app-body-text text-muted-foreground">No slot devices in this zone yet.</p>
          )}
          {slots.map(slot => (
            <div key={slot.device_id} className="flex items-center justify-between border rounded-md p-3">
              <div>
                <p className="font-medium font-mono app-body-text">{slot.title || slot.device_id}</p>
                <p className="app-metadata-text text-muted-foreground">
                  ₹{slot.parking_tariff_per_hour}/hr · {slot.raw_metrics?.occupied ? 'Occupied' : 'Vacant'} ·{' '}
                  {slot.booking_status === 'booked' ? 'Booked' : 'Available'}
                </p>
              </div>
              <div className="flex gap-1">
                <ParkingSlotFormDialog
                  mode="edit"
                  slotData={{
                    device_id: slot.device_id,
                    title: slot.title,
                    city: slot.city,
                    area: slot.area,
                    zone: slot.zone,
                    latitude: slot.location.latitude,
                    longitude: slot.location.longitude,
                    parking_tariff_per_hour: slot.parking_tariff_per_hour,
                  }}
                  onSubmit={(data) => handleEditSlot(slot.device_id, data)}
                  trigger={
                    <Button size="icon" variant="ghost">
                      <Edit className="h-4 w-4" />
                    </Button>
                  }
                />
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button size="icon" variant="ghost">
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Delete this slot device?</AlertDialogTitle>
                      <AlertDialogDescription>
                        This permanently removes '{slot.device_id}'. This action cannot be undone.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                      <AlertDialogAction onClick={() => handleDeleteSlot(slot.device_id)}>Delete</AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
