import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import Navigation from "@/components/LandingNav";
import Footer from "@/components/Footer";
import {
  // AlertTriangle,
  ArrowRight,
  BarChart3,
  Bell,
  Building2,
  ChevronLeft,
  ChevronRight,
  CloudUpload,
  Droplets,
  Gauge,
  Layers,
  LayoutGrid,
  LineChart,
  MapPin,
  ParkingSquare,
  Pause,
  Play,
  Radio,
  Settings,
  ShieldAlert,
  Trash2,
  // TrendingUp,
  Users,
  Waves,
} from "lucide-react";
import { DrainageIcon } from "@/components/icons/DrainageIcon";
import heroBg from "@/assets/home-daylight-bg.jpg";

const Home = () => {
  const heroStats = [
    {
      icon: MapPin,
      value: "64 Wards",
      label: "MTMC Coverage",
      iconClass: "text-[#0891b2]",
    },
    {
      icon: Droplets,
      value: "16 Reservoirs",
      label: "Tank Telemetry",
      iconClass: "text-[#0284c7]",
    },
    {
      icon: Gauge,
      value: "135 LPCD",
      label: "Service-Level Norm",
      iconClass: "text-[#059669]",
    },
    {
      icon: Bell,
      value: "24/7",
      label: "Automated Risk Alerts",
      iconClass: "text-[#e11d48]",
    },
  ];

  /*
  const focusAreas = [
    {
      tag: "Water Supply",
      title: "Measured Service-Level Data",
      description:
        "Automatic calculation of Hours of Supply and Per Capita Supply (LPCD) from low-cost ultrasonic tank sensors.",
      icon: Droplets,
      cardClass:
        "bg-sky-50/95 border-sky-200/90 dark:bg-sky-950/40 dark:border-sky-700/50",
      iconWrapClass:
        "bg-sky-100 text-sky-700 border-sky-200 dark:bg-sky-500/20 dark:text-sky-300 dark:border-sky-500/40",
      tagClass: "text-sky-700 dark:text-sky-300",
    },
    {
      tag: "Water Grievances",
      title: "Repeated Complaints as Warning Signs",
      description:
        "Clusters dirty-water & no-water grievances by locality—even after closure—to flag emerging health risks.",
      icon: AlertTriangle,
      cardClass:
        "bg-amber-50/95 border-amber-200/90 dark:bg-amber-950/40 dark:border-amber-700/50",
      iconWrapClass:
        "bg-amber-100 text-amber-700 border-amber-200 dark:bg-amber-500/20 dark:text-amber-300 dark:border-amber-500/40",
      tagClass: "text-amber-700 dark:text-amber-300",
    },
    {
      tag: "Drainage & Sewerage",
      title: "Drainage & Sewerage Resilience",
      description:
        "Real-time water-level, blockage, and overflow monitoring across drains and sewerage networks.",
      icon: Waves,
      cardClass:
        "bg-emerald-50/95 border-emerald-200/90 dark:bg-emerald-950/40 dark:border-emerald-700/50",
      iconWrapClass:
        "bg-emerald-100 text-emerald-700 border-emerald-200 dark:bg-emerald-500/20 dark:text-emerald-300 dark:border-emerald-500/40",
      tagClass: "text-emerald-700 dark:text-emerald-300",
    },
    {
      tag: "Utility Forecasting",
      title: "Smart Utility Demand Forecasting",
      description:
        "Multi-year ward-level demand, pipeline headroom, and municipal planning decision support.",
      icon: TrendingUp,
      cardClass:
        "bg-violet-50/95 border-violet-200/90 dark:bg-violet-950/40 dark:border-violet-700/50",
      iconWrapClass:
        "bg-violet-100 text-violet-700 border-violet-200 dark:bg-violet-500/20 dark:text-violet-300 dark:border-violet-500/40",
      tagClass: "text-violet-700 dark:text-violet-300",
    },
  ];
  */

  const unifiedSystems = [
    {
      title: "Water Tanks",
      href: "/water-tank",
      icon: Droplets,
      iconClass: "text-sky-600 dark:text-sky-400",
      bgClass: "bg-sky-50 dark:bg-sky-500/15",
      description:
        "Real-time ultrasonic level monitoring across overhead tanks and reservoirs with automated low-level and overflow alerts.",
      highlights: ["Live tank fill percentage", "24/7 threshold & overflow alerts"],
    },
    {
      title: "Water Supply",
      href: "/water-governance/wg01",
      icon: Gauge,
      iconClass: "text-cyan-600 dark:text-cyan-400",
      bgClass: "bg-cyan-50 dark:bg-cyan-500/15",
      description:
        "Measured service-level governance calculating hours of supply and per-capita water delivery (LPCD) against AMRUT 2.0 norms.",
      highlights: ["Automated LPCD & supply hours", "Ward-level distribution balance"],
    },
    {
      title: "Water Grievances",
      href: "/water-governance/wg03",
      icon: ShieldAlert,
      iconClass: "text-amber-600 dark:text-amber-400",
      bgClass: "bg-amber-50 dark:bg-amber-500/15",
      description:
        "Clusters dirty-water and no-water complaints by locality—even after ticket closure—to flag recurring network and health risks.",
      highlights: ["Locality complaint clustering", "Post-closure risk detection"],
    },
    {
      title: "Drainage & Condition",
      href: "/drainage",
      icon: DrainageIcon,
      iconClass: "text-teal-600 dark:text-teal-400",
      bgClass: "bg-teal-50 dark:bg-teal-500/15",
      description:
        "Continuous water-level, blockage, and overflow monitoring across storm-water drains to prevent urban flooding.",
      highlights: ["Blockage & siltation alerts", "Monsoon flood-risk readiness"],
    },
    {
      title: "Sewerage",
      href: "/sewerage",
      icon: Waves,
      iconClass: "text-blue-600 dark:text-blue-400",
      bgClass: "bg-blue-50 dark:bg-blue-500/15",
      description:
        "Real-time manhole and sewerage network telemetry tracking flow anomalies, surcharges, and maintenance needs.",
      highlights: ["Surcharge & overflow detection", "Preventive maintenance dispatch"],
    },
    {
      title: "Smart Bins",
      href: "/bin-system",
      icon: Trash2,
      iconClass: "text-emerald-600 dark:text-emerald-400",
      bgClass: "bg-emerald-50 dark:bg-emerald-500/15",
      description:
        "IoT fill-level sensing paired with optimized collection route mapping to cut fuel costs and keep wards clean.",
      highlights: ["Live bin fill-level telemetry", "Optimized collection route maps"],
    },
    {
      title: "Smart Parking",
      href: "/parking",
      icon: ParkingSquare,
      iconClass: "text-indigo-600 dark:text-indigo-400",
      bgClass: "bg-indigo-50 dark:bg-indigo-500/15",
      description:
        "Live bay occupancy tracking across municipal parking zones to reduce congestion and streamline urban mobility.",
      highlights: ["Real-time bay availability", "Zone-wise utilization analytics"],
    },
    {
      title: "Yearly Forecasting",
      href: "/yearly-forecasting",
      icon: LineChart,
      iconClass: "text-emerald-600 dark:text-emerald-400",
      bgClass: "bg-emerald-50 dark:bg-emerald-500/15",
      description:
        "Multi-year ward-level water demand, pipeline headroom, and capacity planning decision support for municipal leaders.",
      highlights: ["Multi-year demand projections", "Infrastructure headroom planning"],
    },
  ];

  const [activeModuleIndex, setActiveModuleIndex] = useState(0);
  const [activePipelineIndex, setActivePipelineIndex] = useState(0);
  const [isMarqueePaused, setIsMarqueePaused] = useState(false);

  const pipelineSteps = [
    { title: "Sense", subtitle: "Field Devices", icon: Radio },
    { title: "Collect", subtitle: "Secure & Scalable", icon: CloudUpload },
    { title: "Analyze", subtitle: "Real-time Insights", icon: BarChart3 },
    { title: "Manage", subtitle: "Operations & Alerts", icon: Settings },
    { title: "Serve", subtitle: "Citizens & Stakeholders", icon: Users },
  ];

  useEffect(() => {
    const pipelineTimer = setInterval(() => {
      setActivePipelineIndex((prev) => (prev + 1) % 5);
    }, 2200);
    return () => clearInterval(pipelineTimer);
  }, []);

  useEffect(() => {
    if (isMarqueePaused) return;
    const moduleTimer = setInterval(() => {
      setActiveModuleIndex((prev) => (prev + 1) % unifiedSystems.length);
    }, 4500);
    return () => clearInterval(moduleTimer);
  }, [isMarqueePaused, unifiedSystems.length]);

  const activePillarIndex = activePipelineIndex % 3;

  const activeModule = unifiedSystems[activeModuleIndex];
  const ActiveIcon = activeModule.icon;

  return (
    <div className="min-h-screen bg-background text-foreground relative overflow-hidden">
      <Navigation />

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-[#e6f4fe] pt-24 pb-10 md:pt-28 md:pb-12">
        {/* City Skyline Background + Light Daylight Contrast Overlay */}
        <div
          className="absolute inset-0 z-0 pointer-events-none opacity-85"
          style={{
            backgroundImage: `url(${heroBg})`,
            backgroundSize: "cover",
            backgroundPosition: "center bottom",
            backgroundRepeat: "no-repeat",
          }}
        />
        <div
          className="absolute inset-0 z-0 pointer-events-none"
          style={{
            background:
              "linear-gradient(105deg, rgba(240, 249, 255, 0.92) 0%, rgba(224, 242, 254, 0.78) 55%, rgba(224, 242, 254, 0.45) 100%)",
          }}
        />

        {/* Hero Content */}
        <div className="container mx-auto px-4 sm:px-6 relative z-10">
          <div className="max-w-2xl space-y-5">
            <h1 className="text-3xl sm:text-4xl lg:text-[3.1rem] font-extrabold tracking-tight text-[#003060] leading-[1.12]">
              Integrated{" "}
              <span className="text-[#00A0C0]">Smart City &amp; Smart Utility</span>{" "}
              Platform
            </h1>

            <p className="text-sm sm:text-base md:text-[17px] text-[#003060]/80 leading-relaxed max-w-xl font-medium">
              A unified, IoT-enabled platform for AMRUT 2.0 municipal governance, combining
              real-time infrastructure monitoring with utility analytics, grievance
              intelligence, and demand forecasting.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link to="/auth">
                <Button
                  size="lg"
                  className="rounded-lg bg-[#003060] hover:bg-[#004080] text-white font-bold px-6 py-2.5 text-sm sm:text-base shadow-md flex items-center gap-2 group"
                >
                  <span>Start Monitoring</span>
                  <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                </Button>
              </Link>
              <Link to="/features">
                <Button
                  size="lg"
                  variant="outline"
                  className="rounded-lg bg-white/95 hover:bg-white text-[#003060] hover:text-[#003060] border border-[#003060]/20 font-semibold px-6 py-2.5 text-sm sm:text-base flex items-center gap-2 shadow-xs"
                >
                  <LayoutGrid className="w-4 h-4 text-[#00A0C0]" />
                  <span>Explore Features</span>
                </Button>
              </Link>
            </div>
          </div>

          {/* 4 Hero Stat Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mt-8 md:mt-10 items-stretch">
            {heroStats.map((stat) => {
              const Icon = stat.icon;
              return (
                <div
                  key={stat.label}
                  className="flex items-center gap-3.5 rounded-xl border border-sky-200/90 bg-white/90 backdrop-blur-md px-4 py-3.5 shadow-[0_8px_24px_rgba(14,34,56,0.08)] h-full"
                >
                  <div className="w-10 h-10 rounded-lg bg-sky-50 border border-sky-200 flex items-center justify-center shrink-0">
                    <Icon className={`w-5 h-5 ${stat.iconClass}`} />
                  </div>
                  <div className="flex-1 min-w-0 flex flex-col justify-center text-left">
                    <div className="text-base sm:text-lg lg:text-xl font-extrabold text-[#0e2238] leading-none tracking-tight whitespace-nowrap">
                      {stat.value}
                    </div>
                    <div className="mt-1.5 text-xs font-medium text-slate-600 leading-none truncate">
                      {stat.label}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* AMRUT 2.0 — 4 Key Focus Areas (commented out)
      <section className="py-12 md:py-14 bg-slate-50/70 dark:bg-[#051121]">
        <div className="container mx-auto px-4 sm:px-6">
          <div className="mb-6">
            <h2 className="text-xl sm:text-2xl font-extrabold text-[#0e2238] dark:text-white tracking-tight">
              AMRUT 2.0 — Key Focus Areas for Urban Utility Governance
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            {focusAreas.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.tag}
                  className={`rounded-xl border p-4 sm:p-5 flex items-start gap-3.5 shadow-xs transition-all hover:-translate-y-0.5 hover:shadow-md ${item.cardClass}`}
                >
                  <div
                    className={`w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 mt-0.5 ${item.iconWrapClass}`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <span
                      className={`text-[11px] font-bold uppercase tracking-wider ${item.tagClass}`}
                    >
                      {item.tag}
                    </span>
                    <h3 className="text-sm sm:text-base font-bold text-[#0e2238] dark:text-white leading-snug mt-0.5">
                      {item.title}
                    </h3>
                    <p className="text-xs sm:text-[13px] text-slate-700 dark:text-slate-300 leading-relaxed mt-1.5">
                      {item.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>
      */}

      {/* Unified Smart City & Smart Utility Systems */}
      <section className="py-10 md:py-12 bg-slate-50/60 dark:bg-[#051121] border-t border-slate-200/70 dark:border-slate-800/70">
        <div className="container mx-auto px-4 sm:px-6">
          {/* 1. Problem Statement (Left-aligned with vertical accent bar) */}
          <div className="mb-8 pl-4 border-l-4 border-[#00A0C0]">
            <h2 className="text-lg sm:text-xl md:text-2xl font-extrabold text-[#003060] dark:text-white tracking-tight leading-snug">
              Cities lack real-time visibility into ward{" "}
              <span className="text-[#00A0C0]">water supply, drainage blockages, and recurring citizen complaints,</span>
            </h2>
            <p className="mt-1 text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
              making it difficult to predict future utility demand or prevent service disruptions before they escalate.
            </p>
          </div>

          {/* 2. Our Solution Banner + 3 White Cards */}
          <div className="rounded-2xl bg-gradient-to-r from-[#003060] via-[#005080] to-[#00A0C0] p-6 sm:p-8 shadow-md mb-12">
            <div className="flex flex-wrap items-center gap-3 mb-6">
              <span className="h-6 w-1 rounded-full bg-[#38bdf8]" />
              <h3 className="text-lg sm:text-xl font-extrabold text-white tracking-tight">
                Unified Smart City &amp; Smart Utility Systems
              </h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
              {/* Card 1 */}
              <div className="rounded-xl bg-white dark:bg-[#071F3B] p-5 shadow-sm flex items-start gap-4">
                <div className="w-12 h-12 rounded-xl bg-sky-50 dark:bg-[#00A0C0]/15 flex items-center justify-center shrink-0">
                  <Building2 className="w-6 h-6 text-[#003060] dark:text-[#00A0C0]" />
                </div>
                <div className="min-w-0">
                  <h4 className="text-sm sm:text-base font-bold text-[#003060] dark:text-white mb-1">
                    Unified Command Core
                  </h4>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    Brings Smart City operations and Smart Utility management into one cohesive municipal view.
                  </p>
                </div>
              </div>

              {/* Card 2 */}
              <div className="rounded-xl bg-white dark:bg-[#071F3B] p-5 shadow-sm flex items-start gap-4">
                <div className="w-12 h-12 rounded-xl bg-sky-50 dark:bg-[#00A0C0]/15 flex items-center justify-center shrink-0">
                  <Droplets className="w-6 h-6 text-[#00A0C0]" />
                </div>
                <div className="min-w-0">
                  <h4 className="text-sm sm:text-base font-bold text-[#003060] dark:text-white mb-1">
                    Smart Utility Intelligence
                  </h4>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    End-to-end visibility across water supply, drainage, sewerage networks, and demand planning.
                  </p>
                </div>
              </div>

              {/* Card 3 */}
              <div className="rounded-xl bg-white dark:bg-[#071F3B] p-5 shadow-sm flex items-start gap-4">
                <div className="w-12 h-12 rounded-xl bg-sky-50 dark:bg-[#00A0C0]/15 flex items-center justify-center shrink-0">
                  <ShieldAlert className="w-6 h-6 text-[#003060] dark:text-[#00A0C0]" />
                </div>
                <div className="min-w-0">
                  <h4 className="text-sm sm:text-base font-bold text-[#003060] dark:text-white mb-1">
                    Smart City Operations
                  </h4>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    Streamlines daily civic workflows across wards with automated alerts and secure access control.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* 3. Sense -> Collect -> Analyze -> Manage -> Serve Flow */}
          <div className="max-w-4xl mx-auto mb-12 pt-2">
            <div className="relative flex items-start justify-between gap-2 sm:gap-4">
              {/* Connecting Horizontal Line */}
              <div className="hidden sm:block absolute top-7 left-10 right-10 h-0.5 bg-slate-200 dark:bg-slate-800 z-0">
                <div
                  className="h-full bg-gradient-to-r from-[#003060] to-[#00A0C0] transition-all duration-700 ease-in-out"
                  style={{ width: `${(activePipelineIndex / (pipelineSteps.length - 1)) * 100}%` }}
                />
              </div>

              {pipelineSteps.map((step, idx) => {
                const StepIcon = step.icon;
                const isActive = idx === activePipelineIndex;
                return (
                  <button
                    key={step.title}
                    type="button"
                    onClick={() => setActivePipelineIndex(idx)}
                    className="relative z-10 flex flex-col items-center text-center flex-1 cursor-pointer group"
                  >
                    <div
                      className={`w-12 h-12 sm:w-14 sm:h-14 rounded-2xl flex items-center justify-center transition-all duration-500 ${
                        isActive
                          ? "bg-gradient-to-b from-[#00A0C0] to-[#003060] text-white shadow-[0_10px_25px_rgba(0,160,192,0.35)] scale-110 ring-2 ring-[#00A0C0]/40"
                          : "bg-white dark:bg-[#071F3B] border border-slate-200 dark:border-slate-700 text-[#003060] dark:text-[#00A0C0] group-hover:border-[#00A0C0]/60"
                      }`}
                    >
                      <StepIcon className="w-5 h-5 sm:w-6 sm:h-6" />
                    </div>
                    <span
                      className={`mt-2.5 text-xs sm:text-sm font-bold transition-colors ${
                        isActive ? "text-[#003060] dark:text-white" : "text-slate-700 dark:text-slate-300"
                      }`}
                    >
                      {step.title}
                    </span>
                    <span className="text-[10px] sm:text-xs text-slate-500 dark:text-slate-400 leading-tight hidden sm:block">
                      {step.subtitle}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 4. Platform Modules Header */}
          <div className="flex items-center gap-3 mb-8">
            <div className="w-10 h-10 rounded-xl bg-[#003060] dark:bg-[#00A0C0]/20 flex items-center justify-center shrink-0">
              <Layers className="w-5 h-5 text-white dark:text-[#00A0C0]" />
            </div>
            <div>
              <h3 className="text-lg sm:text-xl font-extrabold text-[#003060] dark:text-white tracking-tight">
                Platform Modules
              </h3>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                Explore our urban utility modules and see how each one works.
              </p>
            </div>
          </div>

          {/* 60% / 40% Two-Column Enterprise Showcase */}
          <div className="flex flex-col lg:flex-row gap-6 lg:gap-8 items-stretch">
            {/* Left (60%): Seamless Horizontal Marquee */}
            <div
              className="w-full lg:w-[60%] relative flex items-center"
              onMouseEnter={() => setIsMarqueePaused(true)}
              onMouseLeave={() => setIsMarqueePaused(false)}
            >
              {/* Subtle Edge Gradient Masks */}
              <div className="hidden lg:block pointer-events-none absolute inset-y-0 left-0 w-12 bg-gradient-to-r from-slate-50/95 dark:from-[#051121] to-transparent z-10" />
              <div className="hidden lg:block pointer-events-none absolute inset-y-0 right-0 w-12 bg-gradient-to-l from-slate-50/95 dark:from-[#051121] to-transparent z-10" />

              <div className="smartgrid-marquee-viewport w-full overflow-x-auto lg:overflow-hidden py-3">
                <div className={`smartgrid-marquee-track gap-4 ${isMarqueePaused ? "is-paused" : ""}`}>
                  {[...unifiedSystems, ...unifiedSystems].map((sys, idx) => {
                    const realIdx = idx % unifiedSystems.length;
                    const Icon = sys.icon;
                    const isActive = realIdx === activeModuleIndex;

                    return (
                      <button
                        key={`${sys.title}-${idx}`}
                        type="button"
                        onClick={() => setActiveModuleIndex(realIdx)}
                        className={`w-[175px] sm:w-[190px] shrink-0 rounded-xl border p-5 flex flex-col items-start text-left gap-3 transition-all duration-300 cursor-pointer ${
                          isActive
                            ? "border-[#00A0C0] bg-white dark:bg-[#071F3B] shadow-md"
                            : "border-slate-200/90 dark:border-slate-800 bg-white/90 dark:bg-[#071F3B]/65 hover:border-[#00A0C0]/50 shadow-xs"
                        }`}
                      >
                        <div className="w-full flex items-center justify-between">
                          <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${sys.bgClass}`}>
                            <Icon className={`w-5 h-5 ${sys.iconClass}`} />
                          </div>
                          <span
                            className={`text-[11px] font-semibold ${
                              isActive ? "text-[#00A0C0]" : "text-slate-400 dark:text-slate-500"
                            }`}
                          >
                            0{realIdx + 1}
                          </span>
                        </div>
                        <div className="w-full">
                          <h4 className="text-sm font-bold text-[#003060] dark:text-white leading-snug">
                            {sys.title}
                          </h4>
                          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed">
                            {sys.description}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Right (40%): Stationary Module Information Panel */}
            <div className="w-full lg:w-[40%] rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#071F3B]/90 p-6 sm:p-7 shadow-sm flex flex-col justify-between min-h-[330px]">
              <div
                key={activeModule.title}
                className="animate-in fade-in slide-in-from-bottom-2 duration-300"
              >
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${activeModule.bgClass}`}>
                      <ActiveIcon className={`w-5 h-5 ${activeModule.iconClass}`} />
                    </div>
                    <div>
                      <span className="text-[11px] font-bold uppercase tracking-wider text-[#00A0C0]">
                        Module 0{activeModuleIndex + 1} of 0{unifiedSystems.length}
                      </span>
                      <h4 className="text-lg sm:text-xl font-extrabold text-[#003060] dark:text-white leading-tight">
                        {activeModule.title}
                      </h4>
                    </div>
                  </div>
                </div>

                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed mb-5">
                  {activeModule.description}
                </p>

                <div className="space-y-2.5 pt-4 border-t border-slate-100 dark:border-slate-800">
                  {activeModule.highlights.map((item) => (
                    <div
                      key={item}
                      className="flex items-center gap-2.5 text-xs sm:text-sm font-medium text-[#003060] dark:text-slate-200"
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-[#00A0C0] shrink-0" />
                      <span>{item}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between gap-4 pt-5 mt-5 border-t border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-[#003060] dark:text-slate-300">
                    {activeModuleIndex + 1} / {unifiedSystems.length}
                  </span>
                  <div className="w-20 h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                    <div
                      className="h-full bg-[#00A0C0] rounded-full transition-all duration-300"
                      style={{ width: `${((activeModuleIndex + 1) / unifiedSystems.length) * 100}%` }}
                    />
                  </div>
                </div>

                <Link
                  to={activeModule.href}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#003060] hover:bg-[#004080] dark:bg-[#00A0C0] dark:hover:bg-[#008ca8] text-white text-xs sm:text-sm font-semibold px-4 py-2 transition-colors group"
                >
                  <span>Explore Module</span>
                  <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <Footer />
    </div>
  );
};

export default Home;
