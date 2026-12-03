import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import Navigation from "@/components/LandingNav";
import Footer from "@/components/Footer";
import { useToast } from "@/hooks/use-toast";
import { Network, Shield, Zap, Globe, Mail, Phone, MapPin } from "lucide-react";

const About = () => {
  const { toast } = useToast();
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    organization: "",
    message: "",
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    toast({
      title: "Demo Request Submitted",
      description: "Our team will contact you within 24 hours.",
    });
    setFormData({ name: "", email: "", organization: "", message: "" });
  };

  const techHighlights = [
    {
      icon: Network,
      title: "LoRa Technology",
      description: "Long-range, low-power wireless communication covering up to 15km in urban environments",
    },
    {
      icon: Shield,
      title: "Enterprise Security",
      description: "Bank-grade encryption and role-based access control protecting your critical data",
    },
    {
      icon: Zap,
      title: "Real-Time Processing",
      description: "Sub-second data processing with 99.8% uptime guarantee",
    },
    {
      icon: Globe,
      title: "Scalable Architecture",
      description: "Cloud-native platform supporting millions of sensors across multiple cities",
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
        {/* Mission */}
        <section className="container mx-auto px-4 mb-8 md:mb-20">
          <div className="max-w-4xl mx-auto text-center space-y-8 animate-fade-in-up pt-6 md:pt-0">
            <h1 className="text-5xl md:text-6xl font-bold">
              Building <span className="text-gradient-public">Resilient Cities</span>
            </h1>
            <p className="text-xl text-muted-foreground leading-relaxed">
              We empower municipalities worldwide to transform their infrastructure management through intelligent IoT monitoring. Our mission is to make cities more efficient, sustainable, and responsive to citizen needs.
            </p>
          </div>
        </section>

        {/* Stats */}
        <section className="container mx-auto px-4 mb-14 sm:mb-16 md:mb-20">
          <div className="grid grid-cols-4 gap-1 sm:gap-2 md:gap-6 max-w-4xl mx-auto w-full">
            {[
              { value: "200+", shortLabel: "Cities", fullLabel: "Cities Worldwide" },
              { value: "50K+", shortLabel: "Sensors", fullLabel: "Active Sensors" },
              { value: "99.8%", shortLabel: "Uptime", fullLabel: "System Uptime" },
              { value: "24/7", shortLabel: "Support", fullLabel: "Support" },
            ].map((stat, index) => (
              <Card
                key={index}
                className="p-0 py-2 md:p-6 text-center border-0 md:border md:border-border/50 bg-transparent md:bg-card/50 backdrop-blur-none md:backdrop-blur-sm shadow-none md:shadow-sm animate-fade-in min-w-0 rounded-none md:rounded-xl"
                style={{ animationDelay: `${index * 100}ms` }}
              >
                <div className="text-sm sm:text-base md:text-4xl font-bold text-gradient-public mb-0.5 md:mb-2 md:truncate tracking-tighter sm:tracking-normal">{stat.value}</div>
                <div className="text-[10px] sm:text-xs md:text-sm text-muted-foreground break-words md:truncate">
                  <span className="md:hidden">{stat.shortLabel}</span>
                  <span className="hidden md:inline">{stat.fullLabel}</span>
                </div>
              </Card>
            ))}
          </div>
        </section>

        {/* Technology */}
        <section className="container mx-auto px-4 mb-14 sm:mb-16 md:mb-20">
          <div className="max-w-4xl mx-auto text-center mb-8 sm:mb-10 md:mb-12">
            <h2 className="text-4xl font-bold mb-4">Enterprise-Grade Technology</h2>
            <p className="text-xl text-muted-foreground">
              Built on proven LoRa IoT infrastructure with military-grade reliability
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6 md:gap-8 max-w-5xl mx-auto">
            {techHighlights.map((tech, index) => (
              <Card key={index} className="flex flex-col h-full p-5 sm:p-6 md:p-8 border-border bg-card hover:shadow-lg transition-smooth hover:scale-[1.02] md:hover:scale-105 min-w-0">
                <div className="p-3 md:p-4 rounded-xl bg-primary w-fit mb-5 sm:mb-6 shrink-0">
                  <tech.icon className="h-6 w-6 md:h-8 md:w-8 text-primary-foreground" />
                </div>
                <h3 className="text-2xl font-bold mb-3">{tech.title}</h3>
                <p className="text-muted-foreground">{tech.description}</p>
              </Card>
            ))}
          </div>
        </section>

        {/* Contact Form */}
        <section className="container mx-auto px-4">
          <div className="max-w-5xl mx-auto">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-8">
              {/* Contact Info */}
              <Card className="p-5 sm:p-6 md:p-8 border-border bg-card/80 backdrop-blur-sm min-w-0">
                <h2 className="text-3xl font-bold mb-6">Get In Touch</h2>
                <p className="text-muted-foreground mb-8">
                  Ready to transform your city's infrastructure? Contact us for a personalized demo and consultation.
                </p>

                <div className="space-y-4 sm:space-y-6">
                  <div className="flex items-start gap-3.5 sm:gap-4 min-w-0">
                    <div className="p-2 sm:p-2.5 md:p-3 rounded-lg bg-primary/10 shrink-0">
                      <Mail className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="font-semibold mb-1">Email</div>
                      <div className="text-sm text-muted-foreground">contact@smartcity.io</div>
                    </div>
                  </div>

                  <div className="flex items-start gap-3.5 sm:gap-4 min-w-0">
                    <div className="p-2 sm:p-2.5 md:p-3 rounded-lg bg-primary/10 shrink-0">
                      <Phone className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="font-semibold mb-1">Phone</div>
                      <div className="text-sm text-muted-foreground">+1 (555) 123-4567</div>
                    </div>
                  </div>

                  <div className="flex items-start gap-3.5 sm:gap-4 min-w-0">
                    <div className="p-2 sm:p-2.5 md:p-3 rounded-lg bg-primary/10 shrink-0">
                      <MapPin className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="font-semibold mb-1">Headquarters</div>
                      <div className="text-sm text-muted-foreground">
                        123 Smart Street<br />
                        Innovation District<br />
                        Tech City, TC 12345
                      </div>
                    </div>
                  </div>
                </div>
              </Card>

              {/* Request Form */}
              <Card className="p-5 sm:p-6 md:p-8 border-border bg-card min-w-0">
                <h3 className="text-2xl font-bold mb-6">Request a Demo</h3>
                <form onSubmit={handleSubmit} className="space-y-6">
                  <div className="space-y-2">
                    <Label htmlFor="name" className="text-xs sm:text-sm">Full Name</Label>
                    <Input
                      id="name"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      required
                      className="bg-background/50 w-full min-w-0"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="email" className="text-xs sm:text-sm">Email</Label>
                    <Input
                      id="email"
                      type="email"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      required
                      className="bg-background/50 w-full min-w-0"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="organization" className="text-xs sm:text-sm">Organization / City</Label>
                    <Input
                      id="organization"
                      value={formData.organization}
                      onChange={(e) => setFormData({ ...formData, organization: e.target.value })}
                      required
                      className="bg-background/50 w-full min-w-0"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="message" className="text-xs sm:text-sm">Message</Label>
                    <Textarea
                      id="message"
                      value={formData.message}
                      onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                      required
                      rows={4}
                      className="bg-background/50 resize-none w-full min-w-0"
                      placeholder="Tell us about your infrastructure monitoring needs..."
                    />
                  </div>

                  <Button type="submit" className="w-full bg-primary hover:bg-primary/90 shadow-glow">
                    Request Demo
                  </Button>
                  
                  <p className="text-xs text-muted-foreground text-center">
                    Access subject to admin approval. We'll respond within 24 hours.
                  </p>
                </form>
              </Card>
            </div>
          </div>
        </section>
      </div>

      <Footer />
    </div>
  );
};

export default About;