import { Card } from "@/components/ui/card";
import Navigation from "@/components/LandingNav";
import Footer from "@/components/Footer";
import {
  Droplets,
  ParkingSquare,
  Trash2,
  Waves,
  Bell,
  BarChart3,
  Users,
  Gauge,
  MapPin,
  Calendar,
  AlertTriangle,
  TrendingUp
} from "lucide-react";

const Features = () => {
  const systems = [
    {
      icon: Droplets,
      title: "Water Tank Monitoring",
      color: "from-blue-500 to-cyan-500",
      description: "Advanced sensor technology monitors water levels in real-time across your entire municipal network.",
      features: [
        { icon: Gauge, text: "Real-time level monitoring with ±2% accuracy" },
        { icon: AlertTriangle, text: "Automatic overflow prevention alerts" },
        { icon: TrendingUp, text: "Consumption pattern analytics" },
        { icon: MapPin, text: "Geographic distribution mapping" },
      ],
      benefit: "Reduce non-revenue water by up to 30% and prevent costly infrastructure damage",
    },
    {
      icon: ParkingSquare,
      title: "Smart Parking Systems",
      color: "from-purple-500 to-pink-500",
      description: "Intelligent parking management that optimizes space utilization and reduces urban congestion.",
      features: [
        { icon: MapPin, text: "Real-time parking availability tracking" },
        { icon: Gauge, text: "Occupancy rate monitoring per zone" },
        { icon: TrendingUp, text: "Peak usage analytics and forecasting" },
        { icon: Calendar, text: "Historical utilization patterns" },
      ],
      benefit: "Increase parking efficiency by 45% and improve citizen satisfaction",
    },
    {
      icon: Trash2,
      title: "Smart Waste Management",
      color: "from-green-500 to-emerald-500",
      description: "Optimize collection routes and schedules based on real-time fill levels across the city.",
      features: [
        { icon: Gauge, text: "Real-time bin fill level monitoring" },
        { icon: MapPin, text: "Route optimization algorithms" },
        { icon: TrendingUp, text: "Collection frequency optimization" },
        { icon: BarChart3, text: "Waste generation analytics" },
      ],
      benefit: "Cut collection costs by 40% and reduce environmental impact",
    },
    {
      icon: Waves,
      title: "Drainage Monitoring",
      color: "from-orange-500 to-rose-500",
      description: "Proactive flood prevention through continuous drainage system monitoring and rapid response.",
      features: [
        { icon: Gauge, text: "Water flow rate monitoring" },
        { icon: AlertTriangle, text: "Blockage detection and alerts" },
        { icon: MapPin, text: "Critical zone identification" },
        { icon: TrendingUp, text: "Weather-based risk prediction" },
      ],
      benefit: "Prevent flooding and respond to blockages 90% faster",
    },
  ];

  const platformCapabilities = [
    {
      icon: Bell,
      title: "Intelligent Alerts",
      description: "Real-time notifications for critical events across all monitored systems",
      features: [
        "Customizable alert thresholds",
        "Multi-channel notifications (SMS, Email, Dashboard)",
        "Priority-based alert routing",
        "Alert history and acknowledgment tracking",
      ],
    },
    {
      icon: BarChart3,
      title: "Advanced Analytics",
      description: "Comprehensive data analysis and reporting for operational efficiency",
      features: [
        "Real-time dashboards with customizable widgets",
        "Automated efficiency reports",
        "Predictive maintenance insights",
        "Historical trend analysis",
      ],
    },
    {
      icon: Users,
      title: "User Management",
      description: "Secure, role-based access control for your entire organization",
      features: [
        "Role-based permissions (Admin, Operator, Viewer)",
        "Department-level access controls",
        "Activity audit logs",
        "SSO integration support",
      ],
    },
  ];

  return (
    <div className="min-h-screen bg-background relative overflow-hidden">
      {/* Animated gradient blobs */}
      <div className="gradient-blob blob-1" style={{ opacity: 0.25 }} />
      <div className="gradient-blob blob-2" style={{ opacity: 0.25 }} />
      <div className="gradient-blob blob-3" style={{ opacity: 0.25 }} />
      <div className="gradient-blob blob-4" style={{ opacity: 0.25 }} />

      <Navigation />

      <div className="pt-32 pb-20 relative z-10">
        {/* Header */}
        <section className="container mx-auto px-4 mb-8 md:mb-20">
          <div className="max-w-4xl mx-auto text-center space-y-8 animate-fade-in-up pt-6 md:pt-0">
            <h1 className="text-4xl md:text-6xl font-bold leading-tight">
              Comprehensive <span className="text-gradient-public">IoT Platform</span>
            </h1>
            <p className="text-base md:text-xl text-muted-foreground max-w-2xl mx-auto">
              Four integrated monitoring systems powered by LoRa technology, delivering real-time insights for smarter city management
            </p>
          </div>
        </section>

        {/* System Details */}
        <section className="container mx-auto px-4 space-y-8 sm:space-y-12 md:space-y-20">
          {systems.map((system, index) => (
            <div key={index} className="max-w-6xl mx-auto w-full">
              <Card className="p-5 sm:p-6 md:p-12 border-border bg-card hover:shadow-lg transition-smooth relative overflow-hidden group">
                <div className={`absolute inset-0 bg-gradient-to-br ${system.color} opacity-5 group-hover:opacity-10 transition-opacity`} />

                <div className="relative">
                  <div className="flex flex-col md:flex-row gap-5 sm:gap-6 md:gap-8 items-start">
                    <div className={`p-3.5 sm:p-4 md:p-6 rounded-2xl bg-gradient-to-br ${system.color} shrink-0`}>
                      <system.icon className="h-7 w-7 sm:h-8 sm:w-8 md:h-12 md:w-12 text-white" />
                    </div>

                    <div className="flex-1 space-y-5 sm:space-y-6 min-w-0 w-full">
                      <div>
                        <h2 className="text-3xl font-bold mb-3">{system.title}</h2>
                        <p className="text-sm sm:text-base md:text-lg text-muted-foreground leading-relaxed">{system.description}</p>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                        {system.features.map((feature, fIndex) => (
                          <div key={fIndex} className="flex items-start gap-3 min-w-0">
                            <div className="p-2 rounded-lg bg-primary/10 shrink-0">
                              <feature.icon className="h-4 w-4 text-primary" />
                            </div>
                            <span className="text-xs sm:text-sm text-muted-foreground break-words">{feature.text}</span>
                          </div>
                        ))}
                      </div>

                      <div className="pt-4 border-t border-border/50">
                        <div className="inline-flex max-w-full items-center gap-2 px-3 py-1.5 md:px-4 md:py-2 rounded-full bg-accent/10">
                          <TrendingUp className="h-4 w-4 text-accent shrink-0" />
                          <span className="text-xs sm:text-sm md:text-base font-semibold text-accent break-words">{system.benefit}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </Card>
            </div>
          ))}
        </section>

        {/* Platform Capabilities */}
        <section className="container mx-auto px-4 mt-16 sm:mt-20 md:mt-32">
          <div className="max-w-4xl mx-auto text-center mb-10 sm:mb-12 md:mb-16">
            <h2 className="text-4xl font-bold mb-4">Platform Capabilities</h2>
            <p className="text-sm sm:text-base md:text-xl text-muted-foreground max-w-2xl mx-auto">
              Powerful features that work across all monitoring systems
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8 max-w-6xl mx-auto">
            {platformCapabilities.map((capability, index) => (
              <Card key={index} className="flex flex-col h-full p-5 sm:p-6 md:p-8 border-border bg-card hover:shadow-lg transition-smooth hover:scale-[1.02] md:hover:scale-105">
                <div className="p-3 md:p-4 rounded-xl bg-primary w-fit mb-5 sm:mb-6 shrink-0">
                  <capability.icon className="h-6 w-6 md:h-8 md:w-8 text-primary-foreground" />
                </div>
                <h3 className="text-2xl font-bold mb-3">{capability.title}</h3>
                <p className="text-xs sm:text-sm md:text-base text-muted-foreground mb-6 flex-grow">{capability.description}</p>
                <ul className="space-y-2.5 sm:space-y-3 mt-auto">
                  {capability.features.map((feature, fIndex) => (
                    <li key={fIndex} className="flex items-start gap-2 min-w-0">
                      <div className="h-1.5 w-1.5 rounded-full bg-primary mt-1.5 sm:mt-2 shrink-0" />
                      <span className="text-xs sm:text-sm text-muted-foreground break-words">{feature}</span>
                    </li>
                  ))}
                </ul>
              </Card>
            ))}
          </div>
        </section>
      </div>

      {/* Footer */}
      <Footer />
    </div>
  );
};

export default Features;
