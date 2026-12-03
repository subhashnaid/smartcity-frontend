import { useCallback, useRef, useState } from 'react';
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { MapPin, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

// ─────────────────────────────────────────────────────────────────────────────
// Standalone "point on map" location picker — click/drag a pin, then resolve
// city/area for that point via Mapbox reverse geocoding. Reuses the same
// mapbox-gl dependency + VITE_MAPBOX_TOKEN already used by MapboxMap.tsx.
// ─────────────────────────────────────────────────────────────────────────────

mapboxgl.accessToken = import.meta.env.VITE_MAPBOX_TOKEN || '';

interface LocationPickerResult {
  latitude: number;
  longitude: number;
  city: string;
  area: string;
}

interface LocationPickerDialogProps {
  open: boolean;
  onClose: () => void;
  initialLatitude?: number;
  initialLongitude?: number;
  onSetLocation: (result: LocationPickerResult) => void;
}

// Mangalagiri-Tadepalli — sensible fallback center when no device location or
// browser geolocation is available yet.
const DEFAULT_CENTER: [number, number] = [80.5852, 16.4456];

async function reverseGeocode(lat: number, lon: number): Promise<{ city: string; area: string }> {
  const url = `https://api.mapbox.com/geocoding/v5/mapbox.places/${lon},${lat}.json?access_token=${mapboxgl.accessToken}&types=place,locality,neighborhood`;
  const res = await fetch(url);
  if (!res.ok) throw new Error('Reverse geocoding failed.');
  const data = await res.json();
  const features: any[] = data.features || [];
  const find = (type: string) => features.find((f) => f.place_type?.includes(type));
  return {
    city: find('place')?.text || '',
    area: find('neighborhood')?.text || find('locality')?.text || '',
  };
}

const LocationPickerDialog: React.FC<LocationPickerDialogProps> = ({
  open, onClose, initialLatitude, initialLongitude, onSetLocation,
}) => {
  const mapRef = useRef<mapboxgl.Map | null>(null);
  const markerRef = useRef<mapboxgl.Marker | null>(null);
  const [resolving, setResolving] = useState(false);
  const [locating, setLocating] = useState(false);

  // A ref callback (not useRef + useEffect) so the map is constructed the
  // instant this DOM node actually exists — Radix Dialog mounts its content
  // (this div included) slightly after `open` flips true, so an effect keyed
  // on `open` alone can run before the node exists and silently no-op.
  // React calls this with `null` on unmount (dialog close), which we use to
  // tear the map down.
  const mapContainerRef = useCallback((node: HTMLDivElement | null) => {
    if (!node) {
      mapRef.current?.remove();
      mapRef.current = null;
      markerRef.current = null;
      return;
    }
    if (mapRef.current) return; // already initialized for this open cycle

    const hasInitial = !!initialLatitude && !!initialLongitude;
    const startLng = hasInitial ? initialLongitude! : DEFAULT_CENTER[0];
    const startLat = hasInitial ? initialLatitude! : DEFAULT_CENTER[1];

    const map = new mapboxgl.Map({
      container: node,
      style: 'mapbox://styles/mapbox/streets-v12',
      center: [startLng, startLat],
      zoom: 13,
    });
    mapRef.current = map;
    map.addControl(new mapboxgl.NavigationControl(), 'top-right');
    // Defensive resize in case the dialog's own open transition was still
    // settling the container's layout at construction time.
    requestAnimationFrame(() => map.resize());

    const marker = new mapboxgl.Marker({ draggable: true, color: '#0ea5e9' })
      .setLngLat([startLng, startLat])
      .addTo(map);
    markerRef.current = marker;

    map.on('click', (e) => marker.setLngLat(e.lngLat));

    // No meaningful device location yet — try to center on the user's
    // current position automatically, once, on open.
    if (!hasInitial && 'geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = position.coords;
          map.setCenter([longitude, latitude]);
          marker.setLngLat([longitude, latitude]);
        },
        () => { /* silently keep the default center */ },
        { enableHighAccuracy: true, timeout: 5000 }
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleUseMyLocation = () => {
    if (!('geolocation' in navigator)) {
      toast.error('Geolocation is not supported by your browser.');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        mapRef.current?.flyTo({ center: [longitude, latitude], zoom: 15 });
        markerRef.current?.setLngLat([longitude, latitude]);
        setLocating(false);
      },
      (error) => {
        toast.error(`Failed to get location: ${error.message}`);
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 5000, maximumAge: 0 }
    );
  };

  const handleSetLocation = async () => {
    const marker = markerRef.current;
    if (!marker) return;
    const { lat, lng } = marker.getLngLat();
    setResolving(true);
    try {
      const { city, area } = await reverseGeocode(lat, lng);
      onSetLocation({ latitude: parseFloat(lat.toFixed(6)), longitude: parseFloat(lng.toFixed(6)), city, area });
      toast.success(
        city || area
          ? `Location set — detected ${[area, city].filter(Boolean).join(', ')}.`
          : 'Location set. Could not auto-detect city/area — please fill those in manually.'
      );
      onClose();
    } catch (e: any) {
      toast.error(e.message || 'Failed to resolve city/area for this location — coordinates were still set.');
      onSetLocation({ latitude: parseFloat(lat.toFixed(6)), longitude: parseFloat(lng.toFixed(6)), city: '', area: '' });
      onClose();
    } finally {
      setResolving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><MapPin className="h-4 w-4" /> Point on Map</DialogTitle>
          <DialogDescription>
            Click or drag the pin to the device's location, then confirm to auto-fill City, Area, Latitude, and Longitude.
          </DialogDescription>
        </DialogHeader>

        <div ref={mapContainerRef} className="w-full h-[360px] rounded-md overflow-hidden border" />

        <DialogFooter className="sm:justify-between gap-2">
          <Button type="button" variant="outline" onClick={handleUseMyLocation} disabled={locating}>
            {locating ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <MapPin className="h-4 w-4 mr-2" />}
            Use My Current Location
          </Button>
          <Button type="button" onClick={handleSetLocation} disabled={resolving}>
            {resolving ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Resolving...</> : 'Set Location'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default LocationPickerDialog;
