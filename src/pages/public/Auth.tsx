import { useState } from "react";
import { useNavigate } from 'react-router-dom';
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Link } from "react-router-dom";
import { Eye, EyeOff } from "lucide-react";
import { authStorage, startTokenRefreshTimer } from "@/lib/auth";
import { BASE_URL } from "@/helper/base_url";
import logo from "@/assets/logo.png";
import heroBg from "@/assets/home-daylight-bg.jpg";

const Auth = () => {
  const { toast } = useToast();
  const navigate = useNavigate();
  const [isLogin, setIsLogin] = useState(true);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [isForgotPassword, setIsForgotPassword] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [formData, setFormData] = useState({
    email: "", password: "", fullName: "",
  });

  // ── Login / Signup ─────────────────────────────────────────────────────────
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (isLogin) {
        const res = await fetch(`${BASE_URL}/users/login`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: formData.email, password: formData.password }),
        });

        if (!res.ok) {
          const err = await res.json();
          throw new Error(err.detail || "Login failed");
        }

        const data = await res.json();
        authStorage.setSession(data.access_token, data.refresh_token, data.expires_in);
        startTokenRefreshTimer();

        toast({ title: "Login Successful", description: "Welcome back!" });
        navigate("/dashboard");

      } else {
        const res = await fetch(`${BASE_URL}/users/signup`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email: formData.email,
            password: formData.password,
            fullname: formData.fullName,
          }),
        });

        if (!res.ok) {
          const err = await res.json();
          throw new Error(err.detail || "Registration failed");
        }

        toast({
          title: "Registration Successful",
          description: "Account created. Please check your email to verify your account before logging in.",
        });
        setIsLogin(true);
      }
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  // ── Forgot Password ────────────────────────────────────────────────────────
  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch(`${BASE_URL}/users/password-reset`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'forgot', email: forgotEmail }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.detail || 'Request failed');
      }
      toast({
        title: 'Check Your Email',
        description: 'If an account exists, a reset link has been sent.',
      });
      setIsForgotPassword(false);
      setForgotEmail('');
      setIsLogin(true);
    } catch (err: any) {
      toast({ title: 'Error', description: err.message, variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-screen flex items-center justify-center p-5 sm:p-10 relative overflow-x-hidden overflow-y-auto bg-[#e0f2fe] dark:bg-[#0B1215] text-[#0e2238] dark:text-slate-100 box-border">
      {/* Daylight Smart City Background Image */}
      <div 
        className="fixed inset-0 bg-cover bg-[center_bottom] bg-no-repeat pointer-events-none z-0" 
        style={{
          backgroundImage: `url(${heroBg})`,
        }}
      />
      <div className="fixed inset-0 bg-gradient-to-b from-[#e0f2fe]/40 via-[#f0f9ff]/50 to-white/75 dark:from-[#0B1215]/80 dark:via-[#0B1215]/85 dark:to-[#0B1215]/95 pointer-events-none z-[1]" />

      {/* Gentle Bottom Wave Divider */}
      <div className="fixed bottom-0 left-0 right-0 overflow-hidden leading-none z-[2] pointer-events-none">
        <svg 
          viewBox="0 0 1440 90" 
          fill="none" 
          xmlns="http://www.w3.org/2000/svg" 
          className="w-full h-12 sm:h-16 md:h-20 text-white dark:text-[#0B1215] preserve-3d" 
          preserveAspectRatio="none"
        >
          <path 
            d="M0,45 C320,80 520,20 820,50 C1100,80 1320,30 1440,55 L1440,90 L0,90 Z" 
            fill="rgba(255,255,255,0.4)" 
            className="dark:fill-[rgba(45,212,191,0.06)]"
          />
          <path 
            d="M0,60 C280,30 580,75 920,40 C1180,10 1360,60 1440,50 L1440,90 L0,90 Z" 
            fill="currentColor" 
          />
        </svg>
      </div>

      <Card className="relative z-10 w-full max-w-[440px] m-auto rounded-3xl border border-[#e0f2fe]/95 dark:border-[#2DD4BF]/20 bg-white/95 dark:bg-[#14272B]/95 backdrop-blur-xl shadow-[0_20px_45px_-10px_rgba(0,30,60,0.12),0_4px_16px_rgba(0,0,0,0.04)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_24px_60px_-8px_rgba(0,0,0,0.75)] p-0 overflow-hidden animate-in fade-in zoom-in-95 duration-300">
        <div className="p-7 sm:p-9 flex flex-col gap-5 w-full box-border">

          {/* Logo & Branding */}
          <div className="flex items-center justify-center mb-1 w-full">
            <Link to="/" className="flex items-center gap-3 no-underline cursor-pointer transition-transform duration-200 hover:scale-[1.03]">
              <img src={logo} alt="Smart City Logo" className="h-12 w-12 object-contain drop-shadow-[0_2px_8px_rgba(0,167,157,0.25)] shrink-0" />
              <div className="flex flex-col">
                <span className="text-[1.45rem] font-extrabold tracking-tight text-[#0e2238] dark:text-white leading-tight">Smart City</span>
                <span className="text-xs font-semibold text-[#00A88F] dark:text-[#2DD4BF] tracking-wide leading-tight">Look • Monitor • Transform</span>
              </div>
            </Link>
          </div>

          {/* ── Forgot Password Form ── */}
          {isForgotPassword ? (
            <form onSubmit={handleForgotPassword} className="flex flex-col gap-4 w-full">
              <div className="text-center mb-1">
                <h2 className="text-2xl font-extrabold text-[#0e2238] dark:text-white mb-1.5 tracking-tight">Reset Password</h2>
                <p className="text-sm text-slate-600 dark:text-slate-300 m-0 leading-normal">
                  Enter your email and we'll send you a reset link.
                </p>
              </div>

              <div className="flex flex-col gap-1.5 text-left w-full">
                <Label htmlFor="forgotEmail" className="text-[0.85rem] font-semibold text-[#0e2238] dark:text-slate-200 tracking-wide">Email</Label>
                <Input
                  id="forgotEmail"
                  type="email"
                  value={forgotEmail}
                  onChange={(e) => setForgotEmail(e.target.value)}
                  required
                  placeholder="admin@city.gov"
                  className="w-full !h-[2.85rem] px-[0.95rem] py-2 text-[0.925rem] bg-white dark:bg-[#0F172A] border-[1.5px] border-slate-300 dark:border-slate-700 rounded-xl text-[#0e2238] dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 [caret-color:#00A79D] dark:[caret-color:#2DD4BF] shadow-inner transition-all focus:bg-white dark:focus:bg-[#0F172A] focus:border-[#00A79D] dark:focus:border-[#2DD4BF] focus:ring-[3.5px] focus:ring-[#00A79D]/20 dark:focus:ring-[#2DD4BF]/20 focus-visible:outline-none"
                />
              </div>

              <Button
                type="submit"
                className="w-full !h-[2.85rem] rounded-xl bg-gradient-to-r from-[#0E7390] to-[#00A88F] hover:from-[#0c627b] hover:to-[#008f86] text-white text-[0.95rem] font-bold tracking-wide border-0 cursor-pointer shadow-[0_8px_18px_-4px_rgba(0,168,143,0.35),0_2px_6px_rgba(14,115,144,0.2)] hover:shadow-[0_12px_24px_-4px_rgba(0,168,143,0.45),0_4px_10px_rgba(14,115,144,0.25)] hover:-translate-y-0.5 transition-all mt-1.5"
                disabled={loading}
              >
                {loading ? 'Sending...' : 'Send Reset Link'}
              </Button>

              <div className="text-center mt-2">
                <button
                  type="button"
                  onClick={() => { setIsForgotPassword(false); setForgotEmail(''); }}
                  className="text-sm text-[#00A88F] dark:text-[#2DD4BF] hover:text-[#008f86] dark:hover:text-[#14B8A6] font-semibold bg-transparent border-0 cursor-pointer hover:underline transition-colors"
                >
                  ← Back to Login
                </button>
              </div>
            </form>

          ) : (

            // ── Login / Signup Form ──
            <>
              <div className="text-center mb-1">
                <h2 className="text-2xl font-extrabold text-[#0e2238] dark:text-white mb-1.5 tracking-tight">
                  {isLogin ? "Sign In" : "Create Account"}
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-300 m-0 leading-normal">
                  {isLogin 
                    ? "Enter your credentials to access your dashboard"
                    : "Register for Smart City infrastructure access"
                  }
                </p>
              </div>

              <form onSubmit={handleSubmit} className="flex flex-col gap-4 w-full">
                {!isLogin && (
                  <div className="flex flex-col gap-1.5 text-left w-full">
                    <Label htmlFor="fullName" className="text-[0.85rem] font-semibold text-[#0e2238] dark:text-slate-200 tracking-wide">Full Name</Label>
                    <Input
                      id="fullName"
                      type="text"
                      value={formData.fullName}
                      onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                      required
                      className="w-full !h-[2.85rem] px-[0.95rem] py-2 text-[0.925rem] bg-white dark:bg-[#0F172A] border-[1.5px] border-slate-300 dark:border-slate-700 rounded-xl text-[#0e2238] dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 [caret-color:#00A79D] dark:[caret-color:#2DD4BF] shadow-inner transition-all focus:bg-white dark:focus:bg-[#0F172A] focus:border-[#00A79D] dark:focus:border-[#2DD4BF] focus:ring-[3.5px] focus:ring-[#00A79D]/20 dark:focus:ring-[#2DD4BF]/20 focus-visible:outline-none"
                      placeholder="John Doe"
                    />
                  </div>
                )}

                <div className="flex flex-col gap-1.5 text-left w-full">
                  <Label htmlFor="email" className="text-[0.85rem] font-semibold text-[#0e2238] dark:text-slate-200 tracking-wide">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    required
                    className="w-full !h-[2.85rem] px-[0.95rem] py-2 text-[0.925rem] bg-white dark:bg-[#0F172A] border-[1.5px] border-slate-300 dark:border-slate-700 rounded-xl text-[#0e2238] dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 [caret-color:#00A79D] dark:[caret-color:#2DD4BF] shadow-inner transition-all focus:bg-white dark:focus:bg-[#0F172A] focus:border-[#00A79D] dark:focus:border-[#2DD4BF] focus:ring-[3.5px] focus:ring-[#00A79D]/20 dark:focus:ring-[#2DD4BF]/20 focus-visible:outline-none"
                    placeholder="admin@city.gov"
                  />
                </div>

                <div className="flex flex-col gap-1.5 text-left w-full">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="password" className="text-[0.85rem] font-semibold text-[#0e2238] dark:text-slate-200 tracking-wide">Password</Label>
                    {isLogin && (
                      <button
                        type="button"
                        className="text-[0.8rem] font-semibold text-[#00A88F] dark:text-[#2DD4BF] hover:text-[#008f86] dark:hover:text-[#14B8A6] hover:underline bg-transparent border-none p-0 cursor-pointer transition-colors"
                        onClick={() => setIsForgotPassword(true)}
                      >
                        Forgot password?
                      </button>
                    )}
                  </div>
                  <div className="relative w-full">
                    <Input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      value={formData.password}
                      onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                      required
                      className="w-full !h-[2.85rem] pl-[0.95rem] pr-11 py-2 text-[0.925rem] bg-white dark:bg-[#0F172A] border-[1.5px] border-slate-300 dark:border-slate-700 rounded-xl text-[#0e2238] dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 [caret-color:#00A79D] dark:[caret-color:#2DD4BF] shadow-inner transition-all focus:bg-white dark:focus:bg-[#0F172A] focus:border-[#00A79D] dark:focus:border-[#2DD4BF] focus:ring-[3.5px] focus:ring-[#00A79D]/20 dark:focus:ring-[#2DD4BF]/20 focus-visible:outline-none"
                      placeholder="••••••••"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 bg-transparent hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#00A79D] cursor-pointer"
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      title={showPassword ? "Hide password" : "Show password"}
                    >
                      {showPassword ? (
                        <EyeOff className="w-4 h-4 text-slate-500 dark:text-slate-300 hover:text-[#00A79D] dark:hover:text-[#2DD4BF] transition-colors" />
                      ) : (
                        <Eye className="w-4 h-4 text-slate-500 dark:text-slate-300 hover:text-[#00A79D] dark:hover:text-[#2DD4BF] transition-colors" />
                      )}
                    </button>
                  </div>
                </div>

                {!isLogin && (
                  <p className="text-[0.76rem] text-slate-500 dark:text-slate-400 leading-tight text-center bg-slate-100/70 dark:bg-slate-800/60 py-2 px-3 rounded-lg border border-dashed border-slate-300 dark:border-slate-700 -mt-1 mb-0.5">
                    Access subject to admin approval. Role-based permissions will be assigned based on your organization.
                  </p>
                )}

                <Button
                  type="submit"
                  className="w-full !h-[2.85rem] rounded-xl bg-gradient-to-r from-[#0E7390] to-[#00A88F] hover:from-[#0c627b] hover:to-[#008f86] text-white text-[0.95rem] font-bold tracking-wide border-0 cursor-pointer shadow-[0_8px_18px_-4px_rgba(0,168,143,0.35),0_2px_6px_rgba(14,115,144,0.2)] hover:shadow-[0_12px_24px_-4px_rgba(0,168,143,0.45),0_4px_10px_rgba(14,115,144,0.25)] hover:-translate-y-0.5 transition-all mt-1.5"
                  disabled={loading}
                >
                  {loading ? (isLogin ? 'Logging in...' : 'Registering...') : (isLogin ? 'Login' : 'Register')}
                </Button>
              </form>

              {/* Toggle Login / Register */}
              <div className="flex items-center justify-center gap-1.5 text-sm pt-2 border-t border-slate-100 dark:border-slate-700/60">
                <span className="text-slate-500 dark:text-slate-400">
                  {isLogin ? "Need an account? " : "Already have an account? "}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setIsLogin(!isLogin);
                    setShowPassword(false);
                  }}
                  className="text-[#00A88F] dark:text-[#2DD4BF] hover:text-[#008f86] dark:hover:text-[#14B8A6] font-bold bg-transparent border-0 p-0 cursor-pointer hover:underline transition-colors"
                >
                  {isLogin ? "Register Here" : "Login Here"}
                </button>
              </div>
            </>
          )}

          {/* Back to Home — always visible */}
          <div className="flex justify-center pt-2 border-t border-slate-100 dark:border-slate-700/60 -mt-1">
            <Link to="/" className="text-xs text-slate-500 dark:text-slate-400 hover:text-[#00A88F] dark:hover:text-[#2DD4BF] hover:-translate-x-0.5 no-underline transition-all inline-flex items-center gap-1.5 font-medium">
              ← Back to Home
            </Link>
          </div>

        </div>
      </Card>
    </div>
  );
};

export default Auth;
