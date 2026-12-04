import React, { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ExternalLink, RefreshCw } from 'lucide-react';
import {
  WG01_FILTER_INPUT_CLASS,
  WG01_PANEL_CARD_CLASS,
  WG01_PRIMARY_BTN_CLASS,
} from '@/components/ProvenanceBadge';
import { Button } from '@/components/ui/button';
import { YEARLY_FORECASTING_URL } from '@/helper/base_url';

const ALLOWED_TABS = new Set([
  'dashboard',
  'ward-intel',
  'forecasting',
  'pipeline-forecast',
  'scenarios',
  'utility-balance',
  'urban-growth',
  'drainage',
  'infrastructure-gaps',
  'alerts',
  'data-manager',
  'model-intel',
  'settings',
]);

const QUICK_TABS = [
  { id: 'dashboard', label: 'Overview' },
  { id: 'forecasting', label: 'Demand Forecasts' },
  { id: 'pipeline-forecast', label: 'Pipeline Forecasts' },
  { id: 'scenarios', label: 'Scenarios' },
  { id: 'utility-balance', label: 'Utility Balance' },
  { id: 'ward-intel', label: 'Ward Directory' },
  { id: 'infrastructure-gaps', label: 'Infra Gaps' },
];

const YearlyForecastingDashboard: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [reloadNonce, setReloadNonce] = useState(0);

  const requestedTab = (searchParams.get('tab') || 'dashboard').trim().toLowerCase();
  const activeTab = ALLOWED_TABS.has(requestedTab) ? requestedTab : 'dashboard';

  const iframeSrc = useMemo(
    () => `${YEARLY_FORECASTING_URL}/#${activeTab}`,
    [activeTab]
  );

  return (
    <div className="flex flex-col gap-3 h-[calc(100dvh-5.25rem)] min-h-[620px] animate-fade-in">
      {/* Smart City Workspace Bar */}
      <div className={`${WG01_PANEL_CARD_CLASS} px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2.5`}>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            className="h-8 px-2.5 text-xs gap-1.5 text-[#0E7390] dark:text-[#38bdf8] hover:bg-[#08B7C2]/10"
            onClick={() => navigate('/yearly-forecasting')}
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Yearly Forecasting</span>
          </Button>

          <div className="h-4 w-px bg-slate-200 dark:bg-[#0096C7]/30 hidden sm:block" />

          <div className="flex flex-wrap items-center gap-1">
            {QUICK_TABS.map((tab) => {
              const isSelected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSearchParams({ tab: tab.id })}
                  className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-all cursor-pointer ${
                    isSelected
                      ? WG01_PRIMARY_BTN_CLASS
                      : 'text-slate-600 dark:text-slate-300 hover:text-[#0E7390] dark:hover:text-[#38bdf8] hover:bg-[#08B7C2]/10'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            className={`h-8 px-2.5 text-xs gap-1.5 ${WG01_FILTER_INPUT_CLASS}`}
            onClick={() => setReloadNonce((n) => n + 1)}
            title="Reload MTMC dashboard"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Reload</span>
          </Button>
          <Button
            variant="outline"
            size="sm"
            className={`h-8 px-2.5 text-xs gap-1.5 ${WG01_FILTER_INPUT_CLASS}`}
            onClick={() => window.open(iframeSrc, '_blank', 'noopener,noreferrer')}
          >
            <ExternalLink className="h-3.5 w-3.5" />
            <span>Open Fullscreen</span>
          </Button>
        </div>
      </div>

      {/* Embedded MTMC Project Dashboard */}
      <div className={`${WG01_PANEL_CARD_CLASS} flex-1 min-h-0`}>
        <iframe
          key={`${activeTab}-${reloadNonce}`}
          src={iframeSrc}
          title="MTMC Project Dashboard"
          className="w-full h-full border-0 bg-white dark:bg-[#05152A]"
          allow="geolocation"
        />
      </div>
    </div>
  );
};

export default YearlyForecastingDashboard;
