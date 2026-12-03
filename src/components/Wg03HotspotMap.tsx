import React, { useEffect, useMemo, useRef, useState } from 'react';
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';
import { Droplets, MapPin } from 'lucide-react';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { ErrorState } from '@/components/ui/ErrorState';
import { SkeletonLoader } from '@/components/ui/SkeletonLoader';
import {
  WG01_PANEL_CARD_CLASS,
  WG01_PANEL_HEADER_CLASS,
  WG01_SECTION_TITLE_CLASS,
} from './ProvenanceBadge';
import { SEVERITY_META, formatLocalityName } from '@/utils/wg03Labels';
import type { Wg03Complaint, Wg03Hotspot, Wg03RiskSeverity } from '@/lib/api/wg03Types';

interface Wg03HotspotMapProps {
  geojson: GeoJSON.FeatureCollection | undefined;
  hotspots: Wg03Hotspot[];
  complaints: Wg03Complaint[];
  selectedWardNo: number | null;
  isLoading: boolean;
  isError: boolean;
  onSelectWard: (wardNo: number) => void;
  onRetry?: () => void;
}

const SEVERITY_ITEMS: ReadonlyArray<{
  key: Wg03RiskSeverity;
  label: string;
  color: string;
}> = [
  { key: 'CRITICAL', label: 'Critical', color: '#dc2626' },
  { key: 'HIGH', label: 'High', color: '#ea580c' },
  { key: 'MEDIUM', label: 'Medium', color: '#eab308' },
  { key: 'LOW', label: 'Low', color: '#16a34a' },
];

const SEV_RANK: Record<Wg03RiskSeverity, number> = {
  CRITICAL: 4,
  HIGH: 3,
  MEDIUM: 2,
  LOW: 1,
};

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function buildPolygonCountColor(isDark: boolean): mapboxgl.Expression {
  return [
    'step',
    ['get', 'wg03_count'],
    isDark ? '#0f172a' : '#f1f5f9',
    1,
    '#bae6fd',
    3,
    '#38bdf8',
    5,
    '#0e7390',
  ];
}

