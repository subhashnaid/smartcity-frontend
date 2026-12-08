import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import Navigation from "@/components/LandingNav";
import Footer from "@/components/Footer";
import { useToast } from "@/hooks/use-toast";
import { Network, Shield, Zap, Globe, Mail, Phone, MapPin, Clock, Building2, User, CheckCircle2, Info } from "lucide-react";

const About = () => {
  const { toast } = useToast();
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    role: "",
    organization: "",
    message: "",
    consent: false,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  const validate = () => {
    const errs: Record<string, string> = {};
    if (!formData.name.trim()) errs.name = "Full name is required";
    if (!formData.email.trim()) {
      errs.email = "Email is required";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      errs.email = "Please enter a valid official email address";
    }
    if (!formData.phone.trim()) {
      errs.phone = "Phone number is required";
    } else if (!/^\+?[0-9\s\-()]{7,15}$/.test(formData.phone)) {
      errs.phone = "Please enter a valid phone number";
    }
    if (!formData.organization.trim()) errs.organization = "Organization / City name is required";
    if (!formData.message.trim()) errs.message = "Please describe your project scope";
    if (!formData.consent) errs.consent = "You must agree before submitting";

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setSubmitting(true);
    setTimeout(() => {
      setSubmitting(false);
      toast({
        title: "Demo Request Submitted",
        description: "Our municipal IoT engineering team will contact you within 24 hours.",
      });
      setFormData({
        name: "",
        email: "",
        phone: "",
        role: "",
        organization: "",
        message: "",
        consent: false,
      });
      setErrors({});
    }, 600);
  };

  const techHighlights = [
    {
      icon: Network,
      title: "LoRaWAN & Ultrasonic Telemetry",
      description:
        "Low-cost ultrasonic reservoir, drain, sewerage, and bin sensors communicating over long-range LoRaWAN gateways.",
    },
    {
      icon: Shield,
      title: "AMRUT 2.0 Water Governance",
      description:
        "Automated 135 LPCD service-level measurement and locality-level repeated-complaint health-risk detection.",
    },
    {
      icon: Zap,
      title: "Real-Time WebSocket & Time-Series Pipeline",
      description:
        "FastAPI, PostgreSQL, and InfluxDB power live status updates, automated hourly KPI jobs, and instant risk alerts.",
    },
    {
      icon: Globe,
      title: "64-Ward Replicable Architecture",
      description:
        "Configured for Mangalagiri–Tadepalli Municipal Corporation (MTMC) and easily replicable across any Indian ULB.",
    },
  ];

  return (
    <div className="min-h-screen bg-background relative overflow-hidden">
      <Navigation />

      <div className="pt-28 pb-20 relative z-10">
        {/* Mission */}
        <section className="container mx-auto px-4 mb-12 md:mb-16 max-w-5xl">
          <div className="text-center space-y-4 animate-fade-in-up">
            <h1 className="text-4xl md:text-5xl font-black text-slate-900 dark:text-slate-100 tracking-tight">
              Unified <span className="text-[#0E7390] dark:text-[#2DD4BF]">Smart City &amp; Utility</span>
            </h1>
            <p className="text-base md:text-lg text-slate-600 dark:text-slate-300 max-w-2xl mx-auto leading-relaxed">
              Integrating real-time urban IoT monitoring, AMRUT 2.0 water governance, and multi-year utility planning for Mangalagiri–Tadepalli Municipal Corporation.
            </p>
          </div>
        </section>

        {/* Stats */}
        <section className="container mx-auto px-4 mb-16 max-w-5xl">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { value: "64 Wards", label: "MTMC Coverage" },
              { value: "16 Reservoirs", label: "Live Tank Telemetry" },
              { value: "135 LPCD", label: "Service-Level Norm" },
              { value: "24/7", label: "Automated Risk Alerts" },
            ].map((stat, index) => (
              <Card
                key={index}
                className="p-5 text-center border border-slate-200 dark:border-slate-800 bg-card rounded-xl shadow-xs"
              >
                <div className="text-2xl md:text-3xl font-extrabold text-[#0E7390] dark:text-[#2DD4BF] mb-1">
                  {stat.value}
                </div>
                <div className="text-xs uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400">
                  {stat.label}
                </div>
              </Card>
            ))}
          </div>
        </section>

        {/* Technology */}
        <section className="container mx-auto px-4 mb-16 max-w-5xl">
          <div className="text-center mb-10">
            <h2 className="text-2xl md:text-3xl font-bold text-slate-900 dark:text-slate-100 mb-2">
              Enterprise-Grade Technology
            </h2>
            <p className="text-sm md:text-base text-slate-600 dark:text-slate-400">
              Built on proven LoRa IoT infrastructure with industrial reliability
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {techHighlights.map((tech, index) => (
              <Card
                key={index}
                className="p-6 border border-slate-200 dark:border-slate-800 bg-card rounded-xl shadow-xs hover:border-[#0E7390]/50 dark:hover:border-[#2DD4BF]/50 transition-colors"
              >
                <div className="p-3 rounded-lg bg-[#0E7390]/10 text-[#0E7390] dark:bg-[#2DD4BF]/15 dark:text-[#2DD4BF] w-fit mb-4">
                  <tech.icon className="h-6 w-6 stroke-[2]" />
                </div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100 mb-2">
                  {tech.title}
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  {tech.description}
                </p>
              </Card>
            ))}
          </div>
        </section>

        {/* Contact & Demo Form */}
        <section className="container mx-auto px-4 max-w-5xl" id="demo">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            
            {/* Left Card: Verified Contact Information & Office Details */}
            <Card className="lg:col-span-5 p-6 md:p-8 border border-slate-200 dark:border-slate-800 bg-card rounded-xl shadow-xs space-y-6">
              <div>
                <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100 mb-2">
                  Get In Touch
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  Ready to optimize your urban water, parking, waste, and drainage management? Contact our solutions engineering team.
                </p>
              </div>

              <div className="space-y-4 pt-2">
                <div className="flex items-start gap-3.5">
                  <div className="p-2.5 rounded-lg bg-[#0E7390]/10 text-[#0E7390] dark:bg-[#2DD4BF]/15 dark:text-[#2DD4BF] shrink-0 mt-0.5">
                    <Mail className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400">Email</div>
                    <a
                      href="mailto:info@appletoninnovations.com"
                      className="text-sm font-medium text-slate-900 dark:text-slate-200 hover:text-[#0E7390] dark:hover:text-[#2DD4BF] transition-colors break-all"
                    >
                      info@appletoninnovations.com
                    </a>
                  </div>
                </div>

                <div className="flex items-start gap-3.5">
                  <div className="p-2.5 rounded-lg bg-[#0E7390]/10 text-[#0E7390] dark:bg-[#2DD4BF]/15 dark:text-[#2DD4BF] shrink-0 mt-0.5">
                    <Phone className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400">Phone</div>
                    <a
                      href="tel:+916301865670"
                      className="text-sm font-medium text-slate-900 dark:text-slate-200 hover:text-[#0E7390] dark:hover:text-[#2DD4BF] transition-colors"
                    >
                      +91 63018 65670
                    </a>
                  </div>
                </div>

                <div className="flex items-start gap-3.5">
                  <div className="p-2.5 rounded-lg bg-[#0E7390]/10 text-[#0E7390] dark:bg-[#2DD4BF]/15 dark:text-[#2DD4BF] shrink-0 mt-0.5">
                    <MapPin className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400">Headquarters</div>
                    <div className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed mt-0.5">
                      D.No.43-7-30, Opposite Haritha Apartments, Near Sri Siddi Enclave, Railway New Colony, Visakhapatnam, Andhra Pradesh 530016
                    </div>
                  </div>
                </div>

                <div className="flex items-start gap-3.5 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <div className="p-2.5 rounded-lg bg-[#0E7390]/10 text-[#0E7390] dark:bg-[#2DD4BF]/15 dark:text-[#2DD4BF] shrink-0 mt-0.5">
                    <Clock className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400">Office Hours</div>
                    <div className="text-sm text-slate-700 dark:text-slate-300 leading-snug">
                      Monday – Friday: 9:00 AM – 6:00 PM IST
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                      Municipal emergency operations: 24/7 telemetric monitoring
                    </div>
                  </div>
                </div>
              </div>
            </Card>

            {/* Right Card: Demo Request Form */}
            <Card className="lg:col-span-7 p-6 md:p-8 border border-slate-200 dark:border-slate-800 bg-card rounded-xl shadow-xs">
              <div className="mb-6">
                <h3 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
                  Request a Demo
                </h3>
                <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
                  Experience live IoT telemetry and multi-system control tailored to your municipality.
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Full Name */}
                  <div className="space-y-1.5">
                    <Label htmlFor="name" className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Full Name <span className="text-destructive">*</span>
                    </Label>
                    <Input
                      id="name"
                      placeholder="e.g. Ramesh Kumar"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      className="border-slate-300 dark:border-slate-600 focus:border-[#0E7390] dark:focus:border-[#2DD4BF]"
                    />
                    {errors.name && <p className="text-xs text-destructive">{errors.name}</p>}
                  </div>

                  {/* Official Email */}
                  <div className="space-y-1.5">
                    <Label htmlFor="email" className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Official Email <span className="text-destructive">*</span>
                    </Label>
                    <Input
                      id="email"
                      type="email"
                      placeholder="name@organization.gov.in"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      className="border-slate-300 dark:border-slate-600 focus:border-[#0E7390] dark:focus:border-[#2DD4BF]"
                    />
                    {errors.email && <p className="text-xs text-destructive">{errors.email}</p>}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Phone */}
                  <div className="space-y-1.5">
                    <Label htmlFor="phone" className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Phone Number <span className="text-destructive">*</span>
                    </Label>
                    <Input
                      id="phone"
                      type="tel"
                      placeholder="+91 98765 43210"
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      className="border-slate-300 dark:border-slate-600 focus:border-[#0E7390] dark:focus:border-[#2DD4BF]"
                    />
                    {errors.phone && <p className="text-xs text-destructive">{errors.phone}</p>}
                  </div>

                  {/* Role / Designation */}
                  <div className="space-y-1.5">
                    <Label htmlFor="role" className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Role / Designation
                    </Label>
                    <Input
                      id="role"
                      placeholder="e.g. Municipal Commissioner, Engineer"
                      value={formData.role}
                      onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                      className="border-slate-300 dark:border-slate-600 focus:border-[#0E7390] dark:focus:border-[#2DD4BF]"
                    />
                  </div>
                </div>

                {/* Organization / City */}
                <div className="space-y-1.5">
                  <Label htmlFor="organization" className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Organization / Municipal Corporation <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="organization"
                    placeholder="e.g. MTMC Mangalagiri-Tadepalli / Smart City SPV"
                    value={formData.organization}
                    onChange={(e) => setFormData({ ...formData, organization: e.target.value })}
                    className="border-slate-300 dark:border-slate-600 focus:border-[#0E7390] dark:focus:border-[#2DD4BF]"
                  />
                  {errors.organization && <p className="text-xs text-destructive">{errors.organization}</p>}
                </div>

                {/* Scope / Message */}
                <div className="space-y-1.5">
                  <Label htmlFor="message" className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Deployment Scope & Requirements <span className="text-destructive">*</span>
                  </Label>
                  <Textarea
                    id="message"
                    rows={3}
                    placeholder="Describe your monitoring requirements (e.g., number of water tanks, smart parking bays, drainage sensors)..."
                    value={formData.message}
                    onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                    className="border-slate-300 dark:border-slate-600 focus:border-[#0E7390] dark:focus:border-[#2DD4BF] resize-none"
                  />
                  {errors.message && <p className="text-xs text-destructive">{errors.message}</p>}
                </div>

                {/* Consent Checkbox */}
                <div className="pt-1">
                  <div className="flex items-start space-x-2">
                    <Checkbox
                      id="consent"
                      checked={formData.consent}
                      onCheckedChange={(checked) => setFormData({ ...formData, consent: Boolean(checked) })}
                      className="mt-0.5 border-slate-400"
                    />
                    <label
                      htmlFor="consent"
                      className="text-xs text-slate-600 dark:text-slate-400 leading-tight cursor-pointer"
                    >
                      I agree to the processing of my contact information in accordance with the municipal platform{" "}
                      <span className="text-[#0E7390] dark:text-[#2DD4BF] underline font-medium">Privacy Policy</span>.
                    </label>
                  </div>
                  {errors.consent && <p className="text-xs text-destructive mt-1">{errors.consent}</p>}
                </div>

                {/* Approval Note ABOVE Submit Button */}
                <div className="flex items-center gap-2 p-3 rounded-lg bg-sky-50 dark:bg-sky-950/40 border border-sky-200/60 dark:border-sky-800/40 text-sky-900 dark:text-sky-200 text-xs">
                  <Info className="h-4 w-4 shrink-0 text-[#0E7390] dark:text-[#2DD4BF]" />
                  <span>
                    <strong>Access Note:</strong> Access subject to admin approval. Our team will review credentials and activate access within 24 hours.
                  </span>
                </div>

                {/* Primary Submit Button */}
                <Button
                  type="submit"
                  disabled={submitting}
                  className="w-full bg-[#0E7390] hover:bg-[#0c627b] dark:bg-[#14B8A6] dark:hover:bg-[#0d9488] text-white dark:text-slate-950 font-bold h-11 text-sm rounded-lg shadow-sm transition-all"
                >
                  {submitting ? "Submitting Request..." : "Request a Demo"}
                </Button>
              </form>
            </Card>

          </div>
        </section>
      </div>

      <Footer />
    </div>
  );
};

export default About;
