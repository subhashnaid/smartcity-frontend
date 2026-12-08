import React, { useEffect, useState } from 'react';
import { Bell, Settings, User, Menu, Moon, Sun, LogOut } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuTrigger,
  DropdownMenuSeparator 
} from '@/components/ui/dropdown-menu';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import ProfileDialog from './ProfileDialog';
import { logout } from '@/lib/auth';
import { getAlertSummary } from '@/lib/api/alertsApi';
import logo from '@/assets/logo.png';

interface HeaderProps {
  onMenuClick?: () => void;
  isDarkMode?: boolean;
  onThemeToggle?: () => void;
}

const Header: React.FC<HeaderProps> = ({ onMenuClick, isDarkMode, onThemeToggle }) => {
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [activeAlertCount, setActiveAlertCount] = useState<number>(0);
  const navigate = useNavigate();

  useEffect(() => {
    let cancelled = false;
    const loadCount = async () => {
      try {
        const res = await getAlertSummary();
        if (!cancelled) {
          setActiveAlertCount(res.data?.active_alerts ?? 0);
        }
      } catch {
        // ignore transient errors
      }
    };
    loadCount();
    const interval = setInterval(loadCount, 15000);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, []);

  const handleLogout = async () => {
    await logout();
    navigate('/auth');
  };

  return (
    <header className="fixed top-0 left-0 right-0 z-50 h-14 border-l-4 border-l-[#00A7B5] bg-[rgba(240,246,248,0.95)] dark:bg-[rgba(8,20,32,0.95)] backdrop-blur-md backdrop-saturate-150 border-b border-[rgba(8,183,194,0.16)] dark:border-b-[rgba(8,183,194,0.22)] px-4 lg:px-6 flex items-center justify-between shadow-[0_4px_18px_-4px_rgba(8,183,194,0.08),0_2px_6px_-1px_rgba(0,0,0,0.03)] dark:shadow-[0_4px_24px_-4px_rgba(0,0,0,0.5)] transition-all duration-200">
      <TooltipProvider>
        {/* Left Section */}
        <div className="flex items-center gap-2 sm:gap-3">
          <Button 
            variant="ghost" 
            size="icon" 
            onClick={onMenuClick}
            className="lg:hidden shrink-0 h-9 w-9 hover:bg-[rgba(8,183,194,0.12)] hover:text-[#08B7C2]"
            aria-label="Toggle Navigation"
          >
            <Menu className="w-5 h-5 text-foreground" strokeWidth={2.2} />
          </Button>
          
          <div
            className="flex items-center gap-2.5 group cursor-pointer min-w-0"
            onClick={() => navigate('/dashboard')}
          >
            <img src={logo} alt="Smart Grid Logo" className="h-9 w-9 object-contain shrink-0 drop-shadow-[0_2px_8px_rgba(8,183,194,0.3)] select-none pointer-events-none" />
            <div className="flex flex-col justify-center min-w-0">
              <span className="text-lg font-bold text-foreground leading-tight tracking-tight truncate">
                Smart Grid
              </span>
            </div>
          </div>
        </div>

        {/* Right Section */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {/* Theme Toggle */}
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                onClick={onThemeToggle}
                className="h-9 w-9 hover:bg-[rgba(8,183,194,0.12)] hover:text-[#08B7C2]"
                aria-label="Toggle Theme"
              >
                {isDarkMode ? (
                  <Sun className="w-4 h-4 text-foreground" />
                ) : (
                  <Moon className="w-4 h-4 text-foreground" />
                )}
              </Button>
            </TooltipTrigger>
            <TooltipContent>
              <p>{isDarkMode ? 'Switch to Light Theme' : 'Switch to Dark Theme'}</p>
            </TooltipContent>
          </Tooltip>

          {/* Notifications with Tooltip (B-03) */}
          <Tooltip>
            <TooltipTrigger asChild>
              <Button 
                variant="ghost" 
                size="icon" 
                onClick={() => navigate('/alerts')}
                className="relative h-9 w-9 hover:bg-[rgba(8,183,194,0.12)] hover:text-[#08B7C2]"
                aria-label={`${activeAlertCount} Active Alerts`}
              >
                <Bell className="w-4 h-4 text-foreground" />
                {activeAlertCount > 0 && (
                  <Badge 
                    variant="destructive" 
                    className="absolute -top-1 -right-1 h-4 min-w-[16px] px-1 flex items-center justify-center text-[10px] font-bold bg-[#DC2626] text-white shadow-[0_0_8px_rgba(239,68,68,0.6)] animate-pulse"
                  >
                    {activeAlertCount}
                  </Badge>
                )}
              </Button>
            </TooltipTrigger>
            <TooltipContent>
              <p>{activeAlertCount} active critical/warning alerts</p>
            </TooltipContent>
          </Tooltip>

          {/* User Menu */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button 
                variant="ghost" 
                size="icon" 
                className="h-9 w-9 hover:bg-[rgba(8,183,194,0.12)] hover:text-[#08B7C2]"
                title="User Account"
              >
                <User className="w-5 h-5 text-foreground" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56 bg-card border-border shadow-lg z-50 rounded-xl border border-[rgba(8,183,194,0.25)] shadow-[0_14px_34px_-4px_rgba(0,0,0,0.15),0_0_16px_-2px_rgba(8,183,194,0.1)] backdrop-blur-xl">
              <DropdownMenuItem onClick={() => setIsProfileOpen(true)} className="cursor-pointer">
                <User className="mr-2 h-4 w-4" />
                Profile
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => navigate('/admin/settings')} className="cursor-pointer">
                <Settings className="mr-2 h-4 w-4" />
                Settings
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem className="text-destructive cursor-pointer" onClick={handleLogout}>
                <LogOut className="mr-2 h-4 w-4" />
                Logout
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Profile Dialog */}
          <ProfileDialog 
            open={isProfileOpen} 
            onOpenChange={setIsProfileOpen} 
          />
        </div>
      </TooltipProvider>
    </header>
  );
};

export default Header;
