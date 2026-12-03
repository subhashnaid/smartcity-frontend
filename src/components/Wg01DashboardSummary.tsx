import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Clock, Droplets, Gauge, Radio } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ErrorState } from '@/components/ui/ErrorState';
import { SkeletonLoader } from '@/components/ui/SkeletonLoader';
import { EmptyState } from '@/components/ui/EmptyState';
import { useWg01Kpis, useWg01Tanks } from '@/hooks/useWg01Data';
import { formatLitresCompact } from '@/utils/wg01Calculations';
import { WG01_SECTION_TITLE_CLASS, Wg01KpiCard } from './ProvenanceBadge';

export const Wg01DashboardSummary: React.FC = () => {
  const kpisQuery = useWg01Kpis();
  const tanksQuery = useWg01Tanks();

  const metrics = useMemo(() => {
    const tanks = tanksQuery.calculatedTanks;
    const totalAvailableLitres = tanks.reduce((acc, t) => acc + (t.availableVolumeLitres ?? 0), 0);
    const totalCapacityLitres = tanks.reduce((acc, t) => acc + t.capacity_kl * 1000, 0);
    const validPct = tanks.filter((t) => t.waterLevelPct !== null);
    const avgFillPct =
      validPct.length > 0
        ? validPct.reduce((acc, t) => acc + (t.waterLevelPct ?? 0), 0) / validPct.length
        : null;
    return { totalAvailableLitres, totalCapacityLitres, avgFillPct };
  }, [tanksQuery.calculatedTanks]);

  const isLoading = kpisQuery.isLoading || tanksQuery.isLoading;
  const isError = kpisQuery.isError && tanksQuery.isError;
  const kpis = kpisQuery.data;
  const tanks = tanksQuery.calculatedTanks;

  return (
    <section className="space-y-4" aria-label="Water Supply Overview">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h2 className={WG01_SECTION_TITLE_CLASS}>Water Supply Overview</h2>
          <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
            {kpis ? `Latest Data: ${kpis.date}` : '64 Wards · 16 Reservoirs'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link to="/water-governance/wg03">
            <Button
              size="sm"
              variant="outline"
              className="h-8 sm:h-9 px-3 text-xs sm:text-sm font-semibold border-[#08A6C3]/30 dark:border-[#0096C7]/45 text-[#0E7390] dark:text-[#38bdf8] hover:bg-[#08B7C2]/10 gap-1.5 cursor-pointer"
            >
              <span>Water Grievances</span>
              <ArrowUpRight className="w-4 h-4" />
            </Button>
          </Link>
          <Link to="/water-governance/wg01">
            <Button
              size="sm"
              className="h-8 sm:h-9 px-3.5 text-xs sm:text-sm font-semibold bg-gradient-to-r from-[#10B981] to-[#08B7C2] hover:brightness-105 text-white shadow-[0_3px_12px_rgba(8,183,194,0.28)] gap-1.5 cursor-pointer"
            >
              <span>Open Water Supply</span>
              <ArrowUpRight className="w-4 h-4" />
            </Button>
          </Link>
        </div>
      </div>

      {isLoading ? (
        <SkeletonLoader variant="kpi" count={4} />
      ) : isError ? (
        <ErrorState
          title="Water Supply Data Unavailable"
          message={
            kpisQuery.error instanceof Error
              ? kpisQuery.error.message
              : 'Unable to load water supply metrics.'
          }
          onRetry={() => {
            void kpisQuery.refetch();
            void tanksQuery.refetch();
          }}
        />
      ) : !kpis && tanks.length === 0 ? (
        <EmptyState
          title="No Water Supply Data"
          description="No active reservoirs or supply records available."
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
          <Wg01KpiCard
            icon={<Droplets />}
            accent="sky"
            label="Water Storage"
            value={formatLitresCompact(metrics.totalAvailableLitres)}
            rows={[
              {
                label: 'Capacity',
                value: formatLitresCompact(metrics.totalCapacityLitres),
                dot: 'blue',
              },
              {
                label: 'Avg Level',
                value: metrics.avgFillPct !== null ? `${metrics.avgFillPct.toFixed(1)}%` : '—',
                dot: 'green',
              },
            ]}
            subValue={`${tanks.length} active reservoirs`}
          />

          <Wg01KpiCard
            icon={<Clock />}
            accent="teal"
            label="Daily Supply Hours"
            value={
              kpis?.pop_weighted_hours.value !== null && kpis?.pop_weighted_hours.value !== undefined
                ? `${kpis.pop_weighted_hours.value.toFixed(1)} hrs`
                : '—'
            }
            rows={[
              {
                label: 'Confidence',
                value: kpis?.pop_weighted_hours.confidence ?? 'HIGH',
                dot: 'green',
              },
              {
                label: 'Wards ≥ 24h',
                value: kpis
                  ? `${kpis.wards_meeting_hours.met} / ${kpis.wards_meeting_hours.total}`
                  : '—',
                dot: 'blue',
              },
            ]}
            subValue="From tank drawdown"
          />

          <Wg01KpiCard
            icon={<Gauge />}
            accent="amber"
            label="Per Capita Supply"
            value={
              kpis?.city_lpcd.value !== null && kpis?.city_lpcd.value !== undefined
                ? `${kpis.city_lpcd.value.toFixed(1)} L/day`
                : '—'
            }
            rows={[
              {
                label: 'Target Norm',
                value: `${kpis?.benchmarks.LPCD_MIN ?? 135} L/day`,
                dot: 'blue',
              },
              {
                label: 'Wards ≥ 135',
                value: kpis
                  ? `${kpis.wards_meeting_lpcd.met} / ${kpis.wards_meeting_lpcd.total}`
                  : '—',
                dot: 'green',
              },
            ]}
            subValue="Litres per person/day"
          />

          <Wg01KpiCard
            icon={<Radio />}
            accent="emerald"
            label="Active Tank Sensors"
            value={
              kpis
                ? `${kpis.sensors_online.online} / ${kpis.sensors_online.total}`
                : `${tanks.length}`
            }
            rows={[
              {
                label: 'Online',
                value: kpis ? kpis.sensors_online.online : tanks.length,
                dot: 'green',
              },
              {
                label: 'Valid Data',
                value: kpis ? `${kpis.data_completeness_pct.toFixed(1)}%` : '—',
                dot: 'blue',
              },
            ]}
            subValue="Live ultrasonic sensors"
          />
        </div>
      )}
    </section>
  );
};
