import {
  ArrowRight,
  Building2,
  Calendar,
  CloudRain,
  Database,
  Droplets,
  ExternalLink,
  Grid3X3,
  Lightbulb,
  Lock,
  MapPin,
  ShieldCheck,
  TrendingUp,
  Wrench,
} from "lucide-react";

const SMART_UTILITY_URL = "https://smart-utility-demand-frontend.vercel.app";

const YearlyForecasting = () => {
  const kpiCards = [
    {
      icon: Building2,
      value: "64",
      label: "Municipal Wards",
      iconBg: "bg-teal-50 dark:bg-teal-500/15",
      iconColor: "text-[#007080] dark:text-[#00A0C0]",
    },
    {
      icon: Database,
      value: "2017 – 2025",
      label: "Historical Data",
      iconBg: "bg-sky-50 dark:bg-sky-500/15",
      iconColor: "text-[#00A0C0]",
    },
    {
      icon: TrendingUp,
      value: "2026+",
      label: "Forecast Horizon",
      iconBg: "bg-emerald-50 dark:bg-emerald-500/15",
      iconColor: "text-emerald-600 dark:text-emerald-400",
    },
    {
      icon: Droplets,
      value: "135 LPCD",
      label: "Service Benchmark",
      iconBg: "bg-cyan-50 dark:bg-cyan-500/15",
      iconColor: "text-cyan-600 dark:text-cyan-400",
    },
  ];

  const intelligenceModules = [
    {
      title: "Water Demand Forecasting",
      subtitle: "Predict & plan demand",
      icon: Droplets,
      iconBg: "bg-sky-50 dark:bg-sky-500/15",
      iconColor: "text-[#00A0C0]",
    },
    {
      title: "Pipeline Capacity Intelligence",
      subtitle: "Optimize network",
      icon: Wrench,
      iconBg: "bg-cyan-50 dark:bg-cyan-500/15",
      iconColor: "text-[#007080] dark:text-cyan-400",
    },
    {
      title: "Sewerage Management",
      subtitle: "Monitor & manage",
      icon: Grid3X3,
      iconBg: "bg-teal-50 dark:bg-teal-500/15",
      iconColor: "text-teal-600 dark:text-teal-400",
    },
    {
      title: "Drainage Intelligence",
      subtitle: "Prevent flood risks",
      icon: CloudRain,
      iconBg: "bg-blue-50 dark:bg-blue-500/15",
      iconColor: "text-blue-600 dark:text-blue-400",
    },
    {
      title: "Policy & Scenario Planning",
      subtitle: "Plan for a resilient city",
      icon: ShieldCheck,
      iconBg: "bg-emerald-50 dark:bg-emerald-500/15",
      iconColor: "text-emerald-600 dark:text-emerald-400",
    },
    {
      title: "Ward-Level Intelligence",
      subtitle: "Get granular insights",
      icon: MapPin,
      iconBg: "bg-teal-50 dark:bg-teal-500/15",
      iconColor: "text-[#00A0C0]",
    },
  ];

  return (
    <div className="space-y-6 pb-8">
      {/* Top Header + Municipality Metadata Strip */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center rounded-full bg-teal-50 dark:bg-[#00A0C0]/15 border border-[#00A0C0]/25 px-3 py-1 text-xs font-bold text-[#007080] dark:text-[#00A0C0] mb-2.5">
            Smart Utility Intelligence
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#003060] dark:text-white tracking-tight leading-tight">
            Integrated Urban Utility Management &amp; Decision Support
          </h1>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300">
            Smarter planning. Efficient resource management. A sustainable Mangalagiri.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#071F3B]/80 px-4 py-3 shadow-xs shrink-0">
          <div className="flex items-center gap-2.5">
            <MapPin className="w-4 h-4 text-[#00A0C0] shrink-0" />
            <div>
              <div className="text-xs font-bold text-[#003060] dark:text-white">Mangalagiri</div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">Municipality</div>
            </div>
          </div>
          <div className="flex items-center gap-2.5 sm:border-l sm:border-slate-200 dark:sm:border-slate-800 sm:pl-3">
            <Building2 className="w-4 h-4 text-[#00A0C0] shrink-0" />
            <div>
              <div className="text-xs font-bold text-[#003060] dark:text-white">64</div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">Wards</div>
            </div>
          </div>
          <div className="flex items-center gap-2.5 sm:border-l sm:border-slate-200 dark:sm:border-slate-800 sm:pl-3">
            <Calendar className="w-4 h-4 text-[#00A0C0] shrink-0" />
            <div>
              <div className="text-xs font-bold text-[#003060] dark:text-white">2017 – 2025</div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">Data Range</div>
            </div>
          </div>
          <div className="flex items-center gap-2.5 sm:border-l sm:border-slate-200 dark:sm:border-slate-800 sm:pl-3">
            <TrendingUp className="w-4 h-4 text-[#00A0C0] shrink-0" />
            <div>
              <div className="text-xs font-bold text-[#003060] dark:text-white">2026+</div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">Forecast</div>
            </div>
          </div>
        </div>
      </div>

      {/* Hero Launch Banner */}
      <div className="rounded-2xl bg-gradient-to-r from-[#005060] via-[#007080] to-[#00A0C0] p-6 sm:p-7 shadow-md flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="flex items-start sm:items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center shrink-0">
            <Droplets className="w-7 h-7 text-white" />
          </div>
          <div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight">
              Smart Utility Platform
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-white/90 max-w-xl leading-relaxed">
              Access integrated forecasting, water management, infrastructure monitoring and planning capabilities.
            </p>
          </div>
        </div>

        <div className="flex flex-col items-start lg:items-center shrink-0">
          <a
            href={SMART_UTILITY_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/40 text-white font-bold text-sm px-6 py-3 shadow-sm transition-all group"
          >
            <ExternalLink className="w-4 h-4" />
            <span>Launch Smart Utility Platform</span>
            <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
          </a>
          <span className="mt-2 inline-flex items-center gap-1.5 text-[11px] text-white/85">
            <Lock className="w-3 h-3" />
            <span>Secure access · Opens in a new tab</span>
          </span>
        </div>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpiCards.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div
              key={kpi.label}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#071F3B]/80 p-4 sm:p-5 shadow-xs flex items-center gap-4"
            >
              <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${kpi.iconBg}`}>
                <Icon className={`w-5 h-5 ${kpi.iconColor}`} />
              </div>
              <div className="min-w-0">
                <div className="text-lg sm:text-xl font-extrabold text-[#003060] dark:text-white leading-none">
                  {kpi.value}
                </div>
                <div className="mt-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                  {kpi.label}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Utility Intelligence Modules */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5">
            <span className="h-5 w-1 rounded-full bg-[#00A0C0]" />
            <h2 className="text-base sm:text-lg font-extrabold text-[#003060] dark:text-white">
              Utility Intelligence Modules
            </h2>
          </div>
          <a
            href={SMART_UTILITY_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-xs font-bold text-[#007080] dark:text-[#00A0C0] hover:underline"
          >
            <span>Explore All Modules</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </a>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {intelligenceModules.map((mod) => {
            const Icon = mod.icon;
            return (
              <a
                key={mod.title}
                href={SMART_UTILITY_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="group rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#071F3B]/80 p-4 sm:p-5 shadow-xs hover:border-[#00A0C0]/60 hover:shadow-md transition-all flex items-center justify-between gap-4"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${mod.iconBg}`}>
                    <Icon className={`w-5 h-5 ${mod.iconColor}`} />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-[#003060] dark:text-white truncate">
                      {mod.title}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                      {mod.subtitle}
                    </p>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-[#00A0C0] group-hover:translate-x-0.5 transition-all shrink-0" />
              </a>
            );
          })}
        </div>
      </div>

      {/* Bottom About Banner */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#071F3B]/80 p-4 sm:p-5 shadow-xs flex items-center gap-3.5">
        <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-500/15 flex items-center justify-center shrink-0">
          <Lightbulb className="w-5 h-5 text-amber-500" />
        </div>
        <div>
          <h3 className="text-sm font-bold text-[#003060] dark:text-white">
            About Smart Utility Intelligence
          </h3>
          <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
            A comprehensive platform for smart water management, infrastructure planning and sustainable city development.
          </p>
        </div>
      </div>
    </div>
  );
};

export default YearlyForecasting;
