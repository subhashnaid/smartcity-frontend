import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Eye, EyeOff, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Link } from 'react-router-dom';
import { TANKS_BASE_URL } from '@/helper/base_url';
import logo from '@/assets/logo.png';
import heroBg from '@/assets/home-daylight-bg.jpg';

const ResetPassword = () => {
  const { toast } = useToast();
  const navigate = useNavigate();
  const [token, setToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [tokenError, setTokenError] = useState(false);

  // ── Extract token from URL on mount ───────────────────────────────────────
  useEffect(() => {
    const hash = window.location.hash;
    const params = new URLSearchParams(hash.replace('#', ''));
    const accessToken = params.get('access_token');
    const type = params.get('type');

    if (accessToken && type === 'recovery') {
      setToken(accessToken);
    } else {
      setTokenError(true);
    }
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (newPassword !== confirmPassword) {
      toast({ title: 'Error', description: 'Passwords do not match.', variant: 'destructive' });
      return;
    }

    if (newPassword.length < 6) {
      toast({ title: 'Error', description: 'Password must be at least 6 characters.', variant: 'destructive' });
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`${TANKS_BASE_URL}/users/password-reset`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'reset', token, new_password: newPassword }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.detail || 'Reset failed');
      }

      toast({
        title: 'Password Reset Successful',
        description: 'You can now log in with your new password.',
      });
      navigate('/auth');

    } catch (err: any) {
      toast({ title: 'Reset Failed', description: err.message, variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#e0f2fe] flex items-center justify-center p-4 relative overflow-hidden">
      {/* Daylight background layer */}
      <div 
        className="fixed inset-0 pointer-events-none z-0"
        style={{
          backgroundImage: `url(${heroBg})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center bottom',
          backgroundRepeat: 'no-repeat',
        }}
      />
      <div className="fixed inset-0 bg-gradient-to-b from-sky-100/40 via-sky-50/50 to-white/75 pointer-events-none z-[1]" />

      <Card className="w-full max-w-md relative border border-sky-100/90 bg-white/95 backdrop-blur-xl shadow-2xl rounded-3xl z-10">
        <div className="p-8 space-y-6">

          {/* Logo */}
          <div className="text-center space-y-2">
            <Link to="/" className="inline-flex items-center justify-center gap-3 mb-2 group">
              <img src={logo} alt="Smart Grid Logo" className="h-12 w-12 object-contain" />
              <div className="text-left">
                <span className="block text-xl font-black text-[#0e2238] tracking-tight">Smart Grid</span>
                <span className="block text-[11px] font-semibold text-[#00A88F] tracking-wide uppercase">Look • Monitor • Transform</span>
              </div>
            </Link>
            <h1 className="text-2xl font-black text-[#0e2238] tracking-tight">Reset Your Password</h1>
            <p className="text-sm text-slate-500">Enter your new password below</p>
          </div>

          {/* Invalid token state */}
          {tokenError ? (
            <div className="text-center space-y-4 py-4">
              <p className="text-destructive text-sm font-medium">
                This reset link is invalid or has expired.
              </p>
              <p className="text-xs text-slate-500">
                Reset links expire after 1 hour. Please request a new one.
              </p>
              <Button className="w-full rounded-full bg-[#00A79D] hover:bg-[#008f86] text-white font-semibold" onClick={() => navigate('/auth')}>
                Back to Login
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">

              {/* New Password */}
              <div className="space-y-2">
                <Label htmlFor="newPassword" className="text-slate-800 font-semibold">New Password</Label>
                <div className="relative">
                  <Input
                    id="newPassword"
                    type={showPassword ? 'text' : 'password'}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    required
                    placeholder="••••••••"
                    className="bg-white border-slate-300 rounded-xl text-slate-900 pr-10 focus:border-[#00A79D] focus:ring-[#00A79D]/20"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(p => !p)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {/* Confirm Password */}
              <div className="space-y-2">
                <Label htmlFor="confirmPassword" className="text-slate-800 font-semibold">Confirm Password</Label>
                <div className="relative">
                  <Input
                    id="confirmPassword"
                    type={showPassword ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    required
                    placeholder="••••••••"
                    className="bg-white border-slate-300 rounded-xl text-slate-900 pr-10 focus:border-[#00A79D] focus:ring-[#00A79D]/20"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(p => !p)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {/* Inline match hint */}
                {confirmPassword && newPassword !== confirmPassword && (
                  <p className="text-xs text-destructive font-medium">Passwords do not match</p>
                )}
                {confirmPassword && newPassword === confirmPassword && (
                  <p className="text-xs text-emerald-600 font-medium">Passwords match ✓</p>
                )}
              </div>

              <Button
                type="submit"
                className="w-full rounded-full bg-[#00A79D] hover:bg-[#008f86] text-white font-semibold h-11 shadow-md shadow-teal-700/20 text-sm"
                disabled={loading || !token}
              >
                {loading ? (
                  <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Resetting...</>
                ) : (
                  'Reset Password'
                )}
              </Button>

              <div className="text-center pt-2">
                <Link to="/auth" className="text-sm font-medium text-slate-500 hover:text-[#00A88F] transition-colors">
                  ← Back to Login
                </Link>
              </div>

            </form>
          )}
        </div>
      </Card>
    </div>
  );
};

export default ResetPassword;