import { Linkedin, Youtube } from "lucide-react";
import { Link } from "react-router-dom";
import logo from "@/assets/logo.png";

const Footer = () => {
  return (
    <footer className="bg-slate-950 text-slate-300 border-t border-slate-800/80">
      <div className="container mx-auto px-4 py-14 max-w-6xl">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-10 lg:gap-12">
          {/* Brand & Mission */}
          <div className="space-y-4">
            <Link to="/" className="flex items-center gap-3">
              <img src={logo} alt="Smart Grid Logo" className="h-10 w-10 object-contain shrink-0" />
              <span className="text-white font-bold text-lg tracking-tight">Smart Grid</span>
            </Link>
            <p className="text-sm text-slate-400 leading-relaxed">
              Smart Grid LoRa IoT Platform — Intelligent monitoring, real-time analytics, and municipal infrastructure management.
            </p>
            <div className="flex items-center gap-4 pt-1">
              <a
                href="https://linkedin.com"
                target="_blank"
                rel="noreferrer"
                aria-label="LinkedIn"
                className="text-slate-400 hover:text-white transition-colors"
              >
                <Linkedin className="h-4 w-4" />
              </a>
              {/* X (formerly Twitter) Icon */}
              <a
                href="https://x.com"
                target="_blank"
                rel="noreferrer"
                aria-label="X (formerly Twitter)"
                className="text-slate-400 hover:text-white transition-colors"
              >
                <svg className="h-3.5 w-3.5 fill-current" viewBox="0 0 24 24">
                  <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                </svg>
              </a>
              <a
                href="https://youtube.com"
                target="_blank"
                rel="noreferrer"
                aria-label="YouTube"
                className="text-slate-400 hover:text-white transition-colors"
              >
                <Youtube className="h-4 w-4" />
              </a>
            </div>
          </div>

          {/* Platform Navigation */}
          <div>
            <h3 className="text-white font-semibold text-sm uppercase tracking-wider mb-4">Navigation</h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link to="/" className="text-slate-200 hover:text-cyan-400 font-medium transition-all duration-200 inline-block hover:translate-x-0.5">Home</Link>
              </li>
              <li>
                <Link to="/features" className="text-slate-200 hover:text-cyan-400 font-medium transition-all duration-200 inline-block hover:translate-x-0.5">Features</Link>
              </li>
              <li>
                <Link to="/about" className="text-slate-200 hover:text-cyan-400 font-medium transition-all duration-200 inline-block hover:translate-x-0.5">About & Request Demo</Link>
              </li>
              <li>
                <Link to="/auth" className="text-slate-200 hover:text-cyan-400 font-medium transition-all duration-200 inline-block hover:translate-x-0.5">Login / Access</Link>
              </li>
              <li>
                <Link to="/dashboard" className="text-slate-200 hover:text-cyan-400 font-medium transition-all duration-200 inline-block hover:translate-x-0.5">IoT Dashboard</Link>
              </li>
            </ul>
          </div>

          {/* Verified Contact Details */}
          <div>
            <h3 className="text-white font-semibold text-sm uppercase tracking-wider mb-4">Contact & Headquarters</h3>
            <ul className="space-y-3 text-sm text-slate-400">
              <li className="flex items-center gap-2">
                <span className="text-slate-500 text-xs font-medium">Email:</span>
                <a href="mailto:info@appletoninnovations.com" className="hover:text-white text-slate-300 transition-colors">
                  info@appletoninnovations.com
                </a>
              </li>
              <li className="flex items-center gap-2">
                <span className="text-slate-500 text-xs font-medium">Phone:</span>
                <a href="tel:+916301865670" className="hover:text-white text-slate-300 transition-colors">
                  +91 63018 65670
                </a>
              </li>
              <li className="leading-relaxed pt-1 text-xs text-slate-400">
                <span className="text-slate-500 font-medium block mb-1">Office:</span>
                D.No.43-7-30, Opposite Haritha Apartments, Near Sri Siddi Enclave, Railway New Colony, Visakhapatnam, Andhra Pradesh 530016
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="border-t border-slate-800/80 mt-10 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-xs text-slate-500">© 2026 Smart Grid. All rights reserved.</p>
          <div className="flex items-center gap-6">
            <Link to="/about" className="text-xs text-slate-500 hover:text-slate-300 transition-colors">Privacy Policy</Link>
            <Link to="/about" className="text-xs text-slate-500 hover:text-slate-300 transition-colors">Terms of Service</Link>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
