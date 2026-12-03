import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Eye, EyeOff, Building2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import authBg from '@/assets/auth-bg.jpg';

const AuthPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    // Simulate authentication
    setTimeout(() => {
      if (email && password) {
        toast({
          title: "Login Successful",
          description: "Welcome to Smart City Dashboard",
        });
        navigate('/dashboard');
      } else {
        toast({
          title: "Login Failed",
          description: "Please enter valid credentials",
          variant: "destructive",
        });
      }
      setIsLoading(false);
    }, 1500);
  };

  return (
    <div 
      className="min-h-screen flex items-center justify-center p-4 relative bg-cover bg-center bg-no-repeat"
      style={{ backgroundImage: `url(${authBg})` }}
    >
      {/* Overlay */}
      <div className="absolute inset-0 bg-black/45 backdrop-blur-[2px]" />
      
      {/* Auth Card */}
      <Card className="w-full max-w-md relative z-10 bg-white/95 dark:bg-slate-800/95 backdrop-blur-md border border-[rgba(8,166,195,0.25)] dark:border-white/10 border-t-4 border-t-[#08B7C2] dark:border-t-[#08B7C2] rounded-2xl shadow-[0_10px_30px_-4px_rgba(8,183,194,0.2),0_4px_12px_rgba(0,0,0,0.1)] dark:shadow-[0_10px_35px_-4px_rgba(0,0,0,0.6)] animate-fade-in">
        <CardHeader className="text-center space-y-4">
          <div className="mx-auto w-16 h-16 bg-gradient-to-br from-[#08B7C2] to-[#10B981] rounded-2xl flex items-center justify-center shadow-[0_8px_24px_-2px_rgba(8,183,194,0.45),0_0_16px_rgba(16,185,129,0.3)] transition-transform duration-300 hover:scale-105 hover:shadow-[0_12px_30px_-2px_rgba(8,183,194,0.6)]">
            <Building2 className="h-8 w-8 text-white transition-transform duration-300 hover:scale-110 drop-shadow-[0_2px_8px_rgba(255,255,255,0.7)]" />
          </div>
          <div>
            <CardTitle className="app-page-title font-extrabold text-[#0E7390] dark:text-[#38bdf8] tracking-[-0.02em] text-2xl">
              Smart City Dashboard
            </CardTitle>
            <CardDescription className="text-muted-foreground">
              LoRa IoT Monitoring Platform
            </CardDescription>
          </div>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email" className="app-body-text font-medium">
                Email Address
              </Label>
              <Input
                id="email"
                type="email"
                placeholder="admin@smartcity.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="h-11"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="password" className="app-body-text font-medium">
                Password
              </Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="h-11 pr-10"
                  required
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="absolute right-0 top-0 h-11 w-11 text-muted-foreground hover:text-foreground"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </Button>
              </div>
            </div>

            <Button 
              type="submit" 
              className="w-full h-11 bg-gradient-to-r from-[#0BB8A1] to-[#08B7C2] hover:brightness-105 text-white font-semibold rounded-lg shadow-[0_4px_14px_-2px_rgba(8,183,194,0.4)] hover:shadow-[0_6px_20px_-2px_rgba(8,183,194,0.6)] transition-all duration-300"
              disabled={isLoading}
            >
              {isLoading ? 'Signing In...' : 'Sign In'}
            </Button>
          </form>

          <div className="mt-6 text-center">
            <p className="app-metadata-text text-muted-foreground">
              Demo credentials: admin@smartcity.com / password
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Background Features Info */}
      <div className="absolute bottom-8 left-8 right-8 z-10">
        <div className="hidden sm:grid sm:grid-cols-2 md:grid-cols-4 gap-4 text-white/80">
          <div className="text-center">
            <div className="w-8 h-8 bg-white/20 rounded-lg mx-auto mb-2 flex items-center justify-center">
              <div className="w-3 h-3 bg-white rounded-sm" />
            </div>
            <p className="app-metadata-text">Water Management</p>
          </div>
          <div className="text-center">
            <div className="w-8 h-8 bg-white/20 rounded-lg mx-auto mb-2 flex items-center justify-center">
              <div className="w-3 h-3 bg-white rounded-sm" />
            </div>
            <p className="app-metadata-text">Smart Parking</p>
          </div>
          <div className="text-center">
            <div className="w-8 h-8 bg-white/20 rounded-lg mx-auto mb-2 flex items-center justify-center">
              <div className="w-3 h-3 bg-white rounded-sm" />
            </div>
            <p className="app-metadata-text">Drainage Control</p>
          </div>
          <div className="text-center">
            <div className="w-8 h-8 bg-white/20 rounded-lg mx-auto mb-2 flex items-center justify-center">
              <div className="w-3 h-3 bg-white rounded-sm" />
            </div>
            <p className="app-metadata-text">Waste Management</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AuthPage;