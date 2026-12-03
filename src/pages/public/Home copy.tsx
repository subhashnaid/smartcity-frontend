import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import Navigation from "@/components/LandingNav";
import Footer from "@/components/Footer";
import { Droplets, ParkingSquare, Trash2, Waves, TrendingUp, Shield, Zap } from "lucide-react";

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
      icon: Waves,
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
      {/* Animated gradient blobs */}
      <div className="gradient-blob blob-1" style={{ opacity: 0.25 }} />
      <div className="gradient-blob blob-2" style={{ opacity: 0.25 }} />
      <div className="gradient-blob blob-3" style={{ opacity: 0.25 }} />
      <div className="gradient-blob blob-4" style={{ opacity: 0.25 }} />

      <Navigation />

      {/* Hero Section */}
      <section className="relative pt-32 pb-20 overflow-hidden">
        {/* Base gradient background */}
        <div className="absolute inset-0" />
        {/* Animated gradient blobs */}
        <div className="gradient-blob blob-1" />
        <div className="gradient-blob blob-2" />
        <div className="gradient-blob blob-3" />
        <div className="gradient-blob blob-4" />

        <div className="container mx-auto px-4 relative">
          <div className="max-w-4xl mx-auto text-center space-y-8 animate-fade-in-up pt-6 md:pt-0">
            <h1 className="text-4xl md:text-7xl font-bold leading-tight md:leading-tight">
              Intelligent Cities.<br />
              <span className="!text-white whitespace-nowrap inline-block">Real&#8209;Time Insights.</span>
            </h1>
            <p className="text-base md:text-xl text-muted-foreground font-bold max-w-2xl mx-auto">
              Transform urban infrastructure with LoRa IoT monitoring. Manage water, parking, waste, and drainage systems from one intelligent platform.
            </p>
            <div className="hidden md:flex flex-row gap-4 justify-center pt-4">
              <Link to="/auth">
                <Button size="lg" className="bg-primary hover:bg-primary/90 shadow-glow text-lg px-8">
                  Start Monitoring
                </Button>
              </Link>
              <Link to="/features">
                <Button size="lg" variant="outline" className="text-lg px-8 border-2 border-foreground/20 hover:bg-foreground/5">
                  Explore Features
                </Button>
              </Link>
            </div>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-4 gap-1 sm:gap-2 md:gap-6 mt-8 md:mt-20 max-w-4xl mx-auto w-full">
            {[
              { value: "99.8%", shortLabel: "Uptime", fullLabel: "System Uptime" },
              { value: "50K+", shortLabel: "IoT", fullLabel: "IoT Sensors" },
              { value: "200+", shortLabel: "Cities", fullLabel: "Cities Served" },
              { value: "24/7", shortLabel: "Monitoring", fullLabel: "Monitoring" },
            ].map((stat, index) => (
              <Card key={index} className="p-0 py-2 md:p-6 text-center border-0 md:border md:border-border/50 bg-transparent md:bg-card/50 backdrop-blur-none md:backdrop-blur-sm shadow-none md:shadow-sm animate-fade-in min-w-0 rounded-none md:rounded-xl" style={{ animationDelay: `${index * 100}ms` }}>
                <div className="text-sm sm:text-base md:text-3xl font-bold text-gradient-public mb-0.5 md:mb-2 md:truncate tracking-tighter sm:tracking-normal">{stat.value}</div>
                <div className="text-[10px] sm:text-xs md:text-sm text-muted-foreground break-words md:truncate">
                  <span className="md:hidden">{stat.shortLabel}</span>
                  <span className="hidden md:inline">{stat.fullLabel}</span>
                </div>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Problem/Solution */}
      <section className="py-20 bg-transparent md:bg-muted/50 relative overflow-hidden">
        <div className="gradient-blob blob-3" style={{ opacity: 0.3 }} />
        <div className="gradient-blob blob-4" style={{ opacity: 0.3 }} />
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto text-center mb-16">
            <h2 className="text-4xl font-bold mb-4">Solving Critical Urban Challenges</h2>
            <p className="text-base md:text-xl text-muted-foreground">
              Modern cities face infrastructure challenges that cost millions. Our IoT platform provides the solution.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
            {benefits.map((benefit, index) => (
              <Card key={index} className="p-8 border-border bg-card hover:shadow-lg transition-smooth hover:scale-105 relative z-10">
                <div className="p-3 rounded-lg bg-gradient-primary w-fit mb-4">
                  <benefit.icon className="h-5 w-5 md:h-6 md:w-6 text-primary-foreground" />
                </div>
                <h3 className="text-lg md:text-2xl font-bold mb-3">{benefit.title}</h3>
                <p className="text-sm md:text-base text-muted-foreground">{benefit.description}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Core Systems */}
      <section className="py-20 relative overflow-hidden">
        <div className="gradient-blob blob-1" style={{ opacity: 0.3 }} />
        <div className="gradient-blob blob-2" style={{ opacity: 0.3 }} />
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto text-center mb-16">
            <h2 className="text-4xl font-bold mb-4">Four Essential Systems</h2>
            <p className="text-base md:text-xl text-muted-foreground">
              Monitor and manage your city's critical infrastructure from one unified platform
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-8 max-w-6xl mx-auto">
            {systems.map((system, index) => (
              <Card
                key={index}
                className="group p-8 border-border bg-card hover:shadow-lg transition-smooth hover:scale-105 relative overflow-hidden z-10"
              >
                <div className={`absolute inset-0 bg-gradient-to-br ${system.color} opacity-5 group-hover:opacity-10 transition-opacity`} />
                <div className="relative">
                  <div className={`p-4 rounded-xl bg-gradient-to-br ${system.color} w-fit mb-6`}>
                    <system.icon className="h-6 w-6 md:h-8 md:w-8 text-white" />
                  </div>
                  <h3 className="text-2xl font-bold mb-3">{system.title}</h3>
                  <p className="text-sm md:text-base text-muted-foreground mb-4">{system.description}</p>
                  <div className="inline-block px-4 py-2 rounded-full bg-primary/10 text-primary font-semibold text-xs md:text-sm">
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
        <div className="gradient-blob blob-2" style={{ opacity: 0.4 }} />
        <div className="gradient-blob blob-3" style={{ opacity: 0.4 }} />
        <div className="container mx-auto px-4 relative">
          <Card className="max-w-4xl mx-auto p-12 text-center border-border bg-card relative z-10">
            <h2 className="text-4xl font-bold mb-4">Ready to Transform Your City?</h2>
            <p className="text-base md:text-xl text-muted-foreground mb-8">
              Join hundreds of cities already using our platform to build smarter, more efficient infrastructure
            </p>
            <Link to="/auth" className="block sm:inline-block">
              <Button size="lg" className="w-full sm:w-auto bg-primary hover:bg-primary/90 shadow-glow text-base md:text-lg px-8">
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
