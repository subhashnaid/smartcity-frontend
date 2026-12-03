import { Card } from "@/components/ui/card";
import Navigation from "@/components/LandingNav";
import Footer from "@/components/Footer";
import {
  Droplets,
  SquareParking,
  Trash2,
  Bell,
  BarChart3,
  Users,
  CheckCircle2,
  ArrowRight
} from "lucide-react";
import { DrainageIcon } from "@/components/icons/DrainageIcon";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";

const Features = () => {
  const systems = [
    {
      icon: Droplets,
      title: "Water Tank Monitoring",
      description: "Advanced ultrasonic sensor telemetry monitors municipal reservoir and overhead tank levels in real time across the urban grid.",
      features: [
        "Continuous water level telemetry with ±2% precision",
        "Automatic overflow prevention and threshold alarms",
        "Consumption forecasting and leakage anomaly detection",
        "Geographic tank fleet mapping with battery diagnostics",
      ],
      benefit: "Reduces non-revenue water loss by up to 30% and prevents dry-run pump damage.",
      link: "/water-tank",
    },
    {
      icon: SquareParking,
      title: "Smart Parking Systems",
      description: "Intelligent bay sensors and zone occupancy management to reduce urban congestion and streamline parking tariff collection.",
      features: [
        "Real-time bay occupancy detection across commercial zones",
        "Peak hour turnover analytics and revenue projections",
        "Driver guidance and spot reservation capabilities",
        "Multi-zone utilization reporting and historical trends",
      ],
      benefit: "Increases parking bay turnover by 45% and minimizes urban traffic congestion.",
      link: "/parking",
    },
    {
      icon: Trash2,
      title: "Smart Waste Management",
      description: "Optimized municipal sanitation with real-time fill level sensors, tamper detection, and dynamic truck route dispatch.",
      features: [
        "Ultrasonic fill level monitoring with overflow warnings",
        "Built-in fire, tilt, and tamper alert detection",
        "Dynamic route generation for municipal collection fleets",
        "Daily waste generation volume analysis across wards",
      ],
      benefit: "Cuts municipal collection diesel costs by 40% and eliminates overflow spills.",
      link: "/bin-system",
    },
    {
      icon: DrainageIcon,
      title: "Drainage Monitoring",
      description: "Proactive stormwater and underground manhole monitoring with high-water alerts for urban flood resilience.",
      features: [
        "Sub-surface manhole chamber water level tracking",
        "Early blockage warnings and storm runoff rate surge alerts",
        "Underground sensor diagnostics and battery forecasting",
        "Critical flood zone GIS mapping and historical rainfall correlation",
      ],
      benefit: "Enables 90% faster emergency response to blockages before street inundation occurs.",
      link: "/drainage",
    },
  ];

  const platformCapabilities = [
    {
      icon: Bell,
      title: "Intelligent Alerting",
      description: "Real-time automated incident alerts delivered via SMS, Email, and live dashboard notifications with acknowledgment auditing.",
      features: [
        "Multi-tiered severity routing (Critical, Warning, Info)",
        "Automated resolution workflows and acknowledgment audit trails",
        "Cross-system anomaly correlation with AI heuristics",
      ],
    },
    {
      icon: BarChart3,
      title: "Real-Time Telemetry & Analytics",
      description: "Carrier-grade telemetry aggregation across all four urban subsystems with exportable compliance reports.",
      features: [
        "Interactive trend charts with configurable date/time ranges",
        "Aggregated ward-level KPIs and city-wide performance metrics",
        "Sensor health diagnostics and battery discharge forecasting",
      ],
    },
    {
      icon: Users,
      title: "Multi-Role Access Control",
      description: "Fine-grained role-based access control protecting critical city infrastructure and field operational controls.",
      features: [
        "Department-level permission isolation (Admin, Operator, Viewer)",
        "Downlink device command authorization and tamper logging",
        "Secure LORIOT LoRaWAN key and gateway provisioning controls",
      ],
    },
  ];

  return (
    <div className="min-h-screen bg-background relative overflow-hidden">
      <Navigation />

      <div className="pt-28 pb-20 relative z-10">
        {/* Header */}
        <section className="container mx-auto px-4 mb-14 max-w-5xl">
          <div className="text-center space-y-4 animate-fade-in-up">
            <h1 className="text-4xl md:text-5xl font-black text-slate-900 dark:text-slate-100 tracking-tight">
              Comprehensive <span className="text-[#0E7390] dark:text-[#2DD4BF]">IoT Platform</span>
            </h1>
            <p className="text-base md:text-lg text-slate-600 dark:text-slate-300 max-w-2xl mx-auto leading-relaxed">
              Four integrated monitoring systems powered by LoRa IoT technology, delivering real-time telemetry and operational intelligence.
            </p>
          </div>
        </section>

        {/* System Details */}
        <section className="container mx-auto px-4 space-y-8 max-w-5xl">
          {systems.map((system, index) => (
            <Card
              key={index}
              className="p-6 md:p-8 border border-slate-200 dark:border-slate-800 bg-card rounded-xl shadow-xs hover:border-[#0E7390]/50 dark:hover:border-[#2DD4BF]/50 transition-colors"
            >
              <div className="flex flex-col md:flex-row gap-6 items-start">
                <div className="p-4 rounded-xl bg-[#0E7390]/10 text-[#0E7390] dark:bg-[#2DD4BF]/15 dark:text-[#2DD4BF] shrink-0">
                  <system.icon className="h-8 w-8 stroke-[2]" />
                </div>

                <div className="flex-1 space-y-4 min-w-0 w-full">
                  <div>
                    <h2 className="text-xl md:text-2xl font-bold text-slate-900 dark:text-slate-100 mb-1.5">
                      {system.title}
                    </h2>
                    <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                      {system.description}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                    {system.features.map((feature, fIndex) => (
                      <div key={fIndex} className="flex items-start gap-2 text-xs sm:text-sm text-slate-700 dark:text-slate-300">
                        <CheckCircle2 className="h-4 w-4 text-[#0E7390] dark:text-[#2DD4BF] shrink-0 mt-0.5" />
                        <span>{feature}</span>
                      </div>
                    ))}
                  </div>

                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                    <div className="text-xs font-semibold text-[#0E7390] dark:text-[#2DD4BF] bg-[#0E7390]/10 dark:bg-[#2DD4BF]/15 px-3 py-1 rounded-md">
                      Benefit: {system.benefit}
                    </div>
                    <Link to={system.link}>
                      <Button variant="ghost" size="sm" className="text-xs font-semibold text-[#0E7390] dark:text-[#2DD4BF] hover:text-[#0c627b] dark:hover:text-[#5EEAD4] hover:bg-[#0E7390]/10 dark:hover:bg-[#2DD4BF]/15 gap-1 p-0 h-auto">
                        <span>View System</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Button>
                    </Link>
                  </div>
                </div>
              </div>
            </Card>
          ))}
        </section>

        {/* Platform Capabilities */}
        <section className="container mx-auto px-4 mt-20 max-w-5xl">
          <div className="text-center mb-12">
            <h2 className="text-2xl md:text-3xl font-bold text-slate-900 dark:text-slate-100 mb-2">
              Platform Capabilities
            </h2>
            <p className="text-sm md:text-base text-slate-600 dark:text-slate-400 max-w-xl mx-auto">
              Unified architecture and enterprise tools operating across all municipal domains.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {platformCapabilities.map((capability, index) => (
              <Card
                key={index}
                className="flex flex-col p-6 border border-slate-200 dark:border-slate-800 bg-card rounded-xl shadow-xs"
              >
                <div className="p-3 rounded-lg bg-[#0E7390]/10 text-[#0E7390] dark:bg-[#2DD4BF]/15 dark:text-[#2DD4BF] w-fit mb-4 shrink-0">
                  <capability.icon className="h-6 w-6 stroke-[2]" />
                </div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100 mb-2">
                  {capability.title}
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mb-4 flex-grow leading-relaxed">
                  {capability.description}
                </p>
                <ul className="space-y-2 mt-auto pt-3 border-t border-slate-100 dark:border-slate-800">
                  {capability.features.map((feature, fIndex) => (
                    <li key={fIndex} className="flex items-start gap-2 text-xs text-slate-600 dark:text-slate-300">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#0E7390] dark:bg-[#2DD4BF] shrink-0 mt-1.5" />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
              </Card>
            ))}
          </div>
        </section>
      </div>

      <Footer />
    </div>
  );
};

export default Features;
