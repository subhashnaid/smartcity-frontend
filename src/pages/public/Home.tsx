import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import Navigation from "@/components/LandingNav";
import Footer from "@/components/Footer";
import {
  // AlertTriangle,
  ArrowRight,
  Bell,
  Building2,
  ChevronRight,
  Droplets,
  Gauge,
  LayoutGrid,
  LineChart,
  MapPin,
  ParkingSquare,
  ShieldAlert,
  Trash2,
  // TrendingUp,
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
      label: "Live Ultrasonic Telemetry",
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
    },
    {
      title: "Water Supply",
      href: "/water-governance/wg01",
      icon: Gauge,
      iconClass: "text-cyan-600 dark:text-cyan-400",
      bgClass: "bg-cyan-50 dark:bg-cyan-500/15",
    },
    {
      title: "Water Grievances",
      href: "/water-governance/wg03",
      icon: ShieldAlert,
      iconClass: "text-amber-600 dark:text-amber-400",
      bgClass: "bg-amber-50 dark:bg-amber-500/15",
    },
    {
      title: "Drainage & Condition",
      href: "/drainage",
      icon: DrainageIcon,
      iconClass: "text-teal-600 dark:text-teal-400",
      bgClass: "bg-teal-50 dark:bg-teal-500/15",
    },
    {
      title: "Sewerage",
      href: "/sewerage",
      icon: Waves,
      iconClass: "text-blue-600 dark:text-blue-400",
      bgClass: "bg-blue-50 dark:bg-blue-500/15",
    },
    {
      title: "Smart Bins",
      href: "/bin-system",
      icon: Trash2,
      iconClass: "text-emerald-600 dark:text-emerald-400",
      bgClass: "bg-emerald-50 dark:bg-emerald-500/15",
    },
    {
      title: "Smart Parking",
      href: "/parking",
      icon: ParkingSquare,
      iconClass: "text-indigo-600 dark:text-indigo-400",
      bgClass: "bg-indigo-50 dark:bg-indigo-500/15",
    },
    {
      title: "Yearly Forecasting",
      href: "/yearly-forecasting",
      icon: LineChart,
      iconClass: "text-emerald-600 dark:text-emerald-400",
      bgClass: "bg-emerald-50 dark:bg-emerald-500/15",
    },
  ];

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
            <h1 className="text-3xl sm:text-4xl lg:text-[3.1rem] font-extrabold tracking-tight text-[#0e2238] leading-[1.12]">
              Integrated{" "}
              <span className="text-[#009688]">Smart City &amp; Smart Utility</span>{" "}
              Platform
            </h1>

            <p className="text-sm sm:text-base md:text-[17px] text-[#334155] leading-relaxed max-w-xl font-medium">
              A unified, IoT-enabled platform for AMRUT 2.0 municipal governance, combining
              real-time infrastructure monitoring with utility analytics, grievance
              intelligence, and demand forecasting.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link to="/auth">
                <Button
                  size="lg"
                  className="rounded-lg bg-[#00A79D] hover:bg-[#008f86] text-white font-bold px-6 py-2.5 text-sm sm:text-base shadow-md flex items-center gap-2 group"
                >
                  <span>Start Monitoring</span>
                  <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                </Button>
              </Link>
              <Link to="/features">
                <Button
                  size="lg"
                  variant="outline"
                  className="rounded-lg bg-white/95 hover:bg-white text-[#0e2238] hover:text-[#0e2238] border border-slate-300 font-semibold px-6 py-2.5 text-sm sm:text-base flex items-center gap-2 shadow-xs"
                >
                  <LayoutGrid className="w-4 h-4 text-[#0891b2]" />
                  <span>Explore Features</span>
                </Button>
              </Link>
            </div>
          </div>

          {/* 4 Hero Stat Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mt-8 md:mt-10">
            {heroStats.map((stat) => {
              const Icon = stat.icon;
              return (
                <div
                  key={stat.label}
                  className="flex items-center gap-3 rounded-xl border border-sky-200/90 bg-white/90 backdrop-blur-md px-4 py-3.5 shadow-[0_8px_24px_rgba(14,34,56,0.08)]"
                >
                  <div className="w-10 h-10 rounded-lg bg-sky-50 border border-sky-200 flex items-center justify-center shrink-0">
                    <Icon className={`w-5 h-5 ${stat.iconClass}`} />
                  </div>
                  <div className="min-w-0">
                    <div className="text-lg sm:text-xl font-extrabold text-[#0e2238] leading-tight truncate">
                      {stat.value}
                    </div>
                    <div className="text-xs font-medium text-slate-600 truncate">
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
      <section className="py-10 md:py-12 bg-background">
        <div className="container mx-auto px-4 sm:px-6">
          <div className="mb-6 flex items-center gap-3">
            <span className="h-7 w-1.5 rounded-full bg-gradient-to-b from-[#003060] to-[#00A0C0]" />
            <h2 className="text-xl sm:text-2xl font-extrabold text-[#003060] dark:text-white tracking-tight">
              Unified Smart City &amp; Smart Utility Systems
            </h2>
          </div>

          <div className="mb-8 rounded-2xl border border-[#003060]/15 dark:border-[#00A0C0]/25 bg-gradient-to-br from-[#003060]/[0.03] via-white to-[#00A0C0]/[0.05] dark:from-[#003060]/40 dark:via-[#071F3B]/80 dark:to-[#004070]/30 p-6 sm:p-8 shadow-xs">
            <div className="space-y-4 text-sm sm:text-[15px] leading-relaxed text-[#003060]/90 dark:text-slate-200 text-justify">
              <p>
                Our platform is an integrated, IoT-enabled urban governance solution engineered to unify{" "}
                <span className="font-semibold text-[#003060] dark:text-[#00A0C0]">Smart City operations</span> and{" "}
                <span className="font-semibold text-[#003060] dark:text-[#00A0C0]">Smart Utility management</span> within a
                single, real-time command center. Designed for municipal corporations and urban local bodies—and aligned
                with <span className="font-semibold text-[#00A0C0] dark:text-[#38bdf8]">AMRUT 2.0</span> service-level
                benchmarks—it connects field-level sensors, gateways, and ward-level infrastructure into one cohesive
                operational view, enabling city administrators to monitor live performance, detect anomalies early, and
                respond proactively.
              </p>
              <p>
                On the <span className="font-semibold text-[#003060] dark:text-[#00A0C0]">Smart Utility</span> front, the
                system delivers continuous visibility across water supply, drainage, and sewerage networks. Using live
                ultrasonic telemetry, it tracks reservoir and overhead tank levels, automatically calculates hours of
                supply and per-capita water delivery (LPCD), and monitors drains and sewerage lines for blockages or
                overflows. Its grievance intelligence engine goes beyond simple ticket tracking by clustering recurring
                dirty-water and no-water complaints by locality—even after closure—to surface hidden network failures
                and emerging public health risks, while multi-year demand forecasting supports long-term municipal
                planning.
              </p>
              <p>
                On the <span className="font-semibold text-[#003060] dark:text-[#00A0C0]">Smart City</span> front, the
                platform streamlines day-to-day civic operations across wards, including smart parking management,
                waste collection route optimization, and continuous health monitoring of connected gateways and field
                devices. Backed by automated 24/7 risk alerts and role-based access control,{" "}
                <span className="font-semibold text-[#00A0C0] dark:text-[#38bdf8]">
                  Unified Smart City &amp; Smart Utility Systems
                </span>{" "}
                transforms fragmented municipal telemetry and citizen feedback into clear, actionable intelligence—helping
                cities operate more efficiently, sustainably, and resiliently.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
            {unifiedSystems.map((sys) => {
              const Icon = sys.icon;
              return (
                <Link
                  key={sys.title}
                  to={sys.href}
                  className="group rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#071F3B]/80 p-3.5 flex flex-col items-center justify-between text-center gap-2.5 shadow-xs hover:border-[#08B7C2]/60 hover:shadow-md hover:-translate-y-0.5 transition-all"
                >
                  <div
                    className={`w-11 h-11 rounded-xl flex items-center justify-center ${sys.bgClass}`}
                  >
                    <Icon className={`w-5 h-5 ${sys.iconClass}`} />
                  </div>
                  <div className="flex items-center justify-center gap-1 w-full">
                    <span className="text-xs font-bold text-[#0e2238] dark:text-slate-100 leading-tight">
                      {sys.title}
                    </span>
                    <ChevronRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-[#08B7C2] shrink-0 transition-colors" />
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* Footer */}
      <Footer />
    </div>
  );
};

export default Home;
