import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  BarChart3,
  Bot,
  Building2,
  CalendarRange,
  Compass,
  Droplets,
  ExternalLink,
  GitBranch,
  Info,
  Layers,
  LineChart,
  MapPin,
  ShieldCheck,
  TrendingUp,
  Waves,
} from 'lucide-react';
import PageHeader from '@/components/PageHeader';
import GlassIconDefs from '@/components/common/GlassIconDefs';
import {
  WG01_CARD_CLASS,
  WG01_FILTER_INPUT_CLASS,
  WG01_PANEL_CARD_CLASS,
  WG01_PANEL_HEADER_CLASS,
  WG01_PRIMARY_BTN_CLASS,
  WG01_SECTION_TITLE_CLASS,
  Wg01KpiCard,
} from '@/components/ProvenanceBadge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import { YEARLY_FORECASTING_URL } from '@/helper/base_url';

interface ForecastingModule {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  highlights: string[];
  icon: React.ElementType;
  toneClass: string;
}

const FORECASTING_MODULES: ForecastingModule[] = [
  {
    id: 'forecasting',
    title: 'Yearly Demand Forecasts',
    subtitle: 'Multi-Year Ward Projections',
    description:
      'Projects annual municipal water and utility demand across all 64 wards using 2017–2025 civic and population trends.',
    highlights: ['2026+ Outlook', 'Growth Trends', 'Ward-Level View'],
    icon: LineChart,
    toneClass:
      'bg-sky-50 dark:bg-sky-500/20 dark:border dark:border-sky-400/40 text-sky-600 dark:text-sky-400 shadow-[0_0_8px_rgba(0,144,255,0.2)]',
  },
  {
    id: 'pipeline-forecast',
    title: 'Pipeline Capacity Forecasts',
    subtitle: 'Network Load & Headroom',
    description:
      'Evaluates distribution pipeline utilization, household connection growth, and storage adequacy against future urban expansion.',
    highlights: ['Network Load', 'Deficit Horizon', 'Expansion Planning'],
    icon: GitBranch,
    toneClass:
      'bg-teal-50 dark:bg-teal-500/20 dark:border dark:border-teal-400/40 text-teal-600 dark:text-teal-400 shadow-[0_0_8px_rgba(0,208,156,0.2)]',
  },
  {
    id: 'scenarios',
    title: 'Policy & Planning Scenarios',
    subtitle: 'What-If Growth & Conservation',
    description:
      'Test policy options including population growth shifts, water loss reduction, and conservation programs across MTMC zones.',
    highlights: ['Impact Modeling', 'Policy Levers', 'Risk Assessment'],
    icon: Activity,
    toneClass:
      'bg-emerald-50 dark:bg-emerald-500/20 dark:border dark:border-emerald-400/40 text-emerald-600 dark:text-emerald-400 shadow-[0_0_8px_rgba(0,229,163,0.2)]',
  },
  {
    id: 'utility-balance',
    title: 'Utility Balance & Ward Directory',
    subtitle: '64 MTMC Wards · 135 LPCD Norm',
    description:
      'Compare ward-by-ward water supply against civic service benchmarks across both Mangalagiri and Tadepalli.',
    highlights: ['64-Ward Directory', 'Service Benchmarks', 'Supply vs. Demand'],
    icon: Building2,
    toneClass:
      'bg-sky-50 dark:bg-sky-500/20 dark:border dark:border-sky-400/40 text-sky-600 dark:text-sky-400 shadow-[0_0_8px_rgba(0,144,255,0.2)]',
  },
  {
    id: 'urban-growth',
    title: 'Urban Growth & Flood Resilience',
    subtitle: 'Expansion Mapping · Stormwater Risk',
    description:
      'Tracks urban expansion alongside drainage capacity to highlight flood-prone zones and support resilient planning.',
    highlights: ['Growth Mapping', 'Flood Risk Index', 'Drainage Readiness'],
    icon: Waves,
    toneClass:
      'bg-amber-50 dark:bg-amber-500/20 dark:border dark:border-amber-400/40 text-amber-600 dark:text-amber-400 shadow-[0_0_8px_rgba(245,158,11,0.2)]',
  },
  {
    id: 'infrastructure-gaps',
    title: 'Infrastructure Gaps & Assistant',
    subtitle: 'Priority Queue · Executive Briefs',
    description:
      'Ranks ward-level supply, sewerage, and drainage shortfalls by urgency alongside downloadable briefs and guided Q&A.',
    highlights: ['Priority Queue', 'Guided Q&A', 'Executive Reports'],
    icon: Layers,
    toneClass:
      'bg-rose-50 dark:bg-rose-500/20 dark:border dark:border-rose-400/40 text-rose-600 dark:text-rose-400 shadow-[0_0_8px_rgba(244,63,94,0.2)]',
  },
];