export const Wg03HotspotMap: React.FC<Wg03HotspotMapProps> = ({
  geojson,
  hotspots,
  complaints,
  selectedWardNo,
  isLoading,
  isError,
  onSelectWard,
  onRetry,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<mapboxgl.Map | null>(null);
  const markersRef = useRef<mapboxgl.Marker[]>([]);
  const onSelectWardRef = useRef(onSelectWard);
  const enrichedGeoRef = useRef<GeoJSON.FeatureCollection | null>(null);
  const selectedWardRef = useRef<number | null>(selectedWardNo);
  const mapReadyRef = useRef(false);
  const [mapReady, setMapReady] = useState(false);
  const [mapFailed, setMapFailed] = useState(false);

  onSelectWardRef.current = onSelectWard;
  selectedWardRef.current = selectedWardNo;

  const token = (import.meta.env.VITE_MAPBOX_TOKEN as string | undefined) || '';

  const enrichedGeoJson = useMemo<GeoJSON.FeatureCollection | null>(() => {
    if (!geojson) return null;
    const countByWard = new Map<number, number>();
    for (const c of complaints) {
      countByWard.set(c.ward_no, (countByWard.get(c.ward_no) ?? 0) + 1);
    }
    const maxSevByWard = new Map<number, { rank: number; sev: string }>();
    for (const h of hotspots) {
      const rank = SEV_RANK[h.severity] ?? 0;
      const cur = maxSevByWard.get(h.ward_no);
      if (!cur || rank > cur.rank) {
        maxSevByWard.set(h.ward_no, { rank, sev: h.severity });
      }
      if (!countByWard.has(h.ward_no)) {
        countByWard.set(h.ward_no, h.complaint_count);
      }
    }

    return {
      type: 'FeatureCollection',
      features: geojson.features.map((feat) => {
        const wno = Number(feat.properties?.ward_no);
        const cnt = countByWard.get(wno) ?? 0;
        const sevInfo = maxSevByWard.get(wno);
        return {
          ...feat,
          properties: {
            ...feat.properties,
            wg03_count: cnt,
            wg03_sev: sevInfo?.sev ?? 'None',
            wg03_label: `W${wno}`,
          },
        };
      }),
    };
  }, [geojson, hotspots, complaints]);

  enrichedGeoRef.current = enrichedGeoJson;
  const hasGeoJson = Boolean(geojson);

  useEffect(() => {
    const initialGeo = enrichedGeoRef.current;
    if (isLoading || isError || mapFailed || !token || !containerRef.current || mapRef.current) {
      return;
    }

    mapboxgl.accessToken = token;
    const isDark = document.documentElement.classList.contains('dark');
    const styleUrl = isDark
      ? 'mapbox://styles/mapbox/dark-v11'
      : 'mapbox://styles/mapbox/light-v11';

    let map: mapboxgl.Map;
    try {
      map = new mapboxgl.Map({
        container: containerRef.current,
        style: styleUrl,
        center: [80.57, 16.44],
        zoom: 11.2,
      });
    } catch {
      setMapFailed(true);
      return undefined;
    }

    mapRef.current = map;
    map.addControl(
      new mapboxgl.NavigationControl({ showCompass: true, visualizePitch: false }),
      'top-right'
    );
    map.addControl(new mapboxgl.ScaleControl({ maxWidth: 90, unit: 'metric' }), 'bottom-right');

    const popup = new mapboxgl.Popup({ closeButton: false, closeOnClick: false, offset: 12 });

    map.on('error', () => {
      if (!mapReadyRef.current) {
        setMapFailed(true);
      }
    });

    map.on('load', () => {
      const latestGeo = enrichedGeoRef.current ?? initialGeo;
      if (latestGeo && !map.getSource('wg03-wards')) {
        map.addSource('wg03-wards', { type: 'geojson', data: latestGeo });

        map.addLayer({
          id: 'wg03-wards-fill',
          type: 'fill',
          source: 'wg03-wards',
          paint: {
            'fill-color': buildPolygonCountColor(isDark),
            'fill-opacity': ['case', ['==', ['get', 'wg03_count'], 0], 0.12, 0.42],
          },
        });

        map.addLayer({
          id: 'wg03-wards-outline',
          type: 'line',
          source: 'wg03-wards',
          layout: { 'line-join': 'round', 'line-cap': 'round' },
          paint: {
            'line-color': isDark ? '#64748b' : '#475569',
            'line-width': 1,
            'line-opacity': 0.8,
          },
        });

        map.addLayer({
          id: 'wg03-wards-selected-outline',
          type: 'line',
          source: 'wg03-wards',
          filter: ['==', ['to-number', ['get', 'ward_no']], selectedWardRef.current ?? -1],
          layout: { 'line-join': 'round', 'line-cap': 'round' },
          paint: {
            'line-color': isDark ? '#00D2FF' : '#0E7390',
            'line-width': 2.5,
            'line-opacity': 0.95,
          },
        });

        map.addLayer({
          id: 'wg03-ward-labels',
          type: 'symbol',
          source: 'wg03-wards',
          minzoom: 11.4,
          layout: {
            'text-field': ['get', 'wg03_label'],
            'text-size': ['interpolate', ['linear'], ['zoom'], 11.4, 9.5, 13.5, 11.5],
            'text-font': ['DIN Offc Pro Medium', 'Arial Unicode MS Regular'],
            'text-allow-overlap': false,
          },
          paint: {
            'text-color': isDark ? '#cbd5e1' : '#334155',
            'text-halo-color': isDark ? '#0f172a' : '#ffffff',
            'text-halo-width': 1.5,
          },
        });

        const bounds = new mapboxgl.LngLatBounds();
        for (const f of latestGeo.features) {
          const g = f.geometry;
          if (g.type === 'Polygon') {
            g.coordinates[0].forEach((c) => bounds.extend(c as [number, number]));
          } else if (g.type === 'MultiPolygon') {
            g.coordinates.forEach((p) => p[0].forEach((c) => bounds.extend(c as [number, number])));
          }
        }
        if (!bounds.isEmpty()) {
          map.fitBounds(bounds, {
            padding: { top: 24, bottom: 24, left: 24, right: 52 },
            duration: 0,
          });
        }

        map.on('mousemove', 'wg03-wards-fill', (e) => {
          const feat = e.features?.[0];
          if (!feat?.properties) return;
          map.getCanvas().style.cursor = 'pointer';
          const p = feat.properties;
          const title = escapeHtml(`Ward ${String(p.ward_no)}: ${String(p.ward_name ?? '')}`);
          const countText = escapeHtml(String(p.wg03_count ?? 0));
          const sevText = escapeHtml(String(p.wg03_sev ?? 'None'));
          popup
            .setLngLat(e.lngLat)
            .setHTML(
              `<div style="font-size:12px;line-height:1.45;color:#0f172a;padding:2px 4px">
                <strong style="color:#0E7390">${title}</strong><br/>
                Complaints: <b>${countText}</b> · Alert Severity: <b>${sevText}</b>
              </div>`
            )
            .addTo(map);
        });

        map.on('mouseleave', 'wg03-wards-fill', () => {
          map.getCanvas().style.cursor = '';
          popup.remove();
        });

        map.on('click', 'wg03-wards-fill', (e) => {
          const wno = Number(e.features?.[0]?.properties?.ward_no);
          if (Number.isFinite(wno) && wno > 0) onSelectWardRef.current(wno);
        });
      }

      map.resize();
      mapReadyRef.current = true;
      setMapReady(true);
    });

    const observer = new ResizeObserver(() => map.resize());
    observer.observe(containerRef.current);

    return () => {
      observer.disconnect();
      popup.remove();
      markersRef.current.forEach((m) => m.remove());
      markersRef.current = [];
      map.remove();
      mapRef.current = null;
      mapReadyRef.current = false;
      setMapReady(false);
    };
  }, [hasGeoJson, isLoading, isError, mapFailed, token]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;

    if (enrichedGeoJson) {
      const src = map.getSource('wg03-wards') as mapboxgl.GeoJSONSource | undefined;
      if (src) src.setData(enrichedGeoJson);
    }

    if (map.getLayer('wg03-wards-selected-outline')) {
      map.setFilter('wg03-wards-selected-outline', [
        '==',
        ['to-number', ['get', 'ward_no']],
        selectedWardNo ?? -1,
      ]);
    }

    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];

    for (const h of hotspots) {
      if (h.centroid_lat == null || h.centroid_lon == null) continue;
      const color = SEVERITY_META[h.severity].color;
      // Marker sized proportionally to complaint count
      const markerSize = Math.min(34, Math.max(18, 14 + h.complaint_count * 2.5));
      const isSelected = selectedWardNo === h.ward_no;

      const wrapper = document.createElement('button');
      wrapper.type = 'button';
      wrapper.className = 'group relative flex items-center justify-center cursor-pointer focus:outline-none';
      wrapper.style.width = `${markerSize + 8}px`;
      wrapper.style.height = `${markerSize + 8}px`;
      wrapper.style.background = 'transparent';
      wrapper.style.border = 'none';
      wrapper.style.padding = '0';
      wrapper.setAttribute(
        'aria-label',
        `Ward ${h.ward_no} hotspot (${h.severity}, ${h.complaint_count} reports)`
      );
      wrapper.onclick = (ev) => {
        ev.stopPropagation();
        onSelectWardRef.current(h.ward_no);
      };

      // Pulse ring for emerging clusters
      if (h.is_emerging) {
        const pulse = document.createElement('span');
        pulse.className = 'absolute rounded-full animate-ping pointer-events-none';
        pulse.style.width = `${markerSize + 10}px`;
        pulse.style.height = `${markerSize + 10}px`;
        pulse.style.backgroundColor = color;
        pulse.style.opacity = '0.35';
        wrapper.appendChild(pulse);
      }

      // Marker body: droplet-ring for health risk, solid circle otherwise
      const circle = document.createElement('span');
      circle.className =
        'relative flex items-center justify-center rounded-full shadow-md transition-transform group-hover:scale-110';
      circle.style.width = `${markerSize}px`;
      circle.style.height = `${markerSize}px`;
      circle.style.backgroundColor = h.health_risk ? '#ffffff' : color;
      circle.style.border = h.health_risk ? `3px solid ${color}` : '2px solid #ffffff';
      if (isSelected) {
        circle.style.boxShadow = '0 0 0 3px #08B7C2, 0 2px 8px rgba(0,0,0,0.35)';
      }

      if (h.health_risk) {
        circle.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="${Math.round(
          markerSize * 0.56
        )}" height="${Math.round(
          markerSize * 0.56
        )}" viewBox="0 0 24 24" fill="${color}" stroke="${color}" stroke-width="1.8"><path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/></svg>`;
      } else {
        const countSpan = document.createElement('span');
        countSpan.style.fontSize = '10px';
        countSpan.style.fontWeight = '700';
        countSpan.style.color = '#ffffff';
        countSpan.textContent = String(h.complaint_count);
        circle.appendChild(countSpan);
      }
      wrapper.appendChild(circle);

      const labelPill = document.createElement('span');
      labelPill.className =
        'pointer-events-none absolute top-full left-1/2 -translate-x-1/2 mt-1 px-1.5 py-0.5 rounded text-[10px] font-medium leading-none whitespace-nowrap shadow-sm border';
      labelPill.style.backgroundColor = isSelected ? '#0E7390' : 'rgba(255,255,255,0.94)';
      labelPill.style.color = isSelected ? '#ffffff' : '#0f172a';
      labelPill.style.borderColor = isSelected ? '#08B7C2' : 'rgba(148,163,184,0.6)';
      labelPill.textContent = `W${h.ward_no} · ${formatLocalityName(
        h.locality_key,
        h.ward_name
      ).slice(0, 15)} (${h.complaint_count})`;
      wrapper.appendChild(labelPill);

      const wardTitle = escapeHtml(
        `Ward ${h.ward_no}${h.ward_name ? ` – ${h.ward_name}` : ''}`
      );
      const locText = escapeHtml(formatLocalityName(h.locality_key, h.ward_name));
      const catText = escapeHtml(h.category_code);
      const sevText = escapeHtml(SEVERITY_META[h.severity].label);
      const healthNote = h.health_risk ? ' · <b>Health Risk</b>' : '';
      const emergingNote = h.is_emerging ? ' · Rising' : '';

      const markerPopup = new mapboxgl.Popup({ offset: 16, closeButton: false }).setHTML(
        `<div style="font-size:12px;line-height:1.45;color:#0f172a;padding:2px 4px">
          <strong style="color:#0E7390">${wardTitle}</strong><br/>
          ${locText} · <b>${catText}</b><br/>
          ${h.complaint_count} reports in ${h.distinct_days}d · <b>${sevText}</b>${healthNote}${emergingNote}
        </div>`
      );

      const marker = new mapboxgl.Marker({ element: wrapper, anchor: 'center' })
        .setLngLat([h.centroid_lon, h.centroid_lat])
        .setPopup(markerPopup)
        .addTo(map);
      markersRef.current.push(marker);
    }
  }, [mapReady, enrichedGeoJson, hotspots, selectedWardNo]);

  return (
    <Card className={WG01_PANEL_CARD_CLASS}>
      <CardHeader className={`${WG01_PANEL_HEADER_CLASS} flex flex-row flex-wrap items-center justify-between gap-3`}>
        <div>
          <h2 className={WG01_SECTION_TITLE_CLASS}>
            Ward &amp; Locality Hotspot Map
          </h2>
          <p className="text-xs text-slate-500 dark:text-[#94A3B8] pl-3.5 mt-0.5">
            {hotspots.length} active cluster{hotspots.length === 1 ? '' : 's'} across municipal
            ward boundaries
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-[11px] font-medium text-slate-700 dark:text-slate-300">
          {SEVERITY_ITEMS.map((item) => (
            <span key={item.key} className="inline-flex items-center gap-1.5">
              <span
                className="h-2.5 w-2.5 rounded-full shrink-0 border border-black/10"
                style={{ backgroundColor: item.color }}
                aria-hidden="true"
              />
              {item.label}
            </span>
          ))}
          <span className="inline-flex items-center gap-1 text-red-700 dark:text-red-300 border-l border-slate-200 dark:border-slate-700 pl-2.5">
            <Droplets className="h-3 w-3" />
            Health Risk
          </span>
        </div>
      </CardHeader>

      <CardContent className="p-3">
        {isError ? (
          <ErrorState message="Unable to load ward boundaries." onRetry={onRetry} />
        ) : isLoading ? (
          <SkeletonLoader className="h-[340px] lg:h-[400px] w-full rounded-md" />
        ) : !mapFailed ? (
          <div
            ref={containerRef}
            className="h-[340px] lg:h-[400px] w-full rounded-md overflow-hidden border border-slate-200 dark:border-[#0096C7]/35"
          />
        ) : (
          <div className="h-[340px] lg:h-[400px] overflow-y-auto rounded-md border border-slate-200 dark:border-[#0096C7]/30 bg-slate-50/70 dark:bg-[#05152A]/70 p-3">
            <p className="text-xs text-muted-foreground mb-2.5 flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 text-[#08B7C2]" />
              Spatial ward fallback ({geojson?.features.length ?? 64} wards loaded)
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {hotspots.map((h, i) => (
                <button
                  key={`${h.ward_no}-${h.category_code}-${i}`}
                  type="button"
                  onClick={() => onSelectWard(h.ward_no)}
                  className="text-left rounded-lg border border-slate-200 dark:border-[#0096C7]/30 bg-white dark:bg-[#071F3B] p-2.5 hover:border-[#08B7C2]"
                >
                  <div className="text-xs font-bold">
                    Ward {h.ward_no} · {formatLocalityName(h.locality_key, h.ward_name)}
                  </div>
                  <div className="text-[11px] text-muted-foreground mt-0.5">
                    {h.category_code} · {h.complaint_count} reports ({h.severity})
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
