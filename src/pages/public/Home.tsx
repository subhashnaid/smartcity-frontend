import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import Navigation from "@/components/LandingNav";
import Footer from "@/components/Footer";
import { 
  Droplets, 
  ParkingSquare, 
  Trash2, 
  TrendingUp, 
  Shield, 
  Zap,
  ArrowRight,
  Wifi,
  Car
} from "lucide-react";
import { DrainageIcon } from "@/components/icons/DrainageIcon";
import heroBg from "@/assets/home-daylight-bg.jpg";

const Home = () => {
  const systems = [
    {
      icon: Droplets,
      title: "Water Tanks",
      description: "Real-time monitoring prevents overflow and reduces non-revenue water by up to 30%",
      stat: "30% Reduction",
      color: "from-blue-500 to-cyan-500",
    },
    {
      icon: ParkingSquare,
      title: "Smart Parking",
      description: "Optimize parking space utilization and reduce traffic congestion in urban areas",
      stat: "45% Efficiency",
      color: "from-purple-500 to-pink-500",
    },
    {
      icon: Trash2,
      title: "Smart Bins",
      description: "Intelligent waste collection routes decrease fuel consumption and emissions",
      stat: "40% Cost Savings",
      color: "from-green-500 to-emerald-500",
    },
    {
      icon: DrainageIcon,
      title: "Drainage",
      description: "Prevent flooding with proactive monitoring and rapid response to blockages",
      stat: "Real-time Alerts",
      color: "from-orange-500 to-rose-500",
    },
  ];

  const benefits = [
    {
      icon: TrendingUp,
      title: "Efficiency",
      description: "Optimize routes and reduce manual checks across all infrastructure",
    },
    {
      icon: Shield,
      title: "Compliance",
      description: "Rapidly respond to critical alerts and maintain infrastructure safety",
    },
    {
      icon: Zap,
      title: "Cost Savings",
      description: "Reduce water loss, fuel consumption, and prevent infrastructure damage",
    },
  ];

  return (
    <div className="min-h-screen bg-background relative overflow-hidden">
      <Navigation />

      {/* Hero Section - Daylight Smart City Theme */}
      <section className="relative bg-[#e0f2fe] overflow-hidden pt-28 pb-16 md:pt-36 md:pb-24">
        {/* Modern Daylight Smart City Background Image (Crystal Clear) */}
        <div 
          className="absolute inset-0 z-0 pointer-events-none" 
          style={{
            backgroundImage: `url(${heroBg})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center bottom',
            backgroundRepeat: 'no-repeat',
          }}
        />

        {/* Floating IoT Constellation (Right / Skyline Area) */}
        <div className="hidden lg:block absolute right-8 xl:right-24 top-20 xl:top-24 w-[340px] h-[280px] pointer-events-none z-10 animate-in fade-in duration-700">
          {/* Subtle connecting constellation arcs */}
          <svg className="absolute inset-0 w-full h-full overflow-visible" viewBox="0 0 340 280">
            <defs>
              <radialGradient id="skylineGlow" cx="50%" cy="45%" r="50%">
                <stop offset="0%" stopColor="#bae6fd" stopOpacity="0.45" />
                <stop offset="60%" stopColor="#e0f2fe" stopOpacity="0.2" />
                <stop offset="100%" stopColor="#e0f2fe" stopOpacity="0" />
              </radialGradient>
            </defs>
            <circle cx="170" cy="120" r="130" fill="url(#skylineGlow)" />
            {/* Outer curved connective dashed arc connecting Trash -> Wifi -> Car */}
            <path
              d="M 28 100 C 65 20, 275 20, 312 100"
              fill="none"
              stroke="rgba(255, 255, 255, 0.95)"
              strokeWidth="2.2"
              strokeDasharray="5 6"
            />
            {/* Inner radial line to Droplets */}
            <path
              d="M 170 30 L 88 165"
              fill="none"
              stroke="rgba(255, 255, 255, 0.75)"
              strokeWidth="1.5"
              strokeDasharray="4 4"
            />
            {/* Inner radial line to Parking */}
            <path
              d="M 170 30 L 252 165"
              fill="none"
              stroke="rgba(255, 255, 255, 0.75)"
              strokeWidth="1.5"
              strokeDasharray="4 4"
            />
          </svg>

          {/* 1. Wifi / Connectivity (Top apex) */}
          <div className="absolute left-1/2 -translate-x-1/2 top-1 w-12 h-12 rounded-full bg-[#5ea8ff] shadow-[0_6px_20px_rgba(40,140,250,0.35)] border-2 border-white flex items-center justify-center transition-transform hover:scale-110">
            <Wifi className="w-6 h-6 text-white stroke-[2.2]" />
          </div>

          {/* 2. Waste Management (Left) */}
          <div className="absolute left-3 top-20 w-11 h-11 rounded-full bg-[#5ea8ff] shadow-[0_6px_20px_rgba(40,140,250,0.35)] border-2 border-white flex items-center justify-center transition-transform hover:scale-110">
            <Trash2 className="w-5 h-5 text-white stroke-[2.2]" />
          </div>

          {/* 3. Water Monitoring (Lower-left) */}
          <div className="absolute left-16 top-36 w-11 h-11 rounded-full bg-[#0288d1] shadow-[0_6px_20px_rgba(2,136,209,0.35)] border-2 border-white flex items-center justify-center transition-transform hover:scale-110">
            <Droplets className="w-5 h-5 text-white stroke-[2.2]" />
          </div>

          {/* 4. Smart Parking (Lower-right) */}
          <div className="absolute right-16 top-36 w-11 h-11 rounded-full bg-[#00897b] shadow-[0_6px_20px_rgba(0,137,123,0.35)] border-2 border-white flex items-center justify-center transition-transform hover:scale-110">
            <span className="font-bold text-white text-base leading-none">P</span>
          </div>

          {/* 5. Smart Mobility / Car (Right) */}
          <div className="absolute right-3 top-20 w-11 h-11 rounded-full bg-[#3b82f6] shadow-[0_6px_20px_rgba(59,130,246,0.35)] border-2 border-white flex items-center justify-center transition-transform hover:scale-110">
            <Car className="w-5 h-5 text-white stroke-[2.2]" />
          </div>
        </div>

        {/* Hero Main Content */}
        <div className="container mx-auto px-4 relative z-10">
          <div className="space-y-6 sm:space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500 pt-4 md:pt-0 max-w-4xl mx-auto text-center">
            <h1 className="text-[2.35rem] md:text-[4rem] font-black tracking-tight !text-[#0e2238] leading-[1.15] md:leading-[1.08]">
              Intelligent Cities.<br />
              <span className="text-[#00A88F] font-black">Real-Time</span> <span className="!text-[#0e2238]">Insights.</span>
            </h1>
            <p className="!text-[#334155] !font-normal max-w-2xl mx-auto text-base sm:text-lg md:text-xl leading-relaxed">
              Transform urban infrastructure with LoRa IoT monitoring. Manage water, parking, waste, and drainage systems from one intelligent platform.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-2">
              <Link to="/auth">
                <Button size="lg" className="rounded-full bg-[#00A79D] hover:bg-[#008f86] text-white shadow-[0_4px_14px_rgba(0,167,157,0.25)] hover:shadow-[0_8px_24px_rgba(0,167,157,0.35)] hover:-translate-y-0.5 font-semibold px-8 py-3.5 text-base flex items-center gap-2 group transition-all duration-300">
                  <span>Start Monitoring</span>
                  <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                </Button>
              </Link>
              <Link to="/features">
                <Button size="lg" variant="outline" className="rounded-full bg-white/95 hover:bg-white text-[#0e2238] hover:text-[#0e2238] border-[1.5px] border-[#334155] hover:border-[#0e2238] font-semibold px-8 py-3.5 text-base shadow-[0_2px_6px_rgba(0,0,0,0.04)] hover:shadow-[0_6px_18px_rgba(0,0,0,0.08)] hover:-translate-y-0.5 transition-all duration-300">
                  Explore Features
                </Button>
              </Link>
            </div>
          </div>

          {/* Statistics Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5 max-w-5xl mx-auto mt-12 md:mt-20 relative z-10">
            {[
              { 
                icon: (
                  <svg className="w-7 h-7 sm:w-8 sm:h-8 text-[#00A88F]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.85.83 6.72 2.24L21 7" />
                    <polyline points="21 3 21 7 17 7" />
                    <polyline points="12 7 12 12 15 14" />
                  </svg>
                ), 
                value: "99.8%", 
                label: "SYSTEM UPTIME" 
              },
              { 
                icon: (
                  <svg className="w-7 h-7 sm:w-8 sm:h-8 text-[#00A88F]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M4.93 4.93a10 10 0 0 0 0 14.14" />
                    <path d="M7.76 7.76a6 6 0 0 0 0 8.48" />
                    <circle cx="12" cy="12" r="2" />
                    <path d="M12 14v6" />
                    <path d="M16.24 7.76a6 6 0 0 1 0 8.48" />
                    <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
                  </svg>
                ), 
                value: "50K+", 
                label: "IOT SENSORS" 
              },
              { 
                icon: (
                  <svg className="w-7 h-7 sm:w-8 sm:h-8 text-[#00A88F]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18Z" />
                    <path d="M6 12H4a2 2 0 0 0-2 2v8h4" />
                    <path d="M18 9h2a2 2 0 0 1 2 2v11h-4" />
                    <path d="M10 6h4" />
                    <path d="M10 10h4" />
                    <path d="M10 14h4" />
                    <path d="M10 18h4" />
                  </svg>
                ), 
                value: "200+", 
                label: "CITIES SERVED" 
              },
              { 
                icon: (
                  <svg className="w-7 h-7 sm:w-8 sm:h-8 text-[#00A88F]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M3 20h18" />
                    <rect x="5" y="14" width="3" height="6" rx="0.5" />
                    <rect x="11" y="9" width="3" height="11" rx="0.5" />
                    <rect x="17" y="4" width="3" height="16" rx="0.5" />
                  </svg>
                ), 
                value: "24/7", 
                label: "MONITORING" 
              },
            ].map((stat, index) => (
              <Card 
                key={index} 
                className="relative bg-white/95 backdrop-blur-md rounded-2xl border border-sky-100/80 p-5 sm:p-6 text-center shadow-[0_10px_30px_rgba(0,30,60,0.07)] hover:shadow-[0_16px_36px_rgba(0,30,60,0.12)] hover:-translate-y-1 hover:border-[#00A79D]/40 transition-all duration-300 flex flex-col items-center justify-center overflow-hidden"
              >
                <div className="mb-2 flex justify-center text-[#00A88F]">
                  {stat.icon}
                </div>
                <div className="text-2xl sm:text-3xl lg:text-[34px] font-black text-[#0e2238] tracking-tight mb-1">
                  {stat.value}
                </div>
                <div className="text-xs sm:text-[13px] font-semibold uppercase tracking-wider text-slate-500">
                  {stat.label}
                </div>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Problem/Solution */}
      <section className="py-20 bg-transparent md:bg-muted/50 relative overflow-hidden">
        {/* Gradient Blobs */}
        <div 
          className="absolute w-[520px] h-[520px] bottom-[10%] left-[10%] rounded-full blur-[80px] pointer-events-none z-0 opacity-30 animate-pulse" 
          style={{ background: 'radial-gradient(circle, rgba(14, 116, 144, 0.45) 0%, rgba(14, 116, 144, 0) 70%)' }}
        />
        <div 
          className="absolute w-[420px] h-[420px] -bottom-[60px] right-[25%] rounded-full blur-[80px] pointer-events-none z-0 opacity-30 animate-pulse" 
          style={{ background: 'radial-gradient(circle, rgba(6, 182, 212, 0.35) 0%, rgba(16, 185, 129, 0.22) 50%, transparent 70%)' }}
        />

        <div className="container mx-auto px-4 relative z-10">
          <div className="max-w-2xl mx-auto text-center mb-16">
            <h2 className="text-2xl sm:text-3xl md:text-[32px] font-bold text-[#0e2238] dark:text-slate-100 leading-tight mb-4">
              Solving Critical Urban Challenges
            </h2>
            <p className="text-base text-slate-600 dark:text-slate-400 leading-relaxed">
              Modern cities face infrastructure challenges that cost millions. Our IoT platform provides the solution.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
            {benefits.map((benefit, index) => (
              <Card 
                key={index} 
                className="relative bg-white/80 dark:bg-[#0a1424]/75 backdrop-blur-xl border border-cyan-500/20 dark:border-cyan-500/25 rounded-2xl p-8 shadow-[0_12px_32px_-8px_rgba(14,116,144,0.12),0_1px_3px_0_rgba(0,0,0,0.04)] dark:shadow-[0_16px_40px_-10px_rgba(0,0,0,0.6),0_0_25px_-5px_rgba(6,182,212,0.12)] hover:-translate-y-1.5 hover:border-cyan-500/60 dark:hover:border-cyan-500/75 hover:shadow-[0_24px_48px_-12px_rgba(6,182,212,0.28),0_0_20px_2px_rgba(16,185,129,0.18)] dark:hover:shadow-[0_24px_50px_-10px_rgba(0,0,0,0.8),0_0_32px_4px_rgba(6,182,212,0.35)] transition-all duration-300 z-10 group"
              >
                <div className="p-3 rounded-lg bg-gradient-to-br from-[#10B981] via-[#06B6D4] to-[#0E7490] w-fit mb-4 shadow-[0_4px_14px_rgba(8,183,194,0.35)] transition-transform duration-300 group-hover:scale-110 group-hover:-translate-y-1">
                  <benefit.icon className="h-5 w-5 md:h-6 md:w-6 text-white transition-transform duration-300 group-hover:rotate-6" />
                </div>
                <h3 className="text-xl font-bold text-[#0e2238] dark:text-slate-100 mb-3">
                  {benefit.title}
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  {benefit.description}
                </p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Core Systems */}
      <section className="py-20 relative overflow-hidden">
        <div 
          className="absolute w-[480px] h-[480px] -top-[120px] -left-[120px] rounded-full blur-[80px] pointer-events-none z-0 opacity-30 animate-pulse" 
          style={{ background: 'radial-gradient(circle, rgba(16, 185, 129, 0.38) 0%, rgba(16, 185, 129, 0) 70%)' }}
        />
        <div 
          className="absolute w-[540px] h-[540px] top-[15%] -right-[150px] rounded-full blur-[80px] pointer-events-none z-0 opacity-30 animate-pulse" 
          style={{ background: 'radial-gradient(circle, rgba(6, 182, 212, 0.42) 0%, rgba(6, 182, 212, 0) 70%)' }}
        />

        <div className="container mx-auto px-4 relative z-10">
          <div className="max-w-2xl mx-auto text-center mb-16">
            <h2 className="text-2xl sm:text-3xl md:text-[32px] font-bold text-[#0e2238] dark:text-slate-100 leading-tight mb-4">
              Four Essential Systems
            </h2>
            <p className="text-base text-slate-600 dark:text-slate-400 leading-relaxed">
              Monitor and manage your city's critical infrastructure from one unified platform
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-8 max-w-6xl mx-auto">
            {systems.map((system, index) => (
              <Card
                key={index}
                className="relative bg-white/80 dark:bg-[#0a1424]/75 backdrop-blur-xl border border-cyan-500/20 dark:border-cyan-500/25 rounded-2xl p-8 shadow-[0_12px_32px_-8px_rgba(14,116,144,0.12),0_1px_3px_0_rgba(0,0,0,0.04)] dark:shadow-[0_16px_40px_-10px_rgba(0,0,0,0.6),0_0_25px_-5px_rgba(6,182,212,0.12)] hover:-translate-y-1.5 hover:border-cyan-500/60 dark:hover:border-cyan-500/75 hover:shadow-[0_24px_48px_-12px_rgba(6,182,212,0.28),0_0_20px_2px_rgba(16,185,129,0.18)] dark:hover:shadow-[0_24px_50px_-10px_rgba(0,0,0,0.8),0_0_32px_4px_rgba(6,182,212,0.35)] transition-all duration-300 z-10 group overflow-hidden"
              >
                <div className={`absolute inset-0 bg-gradient-to-br ${system.color} opacity-5 group-hover:opacity-10 transition-opacity`} />
                <div className="relative">
                  <div className={`p-4 rounded-xl bg-gradient-to-br ${system.color} w-fit mb-6 shadow-[0_8px_24px_-4px_rgba(0,0,0,0.35)] border border-white/20 transition-transform duration-300 group-hover:scale-105 group-hover:-translate-y-1`}>
                    <system.icon className="h-6 w-6 md:h-8 md:w-8 text-white transition-transform duration-300 group-hover:rotate-3" />
                  </div>
                  <h3 className="text-xl font-bold text-[#0e2238] dark:text-slate-100 mb-3">
                    {system.title}
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-400 mb-4 leading-relaxed">
                    {system.description}
                  </p>
                  <div className="inline-block px-4 py-2 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/35 shadow-[0_0_14px_-3px_rgba(16,185,129,0.4)] text-xs font-bold">
                    {system.stat}
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-transparent md:bg-muted/30 relative overflow-hidden">
        <div 
          className="absolute w-[540px] h-[540px] top-[15%] -right-[150px] rounded-full blur-[80px] pointer-events-none z-0 opacity-40 animate-pulse" 
          style={{ background: 'radial-gradient(circle, rgba(6, 182, 212, 0.42) 0%, rgba(6, 182, 212, 0) 70%)' }}
        />
        <div 
          className="absolute w-[520px] h-[520px] bottom-[10%] left-[10%] rounded-full blur-[80px] pointer-events-none z-0 opacity-40 animate-pulse" 
          style={{ background: 'radial-gradient(circle, rgba(14, 116, 144, 0.45) 0%, rgba(14, 116, 144, 0) 70%)' }}
        />

        <div className="container mx-auto px-4 relative z-10">
          <Card 
            className="max-w-4xl mx-auto p-10 sm:p-16 text-center relative z-10 rounded-3xl border-[1.5px] border-cyan-500/45 backdrop-blur-2xl shadow-[0_10px_35px_-5px_rgba(6,182,212,0.45)]"
            style={{
              background: 'radial-gradient(ellipse 90% 70% at 50% 0%, rgba(6, 182, 212, 0.18) 0%, transparent 75%), rgba(255, 255, 255, 0.85)'
            }}
          >
            <h2 className="text-2xl sm:text-3xl md:text-[32px] font-bold text-[#0e2238] dark:text-slate-100 leading-tight mb-4">
              Ready to Transform Your City?
            </h2>
            <p className="text-base text-slate-600 dark:text-slate-400 mb-8 max-w-xl mx-auto leading-relaxed">
              Join hundreds of cities already using our platform to build smarter, more efficient infrastructure
            </p>
            <Link to="/auth" className="block sm:inline-block">
              <Button size="lg" className="w-full sm:w-auto rounded-xl px-8 py-3.5 bg-gradient-to-r from-[#10B981] via-[#06B6D4] to-[#0E7490] hover:opacity-95 text-white font-bold shadow-[0_10px_35px_-5px_rgba(6,182,212,0.45)] hover:shadow-[0_10px_35px_-5px_rgba(16,185,129,0.45)] border border-white/30 transition-all hover:scale-105 hover:-translate-y-1">
                Get Started Today
              </Button>
            </Link>
          </Card>
        </div>
      </section>

      {/* Footer */}
      <Footer />
    </div>
  );
};

export default Home;
