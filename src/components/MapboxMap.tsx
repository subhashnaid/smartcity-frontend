// components/MapboxMap.tsx
// Drop-in replacement for Maps.tsx — same props interface, Mapbox GL JS underneath.
// Install deps first:  npm install mapbox-gl @types/mapbox-gl mapbox-gl-supercluster

import React, { useEffect, useRef, useCallback, useState } from 'react';
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';

// ─── Put your public token here (or in .env as VITE_MAPBOX_TOKEN) ────────────
mapboxgl.accessToken = import.meta.env.VITE_MAPBOX_TOKEN || '';
// ─────────────────────────────────────────────────────────────────────────────

export interface MapLocation {
  latitude: number;
  longitude: number;
  name?: string;
  /** device_id / DevEUI shown in popup */
  deviceId?: string;
  type?: 'tank' | 'bin' | 'drain' | 'parking' | 'vehicle';
  /** 'online' | 'warning' | 'critical' | 'offline' — drives marker color */
  status?: 'online' | 'warning' | 'critical' | 'offline';
  batteryPercent?: number;
  fillLevelPercent?: number;
  lastUpdated?: string;
}

interface MapboxMapProps {
  locations: MapLocation[];
  /** Height of the map container. Default: '420px' */
  height?: string;
  /** Optional array of [lat, lng] coordinates representing a route */
  routePath?: [number, number][] | null;
  /** Type of device the map is displaying, used for route line styling */
  deviceType?: 'tank' | 'bin' | 'drain' | 'parking' | 'vehicle';
}

// ── Marker color by status ────────────────────────────────────────────────────
const STATUS_COLOR: Record<string, string> = {
  online: '#22c55e',   // green
  warning: '#f97316',   // orange
  critical: '#F87171',   // light red
  offline: '#94a3b8',   // gray
};

// ── Device-type accent colors (ring) ─────────────────────────────────────────
const TYPE_COLOR: Record<string, string> = {
  tank: '#0ea5e9',
  bin: '#f97316',
  drain: '#8b5cf6',
  parking: '#6366f1',
  vehicle: '#10b981',
};

// ── SVG icons per type ────────────────────────────────────────────────────────
const TYPE_SVG: Record<string, string> = {
  tank: `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24"
           fill="none" stroke="white" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
           <path d="M7 16.3c2.2 0 4-1.83 4-4.05 0-1.16-.57-2.26-1.71-3.19S7.29 6.75 7 5.3
                    c-.29 1.45-1.14 2.84-2.29 3.76S3 11.1 3 12.25c0 2.22 1.8 4.05 4 4.05z"/>
           <path d="M12.56 6.6A10.97 10.97 0 0 0 14 3.02c.5 2.5 2 4.9 4 6.5s3 3.5 3 5.5
                    a6.98 6.98 0 0 1-11.91 4.97"/>
         </svg>`,
  bin: `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24"
           fill="white">
           <path d="M16 9v10H8V9h8zM14 2h-4l-1 1H7v2h10V3h-2l-1-1z
                    M6 7v13a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V7H6z"/>
         </svg>`,
  drain: `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24"
           fill="none" stroke="white" stroke-width="2.2" stroke-linecap="round">
           <path d="M2 6c.6.5 1.2 1 2.5 1C7 7 7 5 9.5 5c2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"/>
           <path d="M2 12c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"/>
           <path d="M2 18c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"/>
         </svg>`,
  parking: `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24"
             fill="none" stroke="white" stroke-width="2.2" stroke-linecap="round">
             <circle cx="12" cy="12" r="10"/>
             <path d="M9 17V7h4a3 3 0 0 1 0 6H9"/>
           </svg>`,
  vehicle: `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
             <rect x="1" y="3" width="15" height="13" rx="2" ry="2"/>
             <polygon points="16 8 20 8 23 11 23 16 16 16 16 8"/>
             <circle cx="5.5" cy="18.5" r="2.5"/>
             <circle cx="18.5" cy="18.5" r="2.5"/>
           </svg>`,
};

