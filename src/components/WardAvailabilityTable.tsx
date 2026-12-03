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
import type { Wg01WardAvailability } from '@/lib/api/wg01Types';
import {
  WG01_FILTER_INPUT_CLASS,
  WG01_PANEL_CARD_CLASS,
  WG01_PANEL_HEADER_CLASS,
  WG01_SECTION_TITLE_CLASS,
} from './ProvenanceBadge';

interface WardAvailabilityTableProps {
  wards: Wg01WardAvailability[];
  selectedWardNo: number | null;
  onSelectWard: (wardNo: number, tankId: string | null) => void;
}

export const WardAvailabilityTable: React.FC<WardAvailabilityTableProps> = ({
  wards,
  selectedWardNo,
  onSelectWard,
}) => {
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return wards;
    return wards.filter(
      (w) =>
        w.ward_name.toLowerCase().includes(q) ||
        String(w.ward_no).includes(q) ||
        (w.tank_id ?? '').toLowerCase().includes(q)
    );
  }, [wards, search]);

  return (
    <Card className={WG01_PANEL_CARD_CLASS}>
      <CardHeader className={`${WG01_PANEL_HEADER_CLASS} flex flex-col sm:flex-row sm:items-center justify-between gap-3`}>
        <h3 className={WG01_SECTION_TITLE_CLASS}>All Wards ({filtered.length})</h3>
        <div className="relative w-full sm:w-64">
          <Search className="h-3.5 w-3.5 text-muted-foreground absolute left-2.5 top-1/2 -translate-y-1/2" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search ward or tank..."
            className={`pl-8 h-8 text-xs ${WG01_FILTER_INPUT_CLASS}`}
          />
        </div>
      </CardHeader>
      <CardContent className="p-4 sm:p-5">
        <div className="overflow-x-auto rounded-lg border border-[#08A6C3]/20 dark:border-[#0096C7]/30 max-h-[380px]">
          <Table>
            <TableHeader>
              <TableRow className="bg-[#08B7C2]/5 dark:bg-[#091729]/80">
                <TableHead className="text-xs font-semibold">Ward</TableHead>
                <TableHead className="text-xs text-right font-semibold">Population</TableHead>
                <TableHead className="text-xs font-semibold">Reservoir</TableHead>
                <TableHead className="text-xs font-semibold">Sensor Status</TableHead>
                <TableHead className="text-xs text-right font-semibold">Supply Hours</TableHead>
                <TableHead className="text-xs text-right font-semibold">Per Capita (L/day)</TableHead>
                <TableHead className="text-xs font-semibold">Target Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((w) => {
                const isSelected = w.ward_no === selectedWardNo;
                const tankBadgeStatus =
                  w.feedingTankStatus === 'ONLINE'
                    ? 'online'
                    : w.feedingTankStatus === 'STUCK'
                      ? 'warning'
                      : 'offline';
                const lpcdBadgeStatus =
                  w.lpcd === null
                    ? 'offline'
                    : w.meets_lpcd_benchmark
                      ? 'online'
                      : w.lpcd < 55
                        ? 'offline'
                        : 'warning';
                const allocOk = w.allocation_valid !== false;
                return (
                  <TableRow
                    key={w.ward_no}
                    onClick={() => onSelectWard(w.ward_no, w.tank_id)}
                    className={`cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-[#08B7C2]/15 dark:bg-[#00D2FF]/10'
                        : 'hover:bg-[#08B7C2]/5 dark:hover:bg-[#07264A]/40'
                    }`}
                  >
                    <TableCell className="text-xs font-medium">
                      <span className="font-bold">Ward {w.ward_no}</span> · {w.ward_name}
                    </TableCell>
                    <TableCell className="text-xs text-right font-mono">
                      {w.population.toLocaleString()}
                    </TableCell>
                    <TableCell className="text-xs font-medium">{w.tank_id ?? '—'}</TableCell>
                    <TableCell className="text-xs">
                      <StatusBadge status={tankBadgeStatus}>
                        {w.feedingTankStatus ?? 'Unmapped'}
                      </StatusBadge>
                    </TableCell>
                    <TableCell className="text-xs text-right font-bold tabular-nums">
                      {allocOk && w.hours_of_supply !== null ? `${w.hours_of_supply} hrs` : '—'}
                    </TableCell>
                    <TableCell className="text-xs text-right font-extrabold text-[#0E7390] dark:text-[#00D2FF] tabular-nums">
                      {allocOk && w.lpcd !== null ? `${w.lpcd.toFixed(1)}` : '—'}
                    </TableCell>
                    <TableCell className="text-xs">
                      <StatusBadge status={lpcdBadgeStatus}>
                        {w.lpcd === null
                          ? 'No Data'
                          : w.meets_lpcd_benchmark
                            ? 'Meets Target'
                            : w.lpcd < 55
                              ? 'Low Supply'
                              : 'Below Target'}
                      </StatusBadge>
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