const INTEGRATION_PILLARS = [
  {
    icon: ShieldCheck,
    title: 'Unified Portal Experience',
    detail: 'Navigate straight from the Smart City platform into the MTMC forecasting workspace with a single click.',
  },
  {
    icon: MapPin,
    title: 'Complete 64-Ward Visibility',
    detail: 'Pairs daily municipal operations with long-term ward capacity and service benchmark tracking.',
  },
  {
    icon: BarChart3,
    title: 'Executive Planning Insights',
    detail: 'Supports annual budget allocation, network expansion scheduling, and policy impact evaluation.',
  },
];

const YearlyForecasting: React.FC = () => {
  const navigate = useNavigate();

  const openMtmcDashboard = (tab = 'dashboard') => {
    navigate(`/yearly-forecasting/dashboard?tab=${encodeURIComponent(tab)}`);
  };

  return (
    <div className="space-y-6 animate-fade-in pb-8">
      <GlassIconDefs />
      <TooltipProvider>
        {/* Top Page Header + Primary Action Bar */}
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
          <PageHeader
            title="Yearly Forecasting"
            titleClassName="text-[#0E7390] dark:text-[#38bdf8] font-extrabold tracking-[-0.02em]"
            subtitle={
              <span className="inline-flex items-center gap-1.5 flex-wrap">
                <span>
                  Long-Term Civic Utility Forecasting, Scenario Planning &amp;{' '}
                  <span className="font-semibold text-foreground">64-Ward Municipal Decision Support</span>
                </span>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Info className="h-3.5 w-3.5 text-[#08B7C2] cursor-help inline" />
                  </TooltipTrigger>
                  <TooltipContent className="max-w-xs text-xs">
                    Open the MTMC Yearly Forecasting dashboard directly from this overview.
                  </TooltipContent>
                </Tooltip>
              </span>
            }
          />

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Button
              size="sm"
              variant="outline"
              className={`h-8 sm:h-9 text-xs gap-1.5 ${WG01_FILTER_INPUT_CLASS}`}
              onClick={() => window.open(YEARLY_FORECASTING_URL, '_blank', 'noopener,noreferrer')}
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span>Open New Tab</span>
            </Button>
            <Button
              size="sm"
              className={`h-8 sm:h-9 text-xs gap-1.5 px-4 ${WG01_PRIMARY_BTN_CLASS}`}
              onClick={() => openMtmcDashboard('dashboard')}
            >
              <span>Open MTMC Project Dashboard</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>

        {/* Top Row: 4 Smart City KPI Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
          <Wg01KpiCard
            icon={<MapPin />}
            accent="teal"
            label="Jurisdiction Coverage"
            value="64 Wards"
            rows={[
              { label: 'Mangalagiri', value: '32 Wards', dot: 'blue' },
              { label: 'Tadepalli', value: '32 Wards', dot: 'green' },
            ]}
            subValue="All MTMC municipal wards"
          />

          <Wg01KpiCard
            icon={<CalendarRange />}
            accent="sky"
            label="Planning Horizon"
            value="2017–2026+"
            rows={[
              { label: 'Historical Baseline', value: '2017–2025', dot: 'blue' },
              { label: 'Service Target', value: '135 LPCD', dot: 'green' },
            ]}
            subValue="Annual demand & census trends"
          />

          <Wg01KpiCard
            icon={<LineChart />}
            accent="emerald"
            label="Forecasting Scope"
            value="Multi-Year"
            rows={[
              { label: 'Demand Outlook', value: '2026+', dot: 'green' },
              { label: 'Pipeline Load', value: 'Ward-Wise', dot: 'blue' },
            ]}
            subValue="Annual capacity projections"
          />

          <Wg01KpiCard
            icon={<Compass />}
            accent="amber"
            label="Decision Support"
            value="Full Suite"
            rows={[
              { label: 'Scenario Testing', value: 'What-If Policy', dot: 'amber' },
              { label: 'Access Mode', value: 'Direct Launch', dot: 'green' },
            ]}
            subValue="Budget & infrastructure planning"
          />
        </div>

        {/* Overview Briefing Panel */}
        <div className={WG01_PANEL_CARD_CLASS}>
          <div className={WG01_PANEL_HEADER_CLASS}>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2 pl-3.5 mb-1">
                  <Badge className="bg-[#08B7C2]/15 text-[#0E7390] dark:bg-[#00D2FF]/15 dark:text-[#00D2FF] border border-[#08B7C2]/30 hover:bg-[#08B7C2]/20 text-[10px] font-bold uppercase tracking-wider">
                    MTMC Yearly Forecasting
                  </Badge>
                  <Badge
                    variant="outline"
                    className="border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-[#00F5A0] text-[10px] font-bold uppercase tracking-wider"
                  >
                    Direct Dashboard Access
                  </Badge>
                </div>
                <h2 className={WG01_SECTION_TITLE_CLASS}>
                  City-Wide Utility Planning &amp; Decision Support
                </h2>
                <p className="text-xs text-slate-500 dark:text-[#94A3B8] pl-3.5 mt-1 max-w-3xl leading-relaxed">
                  Connects daily Smart City monitoring with multi-year urban utility planning for
                  Mangalagiri–Tadepalli Municipal Corporation. Review projected water demand, distribution
                  pipeline headroom, supply balance, flood resilience, and priority service gaps — opened
                  directly inside the MTMC project dashboard.
                </p>
              </div>

              <div className="flex flex-wrap sm:flex-col gap-2 shrink-0 pl-3.5 sm:pl-0">
                <Button
                  size="sm"
                  className={`h-9 text-xs gap-2 px-4 ${WG01_PRIMARY_BTN_CLASS}`}
                  onClick={() => openMtmcDashboard('dashboard')}
                >
                  <TrendingUp className="h-3.5 w-3.5" />
                  <span>Enter MTMC Dashboard</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className={`h-8 text-xs gap-1.5 ${WG01_FILTER_INPUT_CLASS}`}
                  onClick={() => openMtmcDashboard('forecasting')}
                >
                  <LineChart className="h-3.5 w-3.5 text-[#08B7C2]" />
                  <span>Jump to Demand Forecasts</span>
                </Button>
              </div>
            </div>
          </div>

          <div className="p-4 sm:p-5 grid grid-cols-1 md:grid-cols-3 gap-4">
            {INTEGRATION_PILLARS.map((pillar) => {
              const Icon = pillar.icon;
              return (
                <div
                  key={pillar.title}
                  className="flex items-start gap-3 rounded-lg border border-slate-100 dark:border-[#0096C7]/20 bg-slate-50/70 dark:bg-[#071F3B]/50 p-3.5"
                >
                  <div className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 bg-[#08B7C2]/15 text-[#0E7390] dark:bg-[#00D2FF]/15 dark:text-[#00D2FF]">
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-xs font-bold text-[#0F172A] dark:text-white">{pillar.title}</h3>
                    <p className="text-xs text-slate-600 dark:text-[#8EA3BE] mt-0.5 leading-relaxed">
                      {pillar.detail}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Integrated Modules Section */}
        <div className={WG01_PANEL_CARD_CLASS}>
          <div className={WG01_PANEL_HEADER_CLASS}>
            <h2 className={WG01_SECTION_TITLE_CLASS}>Forecasting &amp; Planning Modules</h2>
            <p className="text-xs text-slate-500 dark:text-[#94A3B8] pl-3.5 mt-0.5">
              Select any area below to open that view directly inside the MTMC project dashboard.
            </p>
          </div>

          <div className="p-4 sm:p-5 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {FORECASTING_MODULES.map((mod) => {
              const Icon = mod.icon;
              return (
                <button
                  key={mod.id}
                  type="button"
                  onClick={() => openMtmcDashboard(mod.id)}
                  className={cn(
                    WG01_CARD_CLASS,
                    'p-4 text-left flex flex-col justify-between group cursor-pointer hover:border-[#08B7C2]/45 hover:border-t-[#0BB8A1] hover:shadow-[0_8px_22px_-2px_rgba(8,183,194,0.18)] dark:hover:border-[#00D2FF]/80 dark:hover:shadow-[0_0_22px_rgba(0,210,255,0.28)]'
                  )}
                >
                  <div>
                    <div className="flex items-start justify-between gap-3 mb-3">
                      <div className={cn('w-9 h-9 rounded-full flex items-center justify-center shrink-0', mod.toneClass)}>
                        <Icon className="h-4 w-4" />
                      </div>
                      <ArrowRight className="h-4 w-4 text-slate-400 group-hover:text-[#08B7C2] group-hover:translate-x-0.5 transition-all shrink-0 mt-1" />
                    </div>

                    <h3 className="text-sm font-bold text-[#0E7390] dark:text-white tracking-tight">
                      {mod.title}
                    </h3>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#08B7C2] dark:text-[#38bdf8] mt-0.5">
                      {mod.subtitle}
                    </p>
                    <p className="text-xs text-slate-600 dark:text-[#8EA3BE] leading-relaxed mt-2">
                      {mod.description}
                    </p>
                  </div>

                  <div className="pt-3 mt-4 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex flex-wrap gap-1.5">
                      {mod.highlights.map((tag) => (
                        <span
                          key={tag}
                          className="inline-flex items-center rounded-md bg-slate-100 dark:bg-[#092442] px-2 py-0.5 text-[10px] font-semibold text-slate-700 dark:text-slate-300"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Quick Navigation Strip */}
        <div className={cn(WG01_CARD_CLASS, 'p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4')}>
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full flex items-center justify-center shrink-0 bg-emerald-50 dark:bg-emerald-500/20 dark:border dark:border-emerald-400/40 text-emerald-600 dark:text-emerald-400">
              <Bot className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#0F172A] dark:text-white">
                Quick Access to MTMC Forecasting Views
              </h3>
              <p className="text-xs text-slate-500 dark:text-[#8EA3BE]">
                Jump directly to Civic Alerts, the 64-Ward Directory, or the complete MTMC Command Center.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Button
              size="sm"
              variant="outline"
              className={`h-8 text-xs gap-1.5 ${WG01_FILTER_INPUT_CLASS}`}
              onClick={() => openMtmcDashboard('alerts')}
            >
              <AlertTriangle className="h-3.5 w-3.5 text-amber-500" />
              <span>Civic Alerts</span>
            </Button>
            <Button
              size="sm"
              variant="outline"
              className={`h-8 text-xs gap-1.5 ${WG01_FILTER_INPUT_CLASS}`}
              onClick={() => openMtmcDashboard('ward-intel')}
            >
              <Droplets className="h-3.5 w-3.5 text-[#08B7C2]" />
              <span>64-Ward Directory</span>
            </Button>
            <Button
              size="sm"
              className={`h-8 text-xs gap-1.5 ${WG01_PRIMARY_BTN_CLASS}`}
              onClick={() => openMtmcDashboard('dashboard')}
            >
              <span>Launch MTMC Dashboard</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      </TooltipProvider>
    </div>
  );
};

export default YearlyForecasting;
