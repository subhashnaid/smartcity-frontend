import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { getRegions } from '@/lib/api/networksApi';

// --- Create Network ---

export interface NetworkFormData {
  name: string;
  lat: number;
  lon: number;
  visibility: string;
}

interface CreateNetworkDialogProps {
  trigger: React.ReactNode;
  onSubmit: (data: NetworkFormData) => Promise<void> | void;
}

export function CreateNetworkDialog({ trigger, onSubmit }: CreateNetworkDialogProps) {
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formData, setFormData] = useState<NetworkFormData>({ name: '', lat: 0, lon: 0, visibility: 'private' });

  const handleOpenChange = (isOpen: boolean) => {
    setOpen(isOpen);
    if (isOpen) setFormData({ name: '', lat: 0, lon: 0, visibility: 'private' });
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { id, value, type } = e.target;
    setFormData(prev => ({ ...prev, [id]: type === 'number' ? (value === '' ? 0 : Number(value)) : value }));
  };

  const fetchCurrentLocation = () => {
    if (!('geolocation' in navigator)) return;
    navigator.geolocation.getCurrentPosition((position) => {
      setFormData(prev => ({
        ...prev,
        lat: parseFloat(position.coords.latitude.toFixed(6)),
        lon: parseFloat(position.coords.longitude.toFixed(6)),
      }));
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await onSubmit(formData);
      setOpen(false);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="sm:max-w-[450px]">
        <DialogHeader>
          <DialogTitle>Create New Network</DialogTitle>
          <DialogDescription>Registers a new LoRaWAN network on LORIOT.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 mt-2">
          <div className="grid gap-2">
            <Label htmlFor="name">Network Name</Label>
            <Input id="name" value={formData.name} onChange={handleChange} placeholder="e.g. Smart City Network" required />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="visibility">Visibility</Label>
            <Select
              value={formData.visibility}
              onValueChange={(val) => handleChange({ target: { id: 'visibility', value: val, type: 'select-one' } } as any)}
            >
              <SelectTrigger id="visibility" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="private">Private</SelectItem>
                <SelectItem value="public">Public</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="flex justify-between items-center">
            <Label className="app-body-text font-bold">GPS Coordinates</Label>
            <Button type="button" variant="outline" size="sm" onClick={fetchCurrentLocation}>Use Current Location</Button>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="grid gap-2 min-w-0">
              <Label htmlFor="lat">Latitude</Label>
              <Input id="lat" type="number" step="any" value={formData.lat} onChange={handleChange} required />
            </div>
            <div className="grid gap-2 min-w-0">
              <Label htmlFor="lon">Longitude</Label>
              <Input id="lon" type="number" step="any" value={formData.lon} onChange={handleChange} required />
            </div>
          </div>
          <DialogFooter className="mt-4">
            <Button type="button" variant="outline" onClick={() => setOpen(false)} disabled={submitting}>Cancel</Button>
            <Button type="submit" disabled={submitting}>{submitting ? 'Creating...' : 'Create Network'}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// --- Create Gateway ---

export interface GatewayFormData {
  title: string;
  customEUI: string;
  region: string;
  address: string;
  city: string;
  country: string;
  lat: number;
  lon: number;
  base: string;
}

interface CreateGatewayDialogProps {
  trigger: React.ReactNode;
  onSubmit: (data: GatewayFormData) => Promise<void> | void;
}

export function CreateGatewayDialog({ trigger, onSubmit }: CreateGatewayDialogProps) {
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [regions, setRegions] = useState<string[]>([]);
  const emptyForm: GatewayFormData = {
    title: '', customEUI: '', region: '', address: '', city: '', country: 'IN', lat: 0, lon: 0, base: 'basics-station',
  };
  const [formData, setFormData] = useState<GatewayFormData>(emptyForm);

  useEffect(() => {
    if (!open) return;
    const fetchRegions = async () => {
      try {
        const res = await getRegions();
        if (res.ok) {
          const data: string[] = await res.json();
          setRegions(data);
          if (data.length > 0) setFormData(prev => ({ ...prev, region: prev.region || data[0] }));
        }
      } catch {
        // best-effort — region stays free-text if this fails
      }
    };
    fetchRegions();
  }, [open]);

  const handleOpenChange = (isOpen: boolean) => {
    setOpen(isOpen);
    if (isOpen) setFormData(emptyForm);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { id, value, type } = e.target;
    setFormData(prev => ({ ...prev, [id]: type === 'number' ? (value === '' ? 0 : Number(value)) : value }));
  };

  const fetchCurrentLocation = () => {
    if (!('geolocation' in navigator)) return;
    navigator.geolocation.getCurrentPosition((position) => {
      setFormData(prev => ({
        ...prev,
        lat: parseFloat(position.coords.latitude.toFixed(6)),
        lon: parseFloat(position.coords.longitude.toFixed(6)),
      }));
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await onSubmit(formData);
      setOpen(false);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="sm:max-w-[500px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Add New Gateway</DialogTitle>
          <DialogDescription>Registers a new gateway on this network.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 mt-2">
          <div className="grid gap-2">
            <Label htmlFor="title">Gateway Title</Label>
            <Input id="title" value={formData.title} onChange={handleChange} placeholder="e.g. Smart City Gateway" required />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="customEUI">Gateway EUI / MAC</Label>
            <Input id="customEUI" value={formData.customEUI} onChange={handleChange} placeholder="e.g. AABBCCDD11223344" className="font-mono uppercase" required />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="grid gap-2 min-w-0">
              <Label htmlFor="region">Region</Label>
              <Select
                value={formData.region || undefined}
                onValueChange={(val) => handleChange({ target: { id: 'region', value: val, type: 'select-one' } } as any)}
              >
                <SelectTrigger id="region" className="w-full font-sans">
                  <SelectValue placeholder="Select region" />
                </SelectTrigger>
                <SelectContent>
                  {regions.map((r) => (
                    <SelectItem key={r} value={r}>{r}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2 min-w-0">
              <Label htmlFor="base">Base Station Type</Label>
              <Select
                value={formData.base}
                onValueChange={(val) => handleChange({ target: { id: 'base', value: val, type: 'select-one' } } as any)}
              >
                <SelectTrigger id="base" className="w-full font-sans">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="basics-station">Basics Station</SelectItem>
                  <SelectItem value="packet-forwarder">Packet Forwarder</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="grid gap-2 min-w-0">
              <Label htmlFor="address">Address</Label>
              <Input id="address" value={formData.address} onChange={handleChange} />
            </div>
            <div className="grid gap-2 min-w-0">
              <Label htmlFor="city">City</Label>
              <Input id="city" value={formData.city} onChange={handleChange} />
            </div>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="country">Country Code</Label>
            <Input id="country" value={formData.country} onChange={handleChange} placeholder="e.g. IN" maxLength={2} className="uppercase" />
          </div>
          <div className="flex justify-between items-center">
            <Label className="app-body-text font-bold">GPS Coordinates</Label>
            <Button type="button" variant="outline" size="sm" onClick={fetchCurrentLocation}>Use Current Location</Button>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="grid gap-2 min-w-0">
              <Label htmlFor="lat">Latitude</Label>
              <Input id="lat" type="number" step="any" value={formData.lat} onChange={handleChange} required />
            </div>
            <div className="grid gap-2 min-w-0">
              <Label htmlFor="lon">Longitude</Label>
              <Input id="lon" type="number" step="any" value={formData.lon} onChange={handleChange} required />
            </div>
          </div>
          <DialogFooter className="mt-4">
            <Button type="button" variant="outline" onClick={() => setOpen(false)} disabled={submitting}>Cancel</Button>
            <Button type="submit" disabled={submitting}>{submitting ? 'Adding...' : 'Add Gateway'}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
