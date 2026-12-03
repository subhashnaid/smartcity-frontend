import { useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Menu } from "lucide-react";
import { authStorage } from "@/lib/auth";
import { Sheet, SheetContent, SheetTrigger, SheetClose } from "@/components/ui/sheet";
import logo from "@/assets/logo.png";

const Navigation = () => {
  const location = useLocation();
  const isLoggedIn = authStorage.isLoggedIn();
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    handleScroll();
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const links = [
    { href: "/", label: "Home" },
    { href: "/features", label: "Features" },
    { href: "/about", label: "About" },
  ];

  const isHome = location.pathname === "/";

  return (
    <nav
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        isHome
          ? isScrolled
            ? "border-b border-sky-100/80 bg-white/90 backdrop-blur-md shadow-sm py-0"
            : "border-b border-transparent bg-transparent py-2.5"
          : "border-b border-border bg-card/95 backdrop-blur-md shadow-sm py-0"
      }`}
    >
      <div className="container mx-auto px-4">
        <div className="flex h-16 items-center justify-between">
          <div className="flex items-center gap-2">
            {/* Mobile Navigation */}
            <div className="md:hidden flex items-center">
              <Sheet>
                <SheetTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className={`h-9 w-9 -ml-2 mr-1 ${
                      isHome ? "text-slate-800 hover:bg-white/60" : "text-foreground hover:bg-muted"
                    }`}
                  >
                    <Menu className="h-5 w-5" />
                  </Button>
                </SheetTrigger>
                <SheetContent
                  side="left"
                  className="w-[240px] sm:w-[300px] flex flex-col pt-12 bg-white text-slate-800 border-r border-slate-200 shadow-2xl"
                >
                  <div className="flex flex-col h-full space-y-6 mt-3">
                    <div className="space-y-2">
                      <h2 className="text-xs uppercase tracking-wider font-semibold text-slate-400 px-3">
                        Navigation
                      </h2>
                      <nav className="space-y-1 px-2">
                        {links.map((link) => {
                          const isActive = location.pathname === link.href;
                          return (
                            <SheetClose asChild key={link.href}>
                              <Link
                                to={link.href}
                                className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors duration-200 ${
                                  isActive
                                    ? "bg-[#0E7390] text-white shadow-sm"
                                    : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                                }`}
                              >
                                <span>{link.label}</span>
                              </Link>
                            </SheetClose>
                          );
                        })}
                      </nav>
                    </div>
                  </div>
                </SheetContent>
              </Sheet>
            </div>

            <Link to="/" className="flex items-center gap-2 sm:gap-3 group min-w-0">
              <img
                src={logo}
                alt="Smart City Logo"
                className="h-11 w-11 sm:h-12 sm:w-12 object-contain shrink-0 drop-shadow-[0_4px_10px_rgba(8,183,194,0.3)] transition-transform duration-200 group-hover:scale-105"
              />

              <div className="flex flex-col justify-center min-w-0">
                <span
                  className={`text-base sm:text-lg font-extrabold leading-tight tracking-tight truncate ${
                    isHome ? "text-[#0e2238]" : "text-foreground"
                  }`}
                >
                  Smart City
                </span>
                <span
                  className={`text-[11px] truncate tracking-tight ${
                    isHome ? "text-slate-700 font-semibold" : "text-muted-foreground"
                  }`}
                >
                  Look • Monitor • Transform
                </span>
              </div>
            </Link>
          </div>

          <div className="hidden md:flex items-center gap-8">
            {links.map((link) => {
              const isActive = location.pathname === link.href;
              return (
                <Link
                  key={link.href}
                  to={link.href}
                  className={`relative text-sm sm:text-base font-semibold transition-colors duration-200 py-1 ${
                    isHome
                      ? isActive
                        ? "text-[#00A88F]"
                        : "text-[#1e293b] hover:text-[#00A88F]"
                      : isActive
                      ? "text-primary font-semibold"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {link.label}
                  {isHome && isActive && (
                    <span className="absolute -bottom-1.5 left-0 right-0 h-[3px] bg-[#00A88F] rounded-full" />
                  )}
                </Link>
              );
            })}
          </div>

          <div className="flex items-center gap-3">
            <Link
              to="/auth"
              className={`text-sm font-semibold px-3 py-1.5 transition-colors ${
                isHome ? "text-[#0e2238] hover:text-[#00A88F]" : "text-foreground hover:text-primary"
              }`}
            >
              Login
            </Link>
            <Link to="/dashboard">
              <Button
                size="sm"
                className="rounded-full px-5 py-2 bg-[#0E7390] hover:bg-[#0c627b] dark:bg-[#14B8A6] dark:hover:bg-[#0d9488] text-white dark:text-slate-950 shadow-sm font-semibold border-0 transition-all text-sm"
              >
                Dashboard
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navigation;