function buildMarkerEl(loc: MapLocation): HTMLElement {
  const status = loc.status ?? 'online';
  const type = loc.type ?? 'tank';
  const dotColor = STATUS_COLOR[status] ?? STATUS_COLOR.online;
  const ringColor = TYPE_COLOR[type] ?? TYPE_COLOR.tank;
  const icon = TYPE_SVG[type] ?? TYPE_SVG.tank;

  const el = document.createElement('div');
  el.className = 'mapbox-marker';
  el.innerHTML = `
    <div style="
      position: relative;
      width: 46px;
      height: 46px;
      cursor: pointer;
    ">
      <!-- Pulse ring for online devices -->
      ${status === 'online' ? `
        <div style="
          position: absolute; inset: -6px;
          border-radius: 50%;
          background: ${dotColor};
          opacity: 0.25;
          animation: mb-ping 1.8s ease-in-out infinite;
        "></div>` : ''}

      <!-- Outer ring (type color) -->
      <div style="
        position: absolute; inset: 0;
        border-radius: 50%;
        border: 3px solid ${ringColor};
        background: ${dotColor};
        box-shadow: 0 4px 14px rgba(0,0,0,0.28);
        display: flex;
        align-items: center;
        justify-content: center;
        transition: transform 0.15s ease;
      " class="mb-marker-inner">
        ${icon}
      </div>

      <!-- Status dot (bottom-right) -->
      <div style="
        position: absolute;
        bottom: 1px; right: 1px;
        width: 12px; height: 12px;
        border-radius: 50%;
        background: ${dotColor};
        border: 2px solid white;
        box-shadow: 0 1px 4px rgba(0,0,0,0.3);
      "></div>
    </div>
  `;
  return el;
}

function buildPopupHTML(loc: MapLocation): string {
  const status = loc.status ?? 'online';
  const dotColor = STATUS_COLOR[status] ?? STATUS_COLOR.online;
  const type = loc.type ?? 'tank';
  const ringColor = TYPE_COLOR[type] ?? TYPE_COLOR.tank;

  const rows: string[] = [];
  /* 
  if (loc.deviceId)
    rows.push(`<div style="display:flex;justify-content:space-between;gap:16px"><span style="color:#94a3b8">Device ID</span><span style="font-family:monospace;font-size:12px">${loc.deviceId}</span></div>`);
  */

  if (loc.fillLevelPercent != null)
    rows.push(`<div style="display:flex;justify-content:space-between;gap:16px"><span style="color:#94a3b8">Fill Level</span><span>${loc.fillLevelPercent.toFixed(1)}%</span></div>`);
  if (loc.batteryPercent != null)
    rows.push(`<div style="display:flex;justify-content:space-between;gap:16px"><span style="color:#94a3b8">Battery</span><span>${loc.batteryPercent.toFixed(1)}%</span></div>`);

  /*
  rows.push(`<div style="display:flex;justify-content:space-between;gap:16px"><span style="color:#94a3b8">Lat / Lng</span><span>${loc.latitude.toFixed(5)}, ${loc.longitude.toFixed(5)}</span></div>`);
  if (loc.lastUpdated)
    rows.push(`<div style="display:flex;justify-content:space-between;gap:16px"><span style="color:#94a3b8">Updated</span><span>${loc.lastUpdated}</span></div>`);
  */

  return `
    <div style="
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
      min-width: 220px;
      padding: 4px 2px;
    ">
      <!-- Header -->
      <div style="
        display:flex; align-items:center; gap:10px;
        padding-bottom:10px; margin-bottom:10px;
        border-bottom: 1px solid #e2e8f0;
      ">
        <div style="
          width:36px; height:36px; border-radius:50%;
          background:${dotColor};
          border: 2.5px solid ${ringColor};
          display:flex; align-items:center; justify-content:center;
          flex-shrink:0;
        ">${TYPE_SVG[type] ?? TYPE_SVG.tank}</div>
        <div>
          <div style="font-weight:700; font-size:14px; color:#0f172a; line-height:1.2">
            ${loc.name ?? 'Unknown Device'}
          </div>
          <div style="
            display:inline-block; margin-top:3px;
            padding:1px 8px; border-radius:9999px;
            background:${dotColor}22; color:${dotColor};
            font-size:12px; font-weight:600; text-transform:uppercase;
          ">${status}</div>
        </div>
      </div>

      <!-- Data rows -->
      <div style="display:flex;flex-direction:column;gap:6px;font-size:12px;color:#1e293b">
        ${rows.join('')}
      </div>

      <!-- Directions button -->
      <!--
      <button
        onclick="window.__mapboxGetDirections && window.__mapboxGetDirections(${loc.latitude}, ${loc.longitude}, '${(loc.name ?? '').replace(/'/g, '&apos;')}')"
        style="
          margin-top:12px; width:100%;
          padding:7px 0; border-radius:8px;
          background:${ringColor}; color:white;
          font-size:12px; font-weight:600; border:none; cursor:pointer;
          transition: opacity 0.15s;
        "
        onmouseover="this.style.opacity='0.85'"
        onmouseout="this.style.opacity='1'"
      >
        🧭 Get Directions
      </button>
      -->
    </div>
  `;
}

// ─── Inject global keyframe once ─────────────────────────────────────────────
// let styleInjected = false;
// function injectStyles() {
//   if (styleInjected) return;
//   styleInjected = true;
//   const style = document.createElement('style');
//   style.textContent = `
//     @keyframes mb-ping {
//       0%   { transform: scale(1);   opacity: 0.25; }
//       70%  { transform: scale(1.9); opacity: 0;    }
//       100% { transform: scale(1);   opacity: 0;    }
//     }
//     .mb-marker-inner:hover { transform: scale(1.12); }
//     .mapboxgl-popup-content {
//       border-radius: 14px !important;
//       padding: 14px 16px !important;
//       box-shadow: 0 8px 32px rgba(0,0,0,0.18) !important;
//     }
//     .mapboxgl-popup-tip { display: none !important; }
//   `;
//   document.head.appendChild(style);
// }

// ─── Route drawing helpers ────────────────────────────────────────────────────
async function drawRoute(
  map: mapboxgl.Map,
  from: [number, number],
  to: [number, number],
  mode: 'driving' | 'walking' | 'cycling' = 'driving'
) {
  const token = mapboxgl.accessToken;
  const url = `https://api.mapbox.com/directions/v5/mapbox/${mode}/${from[0]},${from[1]};${to[0]},${to[1]}?geometries=geojson&overview=full&access_token=${token}`;
  try {
    const res = await fetch(url);
    const data = await res.json();
    const route = data.routes?.[0];
    if (!route) return;

    const geojson: GeoJSON.Feature<GeoJSON.LineString> = {
      type: 'Feature',
      properties: {},
      geometry: route.geometry,
    };

    if (map.getSource('mb-route')) {
      (map.getSource('mb-route') as mapboxgl.GeoJSONSource).setData(geojson);
    } else {
      map.addSource('mb-route', { type: 'geojson', data: geojson });
      map.addLayer({
        id: 'mb-route-line',
        type: 'line',
        source: 'mb-route',
        layout: { 'line-join': 'round', 'line-cap': 'round' },
        paint: {
          'line-color': '#0ea5e9',
          'line-width': 5,
          'line-opacity': 0.85,
        },
      });
    }

    const duration = Math.round(route.duration / 60);
    const distKm = (route.distance / 1000).toFixed(1);
    // Brief toast-style banner
    const banner = document.createElement('div');
    banner.style.cssText = `
      position:fixed; bottom:24px; left:50%; transform:translateX(-50%);
      background:#0f172a; color:white; padding:10px 20px; border-radius:12px;
      font-size:13px; font-weight:600; z-index:9999;
      box-shadow:0 4px 20px rgba(0,0,0,0.3);
      animation: mb-ping 0s; opacity:1;
    `;
    banner.textContent = `🚗 ${duration} min · ${distKm} km`;
    document.body.appendChild(banner);
    setTimeout(() => banner.remove(), 5000);
  } catch (e) {
    console.error('[MapboxMap] Directions error:', e);
  }
}

// ─── Theme helpers ───────────────────────────────────────────────────────────
const STREETS_STYLE = 'mapbox://styles/mapbox/streets-v12';
const SATELLITE_STYLE = 'mapbox://styles/mapbox/satellite-streets-v12';
const DARK_STYLE = 'mapbox://styles/mapbox/dark-v11';

function isDarkMode(): boolean {
  return document.documentElement.classList.contains('dark');
}

function getPrimaryColor(): string {
  const root = document.documentElement;
  const primaryVal = getComputedStyle(root).getPropertyValue('--primary').trim();
  if (primaryVal) {
    const parts = primaryVal.split(' ').filter(Boolean);
    if (parts.length >= 3) {
      return `hsl(${parts.join(', ')})`;
    }
  }
  return '#0ea5e9'; // fallback
}

// ─── Main Component ─────────────────────────────────────────────────────────────────
const MapboxMap: React.FC<MapboxMapProps> = ({ locations, height = '420px', routePath, deviceType }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<mapboxgl.Map | null>(null);
  const markersRef = useRef<Map<string, mapboxgl.Marker>>(new Map());
  const userMarkerRef = useRef<mapboxgl.Marker | null>(null);
  const mapStyleRef = useRef<string>(isDarkMode() ? DARK_STYLE : STREETS_STYLE);
  const [isSatellite, setIsSatellite] = useState(false);
  const hasFitRef = useRef<boolean>(false);

  // ── watch for dark/light class changes on <html> ─────────────────────────
  useEffect(() => {
    const applyTheme = () => {
      const map = mapRef.current;
      if (!map) return;
      const target = isDarkMode() ? DARK_STYLE : STREETS_STYLE;
      if (mapStyleRef.current === SATELLITE_STYLE) return; // keep satellite if user chose it
      map.setStyle(target);
    };

    const observer = new MutationObserver(applyTheme);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    });
    return () => observer.disconnect();
  }, []);

  // ── initialise map once ──────────────────────────────────────────────────
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    // injectStyles();

    const center: [number, number] =
      locations.length
        ? [locations[0].longitude, locations[0].latitude]
        : [80.5852, 16.4456]; // Mangalagiri-Tadepalli default

    const map = new mapboxgl.Map({
      container: containerRef.current,
      style: isDarkMode() ? DARK_STYLE : STREETS_STYLE,
      center,
      zoom: 13,
      attributionControl: false,
    });

    map.addControl(new mapboxgl.NavigationControl(), 'top-right');
    map.addControl(new mapboxgl.FullscreenControl(), 'top-right');
    map.addControl(
      new mapboxgl.GeolocateControl({
        positionOptions: { enableHighAccuracy: true },
        trackUserLocation: true,
        showUserHeading: true,
      }),
      'top-right'
    );
    map.addControl(
      new mapboxgl.AttributionControl({ compact: true }),
      'bottom-right'
    );

    map.on('load', () => {
      map.resize();
    });

    const resizeObserver = new ResizeObserver(() => {
      if (mapRef.current) {
        mapRef.current.resize();
      }
    });
    if (containerRef.current) {
      resizeObserver.observe(containerRef.current);
    }

    mapRef.current = map;
    return () => {
      resizeObserver.disconnect();
      map.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── register global directions handler ──────────────────────────────────
  useEffect(() => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (window as any).__mapboxGetDirections = (
      lat: number,
      lng: number,
      name: string
    ) => {
      if (!navigator.geolocation) {
        alert('Geolocation not supported by your browser.');
        return;
      }
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const map = mapRef.current;
          if (!map) return;
          const from: [number, number] = [pos.coords.longitude, pos.coords.latitude];
          const to: [number, number] = [lng, lat];

          // Drop user marker
          if (userMarkerRef.current) userMarkerRef.current.remove();
          const el = document.createElement('div');
          el.innerHTML = `
            <div style="
              width:20px;height:20px;border-radius:50%;
              background:#0ea5e9;border:3px solid white;
              box-shadow:0 2px 8px rgba(0,0,0,0.3);
            "></div>`;
          userMarkerRef.current = new mapboxgl.Marker({ element: el })
            .setLngLat(from)
            .addTo(map);

          drawRoute(map, from, to, 'driving');
          map.fitBounds([from, to], { padding: 80, maxZoom: 15 });
        },
        () => alert('Could not get your location. Please allow location access.'),
        { enableHighAccuracy: true }
      );
    };

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return () => { delete (window as any).__mapboxGetDirections; };
  }, []);

  // ── sync markers when locations change (WebSocket updates) ──────────────
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const syncMarkers = () => {
      const incomingIds = new Set(
        locations.map((l) => l.deviceId ?? `${l.latitude},${l.longitude}`)
      );

      // Remove stale markers
      markersRef.current.forEach((marker, key) => {
        if (!incomingIds.has(key)) {
          marker.remove();
          markersRef.current.delete(key);
        }
      });

      // Add / update markers
      locations.forEach((loc) => {
        const key = loc.deviceId ?? `${loc.latitude},${loc.longitude}`;
        const lngLat: mapboxgl.LngLatLike = [loc.longitude, loc.latitude];

        if (markersRef.current.has(key)) {
          // Just update position (handles GPS drift) — popup rebuilt on next open
          markersRef.current.get(key)!.setLngLat(lngLat);
        } else {
          const el = buildMarkerEl(loc);
          const popup = new mapboxgl.Popup({
            offset: 20,
            closeButton: true,
            maxWidth: '280px',
          }).setHTML(buildPopupHTML(loc));

          const marker = new mapboxgl.Marker({ element: el, anchor: 'bottom' })
            .setLngLat(lngLat)
            .setPopup(popup)
            .addTo(map);

          // Click only — hover open/close caused phantom interactions with WebSocket updates
          el.addEventListener('click', () => marker.togglePopup());

          markersRef.current.set(key, marker);
        }
      });

      // Fit bounds only once on first load — never on WebSocket updates
      if (locations.length > 0 && !hasFitRef.current) {
        hasFitRef.current = true;
        const bounds = new mapboxgl.LngLatBounds();
        locations.forEach((l) => bounds.extend([l.longitude, l.latitude]));
        map.fitBounds(bounds, { padding: 60, maxZoom: 15, duration: 800 });
      }
    };

    if (map.loaded()) {
      syncMarkers();
    } else {
      map.once('load', syncMarkers);
    }
  }, [locations]);

  // ── draw optimized route ────────────────────────────────────────────────────
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const drawOptimizedRoute = (fitToRoute: boolean) => {
      // Validate Route Data
      if (!routePath || routePath.length < 2) {
        if (map.getSource('optimized-route')) {
          (map.getSource('optimized-route') as mapboxgl.GeoJSONSource).setData({ type: 'FeatureCollection', features: [] });
        }
        return;
      }

      // Backend guarantees street_path as [lat, lng]; Mapbox needs [lng, lat] with explicit tuple casting
      const coordinates = routePath.map(([lat, lng]) => [lng, lat]) as [number, number][];

      const geojson: GeoJSON.Feature<GeoJSON.LineString> = {
        type: 'Feature',
        properties: {},
        geometry: {
          type: 'LineString',
          coordinates: coordinates,
        },
      };

      if (map.getSource('optimized-route')) {
        (map.getSource('optimized-route') as mapboxgl.GeoJSONSource).setData(geojson);
      } else {
        map.addSource('optimized-route', { type: 'geojson', data: geojson });
      }

      if (!map.getLayer('optimized-route-line')) {
        map.addLayer({
          id: 'optimized-route-line',
          type: 'line',
          source: 'optimized-route',
          layout: { 'line-join': 'round', 'line-cap': 'round' },
          paint: {
            'line-color': getPrimaryColor(),
            'line-width': 5,
            'line-opacity': 0.85,
          },
        });
      } else {
        // Update color if layer already exists
        map.setPaintProperty('optimized-route-line', 'line-color', getPrimaryColor());
      }

      // Fit Bounds Safely with explicit initialization to prevent LngLatBounds extension errors
      if (fitToRoute && coordinates.length > 0) {
        const bounds = new mapboxgl.LngLatBounds(coordinates[0], coordinates[0]);
        coordinates.forEach(coord => bounds.extend(coord));
        map.fitBounds(bounds, { padding: 80, maxZoom: 16, duration: 800 });
      }
    };

    if (map.loaded()) {
      drawOptimizedRoute(true);
    } else {
      map.once('load', () => drawOptimizedRoute(true));
    }

    // Handle Map Style Changes: re-add route after style reload, without resetting the view
    const handleStyleLoad = () => {
      drawOptimizedRoute(false);
    };

    map.on('style.load', handleStyleLoad);

    return () => {
      map.off('style.load', handleStyleLoad);
    };
  }, [routePath, deviceType]);

  const toggleSatellite = () => {
    const map = mapRef.current;
    if (!map) return;
    if (isSatellite) {
      const next = isDarkMode() ? DARK_STYLE : STREETS_STYLE;
      mapStyleRef.current = next;
      map.setStyle(next);
      setIsSatellite(false);
    } else {
      mapStyleRef.current = SATELLITE_STYLE;
      map.setStyle(SATELLITE_STYLE);
      setIsSatellite(true);
    }
  };

  return (
    <div style={{ position: 'relative', width: '100%', height }}>
      <style>{`
        .mapboxgl-popup { max-width: 320px !important; z-index: 100 !important; }
        .mapboxgl-popup-content {
          border-radius: 14px !important;
          padding: 14px 16px !important;
          background: rgba(255, 255, 255, 0.95) !important;
          border: 1px solid rgba(8, 183, 194, 0.25) !important;
          box-shadow: 0 16px 36px -6px rgba(0, 0, 0, 0.2), 0 0 16px -2px rgba(8, 183, 194, 0.15) !important;
          backdrop-filter: blur(16px) saturate(180%) !important;
          -webkit-backdrop-filter: blur(16px) saturate(180%) !important;
        }
        .dark .mapboxgl-popup-content {
          background: rgba(10, 24, 38, 0.95) !important;
          border-color: rgba(8, 183, 194, 0.3) !important;
          box-shadow: 0 20px 48px -6px rgba(0, 0, 0, 0.6) !important;
          color: #f1f5f9 !important;
        }
        .mapboxgl-popup-close-button {
          top: 8px !important; right: 8px !important; font-size: 16px !important;
          color: #94a3b8 !important; padding: 4px 8px !important; border-radius: 6px !important;
        }
        .mapboxgl-popup-close-button:hover {
          color: #0f172a !important; background-color: rgba(8, 183, 194, 0.15) !important;
        }
        .dark .mapboxgl-popup-close-button:hover { color: #ffffff !important; }
        .mapboxgl-popup-tip { border-top-color: rgba(255, 255, 255, 0.95) !important; }
        .dark .mapboxgl-popup-tip { border-top-color: rgba(10, 24, 38, 0.95) !important; }
      `}</style>
      <div ref={containerRef} style={{ width: '100%', height: '100%', borderRadius: '12px' }} />

      {/* Street / Satellite toggle */}
      <button
        onClick={toggleSatellite}
        title={isSatellite ? 'Switch to Street view' : 'Switch to Satellite view'}
        style={{
          position: 'absolute',
          bottom: 36,
          left: 12,
          zIndex: 10,
          display: 'flex',
          alignItems: 'center',
          gap: 6,
          padding: '7px 13px',
          borderRadius: 8,
          border: '1.5px solid rgba(0,0,0,0.15)',
          background: isSatellite ? '#0f172a' : 'rgba(255,255,255,0.95)',
          color: isSatellite ? '#f8fafc' : '#0f172a',
          fontSize: 12,
          fontWeight: 600,
          cursor: 'pointer',
          boxShadow: '0 2px 10px rgba(0,0,0,0.15)',
          backdropFilter: 'blur(6px)',
          transition: 'all 0.2s ease',
        }}
      >
        {isSatellite ? (
          <>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
              <polyline points="9 22 9 12 15 12 15 22" />
            </svg>
            Street View
          </>
        ) : (
          <>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10" />
              <line x1="2" y1="12" x2="22" y2="12" />
              <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
            </svg>
            Satellite
          </>
        )}
      </button>
    </div>
  );
};

export default MapboxMap;