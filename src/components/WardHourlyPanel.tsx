import React, { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { SkeletonLoader } from '@/components/ui/SkeletonLoader';
import { ErrorState } from '@/components/ui/ErrorState';
import { EmptyState } from '@/components/ui/EmptyState';
import type { Wg01WardAvailability, Wg01WardHourly } from '@/lib/api/wg01Types';
import {
  ConfidenceBadge,
  WG01_PANEL_CARD_CLASS,
  WG01_PANEL_HEADER_CLASS,
  WG01_SECTION_TITLE_CLASS,
} from './ProvenanceBadge';

interface WardHourlyPanelProps {
  ward: Wg01WardAvailability | undefined;
  date: string;
  rows: Wg01WardHourly[];
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
}

const TOOLTIP_STYLE: React.CSSProperties = {
  backgroundColor: 'rgba(9, 23, 41, 0.94)',
  borderColor: 'rgba(0, 150, 199, 0.4)',
  borderRadius: '10px',
  color: '#E2E8F0',
  fontSize: '12px',
};

export const WardHourlyPanel: React.FC<WardHourlyPanelProps> = ({
  ward,
  date,
  rows,
  isLoading,
  isError,
  onRetry,
}) => {
  const supplyHoursData = useMemo(() => {
    return rows
      .filter((r) => Boolean(r.is_supplying))
      .map((r) => {
        const dt = new Date(r.ts);
        const hourLabel = dt.toLocaleTimeString('en-IN', {
          hour: '2-digit',
          minute: '2-digit',
          hour12: false,
        });
        const estSuppliedKl = r.supplied_kl ?? 0;
        const estLpcdSlice =
          r.population_served > 0 && r.supplied_kl !== null
            ? (r.supplied_kl * 1000) / r.population_served
            : null;
        return {
          ts: r.ts,
          hourLabel,
          estSuppliedKl,
          estLpcdSlice,
          confidence: r.confidence,
        };
      });
  }, [rows]);

  const dayTotals = useMemo(() => {
    const supplyHours = supplyHoursData.length;
    const totalKl = supplyHoursData.reduce((acc, r) => acc + r.estSuppliedKl, 0);
    const pop = ward?.population ?? rows[0]?.population_served ?? 0;
    const totalLpcd = pop > 0 ? (totalKl * 1000) / pop : null;
    return { supplyHours, totalKl, totalLpcd };
  }, [supplyHoursData, ward, rows]);

  if (isLoading) return <SkeletonLoader variant="card" count={1} />;
  if (isError) {
    return (
      <ErrorState
        title="Unable to Load Hourly Data"
        message={`Could not fetch hourly supply for Ward ${ward?.ward_no ?? ''} on ${date}.`}
        onRetry={onRetry}
      />
    );
  }
  if (supplyHoursData.length === 0) {
    return (
      <EmptyState
        title="No Supply Hours Recorded"
        description={`No supply hours recorded for Ward ${ward?.ward_no ?? ''} on ${date}.`}
      />
    );
  }

  return (
    <Card className={WG01_PANEL_CARD_CLASS}>
      <CardHeader className={WG01_PANEL_HEADER_CLASS}>
        <h3 className={WG01_SECTION_TITLE_CLASS}>
          Ward {ward?.ward_no ?? rows[0]?.ward_no}
          {ward?.ward_name ? ` · ${ward.ward_name}` : ''} — Hourly Supply ({date})
        </h3>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-[#94A3B8] mt-1">
          <strong>{dayTotals.supplyHours} hrs</strong> ·{' '}
          <strong>{dayTotals.totalKl.toFixed(1)} kL</strong> ·{' '}
          <strong>
            {dayTotals.totalLpcd !== null ? `${dayTotals.totalLpcd.toFixed(1)} L/day per person` : '—'}
          </strong>{' '}
          · Reservoir {ward?.tank_id ?? rows[0]?.tank_id}
        </p>
      </CardHeader>

      <CardContent className="p-4 sm:p-5 grid grid-cols-1 xl:grid-cols-[1.15fr_1fr] gap-5 items-start">
        <div className="h-[280px] w-full rounded-lg border border-[#08A6C3]/15 dark:border-[#0096C7]/25 p-2 bg-slate-50/40 dark:bg-[#041324]/40">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={supplyHoursData}>
              <CartesianGrid strokeDasharray="3 3" opacity={0.22} />
              <XAxis dataKey="hourLabel" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 10 }} unit=" kL" />
              <Tooltip
                contentStyle={TOOLTIP_STYLE}
                formatter={(value: number) => [`${value.toFixed(2)} kL`, 'Est. Supplied']}
              />
              <Bar dataKey="estSuppliedKl" fill="#08B7C2" radius={[4, 4, 0, 0]} name="Est. Supplied (kL)" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="overflow-x-auto rounded-lg border border-[#08A6C3]/20 dark:border-[#0096C7]/30 max-h-[300px]">
          <Table>
            <TableHeader>
              <TableRow className="bg-[#08B7C2]/5 dark:bg-[#091729]/80">
                <TableHead className="text-xs font-semibold">Hour</TableHead>
                <TableHead className="text-xs text-right font-semibold">Supplied (kL)</TableHead>
                <TableHead className="text-xs text-right font-semibold">Litres / Person</TableHead>
                <TableHead className="text-xs font-semibold">Confidence</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {supplyHoursData.map((r) => (
                <TableRow key={r.ts}>
                  <TableCell className="text-xs font-mono font-bold">{r.hourLabel}</TableCell>
                  <TableCell className="text-xs text-right font-bold text-[#0E7390] dark:text-[#00D2FF] tabular-nums">
                    {r.estSuppliedKl.toFixed(1)} kL
                  </TableCell>
                  <TableCell className="text-xs text-right tabular-nums">
                    {r.estLpcdSlice !== null ? `${r.estLpcdSlice.toFixed(1)} L` : '—'}
                  </TableCell>
                  <TableCell className="text-xs">
                    <ConfidenceBadge confidence={r.confidence} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
};
