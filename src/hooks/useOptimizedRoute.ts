import { useState, useEffect } from 'react';
import { toast } from 'sonner';
import { apiFetch } from '@/lib/auth';

interface Location {
  latitude: number;
  longitude: number;
}

interface UseOptimizedRouteProps {
  apiBaseUrl: string;
  deviceType: 'dustbins' | 'water_tanks' | 'drainage' | 'tank' | 'dustbin' | 'water-tank';
  selectedCity: string;
  selectedColony: string;
  viewMode: 'map' | 'details' | string;
  fallbackLocation?: Location;
}

export function useOptimizedRoute({
  apiBaseUrl,
  deviceType,
  selectedCity,
  selectedColony,
  viewMode,
  fallbackLocation = { latitude: 16.4456, longitude: 80.5852 }
}: UseOptimizedRouteProps) {
  const [routePath, setRoutePath] = useState<[number, number][] | null>(null);
  const [vehicleStart, setVehicleStart] = useState<Location | null>(null);
  const [isRouteLoading, setIsRouteLoading] = useState(false);

  // Clear route when colony changes or leaving map view
  useEffect(() => {
    if (viewMode !== 'map') {
      setRoutePath(null);
      setVehicleStart(null);
    }
  }, [viewMode, selectedColony]);

  useEffect(() => {
    if (viewMode !== 'map' || !selectedCity || !selectedColony) return;

    let isMounted = true;

    const fetchRoute = async () => {
      setIsRouteLoading(true);
      try {
        const fetchFromAPI = async (loc: Location) => {
          try {
            const response = await apiFetch(`${apiBaseUrl}/map/route`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                city: selectedCity,
                city_full_name: `${selectedCity}, Andhra Pradesh, India`,
                area: selectedColony,
                device_type: deviceType,
                threshold: 30,
                driver_location: loc
              })
            });
            
            if (!isMounted) return;

            if (response.ok) {
              const data = await response.json();
              console.log(`[useOptimizedRoute] Route API Response:`, data);
              const routeData = data.routes?.[selectedColony];
              if (routeData && routeData.street_path && routeData.street_path.length > 0) {
                console.log(`[useOptimizedRoute] Found ${routeData.street_path.length} coordinates for ${selectedColony}`);
                setRoutePath(routeData.street_path);
                setVehicleStart(routeData.vehicle_start || null);
              } else {
                console.warn(`[useOptimizedRoute] Route data missing or street_path is empty for area:`, selectedColony);
                toast.error(`No optimized route found for ${selectedColony}`);
                setRoutePath(null);
                setVehicleStart(null);
              }
            } else {
              console.error(`[useOptimizedRoute] Route API returned status:`, response.status);
              toast.error("Failed to load optimized route data.");
              setRoutePath(null);
              setVehicleStart(null);
            }
          } catch (e) {
            if (!isMounted) return;
            console.error(`[useOptimizedRoute] API error while fetching route:`, e);
            toast.error("Error connecting to route optimization service.");
            setRoutePath(null);
            setVehicleStart(null);
          }
          if (isMounted) setIsRouteLoading(false);
        };

        if (navigator.geolocation) {
          navigator.geolocation.getCurrentPosition(
            (pos) => fetchFromAPI({ latitude: pos.coords.latitude, longitude: pos.coords.longitude }),
            () => fetchFromAPI(fallbackLocation),
            { timeout: 5000 }
          );
        } else {
          fetchFromAPI(fallbackLocation);
        }
      } catch (err) {
        if (!isMounted) return;
        console.error("Failed to fetch route:", err);
        setIsRouteLoading(false);
      }
    };

    fetchRoute();

    return () => {
      isMounted = false;
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [viewMode, selectedCity, selectedColony, apiBaseUrl, deviceType]); // exclude fallbackLocation to avoid extra triggers

  return { routePath, vehicleStart, isRouteLoading, setRoutePath, setVehicleStart };
}
