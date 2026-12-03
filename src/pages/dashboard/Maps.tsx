import React from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
// import marker images via ESM (Vite supports importing images)
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';

interface Location {
  latitude: number;
  longitude: number;
  name?: string;
  type?: 'tank' | 'bin' | 'drain' | 'parking';
}

interface MapsProps {
  locations?: Location[];
}

// Fix default marker icon paths for many bundlers
delete (L.Icon.Default as any).prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});

function FitBounds({ locations = [] }: { locations?: Location[] }) {
  const map = useMap();
  React.useEffect(() => {
    if (!locations || locations.length === 0) return;
    const bounds = L.latLngBounds(locations.map(l => [l.latitude, l.longitude] as [number, number]));
    map.fitBounds(bounds, { padding: [40, 40] });
  }, [locations, map]);
  return null;
}

// helper: create a professional SVG div-icon for each type
function createTypeIcon(type?: Location['type']) {
  // Updated SVGs for improved visual distinction
  const icons: Record<string, string> = {
    // Water Tank: Clear vessel shape with internal water level indicator
    tank: `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-droplets-icon lucide-droplets"><path d="M7 16.3c2.2 0 4-1.83 4-4.05 0-1.16-.57-2.26-1.71-3.19S7.29 6.75 7 5.3c-.29 1.45-1.14 2.84-2.29 3.76S3 11.1 3 12.25c0 2.22 1.8 4.05 4 4.05z"/><path d="M12.56 6.6A10.97 10.97 0 0 0 14 3.02c.5 2.5 2 4.9 4 6.5s3 3.5 3 5.5a6.98 6.98 0 0 1-11.91 4.97"/></svg>`,

    // Drainage System: Pipe/grate system with clear flow lines
    drain: `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-waves-icon lucide-waves"><path d="M2 6c.6.5 1.2 1 2.5 1C7 7 7 5 9.5 5c2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"/><path d="M2 12c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"/><path d="M2 18c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"/></svg>`,

    // Smart Parking: Classic 'P' parking symbol
    parking: `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-circle-parking-icon lucide-circle-parking"><circle cx="12" cy="12" r="10"/><path d="M9 17V7h4a3 3 0 0 1 0 6H9"/></svg>`,

    // Smart Dust Bin: Clean, modern trash can
    bin: `
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="20" height="20" fill="white" aria-hidden="true">
        <path d="M16 9v10H8V9h8zM14 2h-4l-1 1H7v2h10V3h-2l-1-1zM6 7v13a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V7H6z"/>
      </svg>`
  };

  const getColor = (t?: Location['type']) => {
    switch (t) {
      case 'tank': return { bg: '#0277BD', border: '#01579B' };    // blue
      case 'drain': return { bg: '#00796B', border: '#00695C' };   // teal
      case 'bin': return { bg: '#F57C00', border: '#E65100' };     // orange
      case 'parking': return { bg: '#3949AB', border: '#283593' };// indigo
      default: return { bg: '#0277BD', border: '#01579B' };
    }
  };

  const colors = getColor(type);
  const svg = icons[type || 'tank'];

  const html = `
    <div style="
      display:flex;
      align-items:center;
      justify-content:center;
      width:44px;
      height:44px;
      border-radius:50%;
      background:${colors.bg};
      border:3px solid ${colors.border};
      box-shadow:0 4px 10px rgba(0,0,0,0.25);
    ">
      <div style="transform:translateY(-1px);">${svg}</div>
    </div>
  `;

  // Assuming L is the Leaflet library object, which uses divIcon
  // If you are using Google Maps with a custom marker solution, this part would need adjustment.
  // For the context of this snippet, we assume a custom DivIcon approach (like in Leaflet).
  return L.divIcon({ 
    html,
    className: '',
    iconSize: [44, 44],
    iconAnchor: [22, 44],
    popupAnchor: [0, -44],
  });
}


export default function Maps({ locations = [] }: MapsProps) {
  const defaultCenter: L.LatLngExpression = locations.length
    ? [locations[0].latitude, locations[0].longitude]
    : [16.4456, 80.5852];

  return (
    <div className="h-96 w-full rounded-lg shadow-md overflow-hidden">
      <MapContainer center={defaultCenter} zoom={14} style={{ height: '100%', width: '100%' }} scrollWheelZoom={false}>
        <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
        {locations.map((loc, idx) => (
          <Marker
            key={idx}
            position={[loc.latitude, loc.longitude] as L.LatLngExpression}
            icon={createTypeIcon(loc.type)}
          >
            <Popup>{loc.name ?? `Location ${idx + 1}`}</Popup>
          </Marker>
        ))}
        <FitBounds locations={locations} />
      </MapContainer>
    </div>
  );
}