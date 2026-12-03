import React, { useMemo, useState } from 'react';
import { Building2, Clock, Droplets, Gauge, Info, Radio, RefreshCw } from 'lucide-react';
import PageHeader from '@/components/PageHeader';
import GlassIconDefs from '@/components/common/GlassIconDefs';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { ErrorState } from '@/components/ui/ErrorState';
import { SkeletonLoader } from '@/components/ui/SkeletonLoader';
import { EmptyState } from '@/components/ui/EmptyState';
import { formatLitresCompact } from '@/utils/wg01Calculations';
import {
  useWg01Kpis,
  useWg01Tanks,
  useWg01WardHourly,
  useWg01Wards,
} from '@/hooks/useWg01Data';
import {
  WG01_FILTER_INPUT_CLASS,
  WG01_PANEL_CARD_CLASS,
  WG01_PANEL_HEADER_CLASS,
  WG01_SECTION_TITLE_CLASS,
  Wg01KpiCard,
} from '@/components/ProvenanceBadge';
import { TankMonitoringGrid } from '@/components/TankMonitoringGrid';
import { WardAvailabilityTable } from '@/components/WardAvailabilityTable';
import { WardHourlyPanel } from '@/components/WardHourlyPanel';

const Wg01DashboardPage: React.FC = () => {
  const [selectedWardNo, setSelectedWardNo] = useState<number>(1);
  const [selectedDate, setSelectedDate] = useState<string>('');

  const kpisQuery = useWg01Kpis();
  const tanksQuery = useWg01Tanks();
  const wardsQuery = useWg01Wards();

  const activeDate = selectedDate || kpisQuery.data?.date || '2026-11-30';

  const selectedWard = useMemo(
    () =>
      wardsQuery.wardAvailability.find((w) => w.ward_no === selectedWardNo) ??
      wardsQuery.wardAvailability[0],
    [wardsQuery.wardAvailability, selectedWardNo]
  );

  const effectiveWardNo = selectedWard?.ward_no ?? selectedWardNo;
  const effectiveTankId = selectedWard?.tank_id ?? tanksQuery.calculatedTanks[0]?.tank_id ?? 'WG-T01';
  const wardHourlyQuery = useWg01WardHourly(effectiveWardNo, activeDate);

  const wardStats = useMemo(() => {
    const rows = wardHourlyQuery.data ?? [];
    const supplyHours = rows.filter((r) => r.is_supplying).length;
    const suppliedKl = rows.reduce((acc, r) => acc + (r.supplied_kl ?? 0), 0);
    const pop = selectedWard?.population ?? rows[0]?.population_served ?? 0;
    const lpcd = pop > 0 ? (suppliedKl * 1000) / pop : null;
    return { supplyHours, suppliedKl, pop, lpcd };
  }, [wardHourlyQuery.data, selectedWard]);

  const handleSelectWard = (wardNo: number) => {
    setSelectedWardNo(wardNo);
  };

  const refreshAll = () => {
    void kpisQuery.refetch();
    void tanksQuery.refetch();
    void wardsQuery.refetch();
    void wardHourlyQuery.refetch();
  };

  const kpiData = kpisQuery.data;

  return (
    <div className="space-y-6 animate-fade-in pb-8">
      <GlassIconDefs />
      <TooltipProvider>
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
          <PageHeader
            title="Water Supply Monitoring"
            titleClassName="text-[#0E7390] dark:text-[#38bdf8] font-extrabold tracking-[-0.02em]"
            subtitle={
              <span className="inline-flex items-center gap-1.5 flex-wrap">
                <span>
                  Measured supply duration and per-capita delivery for{' '}
                  <span className="font-semibold text-foreground">
                    Ward {effectiveWardNo}
                    {selectedWard?.ward_name ? ` · ${selectedWard.ward_name}` : ''}
                  </span>{' '}
                  on {activeDate}
                </span>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Info className="h-3.5 w-3.5 text-[#08B7C2] cursor-help inline" />
                  </TooltipTrigger>
                  <TooltipContent className="max-w-xs text-xs">
                    Tank level readings measure live reservoir storage and calculate daily ward supply hours and per-capita delivery.
                  </TooltipContent>
                </Tooltip>
              </span>
            }
          />

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Select
              value={wardsQuery.wardAvailability.length > 0 ? String(effectiveWardNo) : ''}
              onValueChange={(val) => handleSelectWard(Number(val))}
              disabled={wardsQuery.wardAvailability.length === 0}
            >
              <SelectTrigger className={`w-[220px] h-8 sm:h-9 text-xs ${WG01_FILTER_INPUT_CLASS}`}>
                <SelectValue placeholder={wardsQuery.isLoading ? 'Loading wards...' : 'Select Ward'} />
              </SelectTrigger>
              <SelectContent>
                {wardsQuery.wardAvailability.map((w) => (
                  <SelectItem key={w.ward_no} value={String(w.ward_no)}>
                    Ward {w.ward_no} · {w.ward_name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Input
              type="date"
              value={activeDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className={`w-[148px] h-8 sm:h-9 text-xs ${WG01_FILTER_INPUT_CLASS}`}
              aria-label="Select monitoring date"
            />

            <Button
              size="sm"
              variant="outline"
              className={`h-8 sm:h-9 text-xs gap-1.5 ${WG01_FILTER_INPUT_CLASS}`}
              onClick={refreshAll}
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Refresh</span>
            </Button>
          </div>
        </div>

        {wardsQuery.isLoading && !kpiData ? (
          <SkeletonLoader variant="kpi" count={4} />
        ) : wardsQuery.isError && kpisQuery.isError ? (
          <ErrorState
            title="Water Supply Data Unavailable"
            message={
              wardsQuery.error instanceof Error
                ? wardsQuery.error.message
                : 'Unable to load water supply metrics. Please try again.'
            }
            onRetry={refreshAll}
          />
        ) : wardsQuery.wardAvailability.length === 0 && !wardsQuery.isLoading ? (
          <EmptyState
            title="No Ward Data Available"
            description="No ward water supply records found for the selected date."
          />
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
              <Wg01KpiCard
                icon={<Clock />}
                accent="teal"
                label="Daily Supply Hours"
                value={wardHourlyQuery.isLoading ? '—' : `${wardStats.supplyHours} hrs`}
                rows={[
                  {
                    label: 'Population',
                    value: wardStats.pop.toLocaleString(),
                    dot: 'blue',
                  },
                  {
                    label: 'Confidence',
                    value: selectedWard?.confidence ?? 'HIGH',
                    dot: selectedWard?.confidence === 'HIGH' ? 'green' : 'amber',
                  },
                ]}
                subValue={`Supply log · ${activeDate}`}
              />

              <Wg01KpiCard
                icon={<Gauge />}
                accent="amber"
                label="Per Capita Supply"
                value={
                  wardHourlyQuery.isLoading
                    ? '—'
                    : wardStats.lpcd !== null
                      ? `${wardStats.lpcd.toFixed(1)} L/day`
                      : '—'
                }
                rows={[
                  {
                    label: 'Target Norm',
                    value: '135 L/day',
                    dot: 'blue',
                  },
                  {
                    label: 'Service Status',
                    value:
                      wardStats.lpcd === null
                        ? '—'
                        : wardStats.lpcd >= 135
                          ? 'Meets Norm'
                          : 'Below Norm',
                    dot: wardStats.lpcd !== null && wardStats.lpcd >= 135 ? 'green' : 'amber',
                  },
                ]}
                subValue="Litres per person/day"
              />

              <Wg01KpiCard
                icon={<Droplets />}
                accent="sky"
                label="Volume Supplied"
                value={
                  wardHourlyQuery.isLoading
                    ? '—'
                    : formatLitresCompact(wardStats.suppliedKl * 1000)
                }
                rows={[
                  {
                    label: 'Reservoir',
                    value: `${effectiveTankId} (${selectedWard?.feedingTankStatus ?? 'ONLINE'})`,
                    dot: selectedWard?.feedingTankStatus === 'ONLINE' ? 'green' : 'red',
                  },
                  {
                    label: 'Ward Share',
                    value:
                      selectedWard?.share_pct !== null && selectedWard?.share_pct !== undefined
                        ? `${selectedWard.share_pct.toFixed(0)}%`
                        : '—',
                    dot: 'blue',
                  },
                ]}
                subValue="Calculated from tank outflow"
              />

              <Wg01KpiCard
                icon={<Radio />}
                accent="emerald"
                label="Active Tank Sensors"
                value={
                  kpiData
                    ? `${kpiData.sensors_online.online} / ${kpiData.sensors_online.total}`
                    : `${tanksQuery.calculatedTanks.length}`
                }
                rows={[
                  {
                    label: 'Online',
                    value: kpiData ? kpiData.sensors_online.online : tanksQuery.calculatedTanks.length,
                    dot: 'green',
                  },
                  {
                    label: 'Valid Data',
                    value: kpiData ? `${kpiData.data_completeness_pct.toFixed(1)}%` : '—',
                    dot: 'blue',
                  },
                ]}
                subValue="Live tank telemetry"
              />
            </div>

            <div className={WG01_PANEL_CARD_CLASS}>
              <div className={WG01_PANEL_HEADER_CLASS}>
                <h2 className={WG01_SECTION_TITLE_CLASS}>Ward &amp; Reservoir Service Levels</h2>
                <p className="text-xs text-slate-500 dark:text-[#94A3B8] pl-3.5 mt-0.5">
                  Explore hourly ward delivery, compare all 64 MTMC wards, or inspect live reservoir sensors.
                </p>
              </div>

              <div className="p-4 sm:p-5">
                <Tabs defaultValue="hourly" className="w-full">
                  <TabsList className="grid w-full sm:w-auto sm:inline-grid grid-cols-3 bg-slate-100 dark:bg-[#071F3B] mb-4">
                    <TabsTrigger value="hourly" className="gap-1.5 text-xs sm:text-sm cursor-pointer">
                      <Clock className="h-3.5 w-3.5" />
                      Hourly Supply
                    </TabsTrigger>
                    <TabsTrigger value="wards" className="gap-1.5 text-xs sm:text-sm cursor-pointer">
                      <Building2 className="h-3.5 w-3.5" />
                      All Wards ({wardsQuery.wardAvailability.length})
                    </TabsTrigger>
                    <TabsTrigger value="reservoirs" className="gap-1.5 text-xs sm:text-sm cursor-pointer">
                      <Droplets className="h-3.5 w-3.5" />
                      Reservoirs ({tanksQuery.calculatedTanks.length})
                    </TabsTrigger>
                  </TabsList>

                  <TabsContent value="hourly" className="mt-0">
                    <WardHourlyPanel
                      ward={selectedWard}
                      date={activeDate}
                      rows={wardHourlyQuery.data ?? []}
                      isLoading={wardHourlyQuery.isLoading}
                      isError={wardHourlyQuery.isError}
                      onRetry={() => void wardHourlyQuery.refetch()}
                    />
                  </TabsContent>

                  <TabsContent value="wards" className="mt-0">
                    <WardAvailabilityTable
                      wards={wardsQuery.wardAvailability}
                      selectedWardNo={effectiveWardNo}
                      onSelectWard={(wardNo) => handleSelectWard(wardNo)}
                    />
                  </TabsContent>

                  <TabsContent value="reservoirs" className="mt-0">
                    <TankMonitoringGrid
                      tanks={tanksQuery.calculatedTanks}
                      selectedTankId={effectiveTankId}
                      onSelectTank={() => {}}
                    />
                  </TabsContent>
                </Tabs>
              </div>
            </div>
          </>
        )}
      </TooltipProvider>
    </div>
  );
};

export default Wg01DashboardPage;
