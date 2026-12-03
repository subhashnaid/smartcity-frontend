import React, { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { StatusBadge } from '@/components/StatusBadge';
import { formatLitresCompact } from '@/utils/wg01Calculations';
import type { Wg01CalculatedTank } from '@/lib/api/wg01Types';
import {
  WG01_FILTER_INPUT_CLASS,
  WG01_PANEL_CARD_CLASS,
  WG01_PANEL_HEADER_CLASS,
  WG01_SECTION_TITLE_CLASS,
} from './ProvenanceBadge';

interface TankMonitoringGridProps {
  tanks: Wg01CalculatedTank[];
  selectedTankId: string;
  onSelectTank: (tankId: string) => void;
}

export const TankMonitoringGrid: React.FC<TankMonitoringGridProps> = ({
  tanks,
  selectedTankId,
  onSelectTank,
}) => {
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return tanks;
    return tanks.filter(
      (t) =>
        t.tank_id.toLowerCase().includes(q) ||
        t.tank_name.toLowerCase().includes(q) ||
        t.device_id.toLowerCase().includes(q)
    );
  }, [tanks, search]);

  return (
    <Card className={WG01_PANEL_CARD_CLASS}>
      <CardHeader className={`${WG01_PANEL_HEADER_CLASS} flex flex-col sm:flex-row sm:items-center justify-between gap-3`}>
        <div>
          <h3 className={WG01_SECTION_TITLE_CLASS}>
            Reservoir Water-Level &amp; Storage Monitoring ({filtered.length} / {tanks.length} Reservoirs)
          </h3>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-[#94A3B8] pl-3.5 mt-0.5">
            Live water depth, available storage volume, and remaining capacity across reservoirs.
          </p>
        </div>
        <div className="relative w-full sm:w-64">
          <Search className="h-3.5 w-3.5 text-muted-foreground absolute left-2.5 top-1/2 -translate-y-1/2" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search tank or sensor..."
            className={`pl-8 h-8 text-xs ${WG01_FILTER_INPUT_CLASS}`}
          />
        </div>
      </CardHeader>

      <CardContent className="p-4 sm:p-5">
        <div className="overflow-x-auto rounded-lg border border-[#08A6C3]/20 dark:border-[#0096C7]/30">
          <Table>
            <TableHeader>
              <TableRow className="bg-[#08B7C2]/5 dark:bg-[#091729]/80">
                <TableHead className="text-xs font-semibold">Tank &amp; Sensor</TableHead>
                <TableHead className="text-xs font-semibold">Status</TableHead>
                <TableHead className="text-xs text-right font-semibold">Distance (cm)</TableHead>
                <TableHead className="text-xs text-right font-semibold">Water Depth</TableHead>
                <TableHead className="text-xs text-right font-semibold">Level %</TableHead>
                <TableHead className="text-xs text-right font-semibold">Available Vol.</TableHead>
                <TableHead className="text-xs text-right font-semibold">Remaining</TableHead>
                <TableHead className="text-xs text-right font-semibold">Storage / Capita</TableHead>
                <TableHead className="text-xs font-semibold">Last Reading</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((t) => {
                const isSelected = t.tank_id === selectedTankId;
                const badgeStatus =
                  t.severity === 'critical' || t.severity === 'offline'
                    ? 'offline'
                    : t.severity === 'low' || t.severity === 'stuck'
                      ? 'warning'
                      : 'online';

                return (
                  <TableRow
                    key={t.tank_id}
                    onClick={() => onSelectTank(t.tank_id)}
                    className={`cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-[#08B7C2]/15 dark:bg-[#00D2FF]/10'
                        : 'hover:bg-[#08B7C2]/5 dark:hover:bg-[#07264A]/40'
                    }`}
                  >
                    <TableCell className="text-xs font-medium">
                      <div className="font-bold text-foreground">
                        {t.tank_id} · {t.tank_name}
                      </div>
                      <div className="text-[11px] text-muted-foreground">
                        {t.tank_type ?? 'ESR'} · {t.device_id} · {t.wards_count} wards ·{' '}
                        {t.population_served.toLocaleString()} pop
                      </div>
                    </TableCell>
                    <TableCell className="text-xs">
                      <StatusBadge status={badgeStatus}>{t.status}</StatusBadge>
                    </TableCell>
                    <TableCell className="text-xs text-right font-mono">
                      {t.latest_distance_cm !== null ? `${t.latest_distance_cm.toFixed(1)}` : '—'}
                    </TableCell>
                    <TableCell className="text-xs text-right font-mono">
                      {t.waterDepthM !== null
                        ? `${t.waterDepthM.toFixed(2)} / ${t.max_water_depth_m.toFixed(1)} m`
                        : '—'}
                    </TableCell>
                    <TableCell className="text-xs text-right font-bold text-[#0E7390] dark:text-[#00D2FF] tabular-nums">
                      {t.waterLevelPct !== null ? `${t.waterLevelPct.toFixed(1)}%` : '—'}
                    </TableCell>
                    <TableCell className="text-xs text-right font-semibold tabular-nums">
                      {formatLitresCompact(t.availableVolumeLitres)}
                    </TableCell>
                    <TableCell className="text-xs text-right text-muted-foreground tabular-nums">
                      {formatLitresCompact(t.remainingCapacityLitres)}
                    </TableCell>
                    <TableCell className="text-xs text-right font-semibold tabular-nums">
                      {t.storagePerCapitaLitres !== null
                        ? `${t.storagePerCapitaLitres.toFixed(1)} L/person`
                        : '—'}
                    </TableCell>
                    <TableCell className="text-[11px] text-muted-foreground whitespace-nowrap">
                      {t.last_seen ? new Date(t.last_seen).toLocaleString() : '—'}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
};
