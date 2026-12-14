import React, { useEffect, useState } from 'react';
import { NavLink } from 'react-router-dom';

import {
  LayoutGrid,
  Bell,
  Droplet,
  Trash2,
  SquareParking,
  Wifi,
  Settings,
  ChevronRight,
  ShieldAlert,
  Waves,
  Gauge,
  AlertTriangle,
  LineChart
} from 'lucide-react';
import { DrainageIcon } from '@/components/icons/DrainageIcon';
import { cn } from '@/lib/utils';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { getAlertSummary } from '@/lib/api/alertsApi';

interface SidebarProps {
  isOpen?: boolean;
  onClose?: () => void;
}

interface NavigationItem {
  title: string;
  href: string;
  icon: React.ElementType;
  badge?: number | string;
  badgeTooltip?: string;
}

const navigationItems: NavigationItem[] = [
  {
    title: 'Dashboard',
    href: '/dashboard',
    icon: LayoutGrid
  },
  {
    title: 'Smart Utility Intelligence',
    href: '/yearly-forecasting',
    icon: LineChart
  }
];

const smartSystems: NavigationItem[] = [
  {
    title: 'Water Tanks',
    href: '/water-tank',
    icon: Droplet
  },
  {
    title: 'Smart Bins',
    href: '/bin-system',
    icon: Trash2
  },
  {
    title: 'Drainage',
    href: '/drainage',
    icon: DrainageIcon
  },
  {
    title: 'Car Parking',
    href: '/parking',
    icon: SquareParking
  }
];

const smartUtilityServices: NavigationItem[] = [
  {
    title: 'Sewerage',
    href: '/sewerage',
    icon: Waves
  },
  {
    title: 'Drain Condition',
    href: '/drain-condition',
    icon: ShieldAlert
  },
  {
    title: 'Water Supply',
    href: '/water-governance/wg01',
    icon: Gauge
  },
  {
    title: 'Water Grievances',
    href: '/water-governance/wg03',
    icon: AlertTriangle
  }
];

const configurationItems: NavigationItem[] = [
  {
    title: 'Networks',
    href: '/networks',
    icon: Wifi
  },
  {
    title: 'Alerts',
    href: '/alerts',
    icon: Bell
  }
];

const deviceManagementItems = [
  { title: 'Provisioning', href: '/device-management/provisioning' },
  { title: 'Device Config', href: '/device-management/config' }
];

const NavItem: React.FC<{
  item: NavigationItem;
  onClick?: () => void;
}> = ({ item, onClick }) => {
  const Icon = item.icon;
  return (
    <NavLink
      to={item.href}
      onClick={onClick}
      className={({ isActive }) =>
        cn(
          "flex items-center gap-3 px-3 py-2.5 text-sm transition-colors duration-150 relative focus:outline-none focus-visible:outline-2 focus-visible:outline-[#0E7390] dark:focus-visible:outline-[#2DD4BF] focus-visible:outline-offset-2",
          isActive
            ? "bg-[#D8F3F7] text-[#0E7390] border-l-4 border-[#0E7390] rounded-none rounded-r-lg font-bold shadow-none dark:bg-[#00D2FF]/15 dark:text-[#00D2FF] dark:border-l-[#00D2FF]"
            : "rounded-lg font-semibold text-slate-700 hover:text-slate-900 hover:bg-slate-100/80 dark:text-slate-300 dark:hover:text-white dark:hover:bg-[#0A223D]/60"
        )
      }
    >
      <Icon className="sidebar-item-icon h-4 w-4 flex-shrink-0" strokeWidth={2} />
      <span className="flex-1 truncate">{item.title}</span>
      {item.badge !== undefined && (
        item.badgeTooltip ? (
          <TooltipProvider delayDuration={200}>
            <Tooltip>
              <TooltipTrigger asChild>
                <span className="px-1.5 py-0.5 text-[11px] font-bold rounded-full bg-[#F87171] text-white shrink-0">
                  {item.badge}
                </span>
              </TooltipTrigger>
              <TooltipContent side="right">
                <p>{item.badgeTooltip}</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        ) : (
          <span className="px-1.5 py-0.5 text-[11px] font-bold rounded-full bg-[#F87171] text-white shrink-0">
            {item.badge}
          </span>
        )
      )}
    </NavLink>
  );
};

export const Sidebar: React.FC<SidebarProps> = ({ isOpen, onClose }) => {
  const [activeAlertCount, setActiveAlertCount] = useState<number>(0);

  useEffect(() => {
    let cancelled = false;
    const loadAlertsCount = async () => {
      try {
        const res = await getAlertSummary();
        if (!cancelled) {
          setActiveAlertCount(res.data?.active_alerts ?? 0);
        }
      } catch {
        // ignore transient fetch errors
      }
    };
    loadAlertsCount();
    const interval = setInterval(loadAlertsCount, 15000);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, []);

  const dynamicConfigItems: NavigationItem[] = configurationItems.map((item) =>
    item.href === '/alerts'
      ? {
        ...item,
        badge: activeAlertCount > 0 ? activeAlertCount : undefined,
        badgeTooltip:
          activeAlertCount > 0
            ? `${activeAlertCount} active alerts requiring attention`
            : undefined,
      }
      : item
  );

  return (
    <>
      {/* Mobile Overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
          onClick={onClose}
        />
      )}

      {/* Sidebar Container */}
      <aside
        className={cn(
          "fixed top-14 bottom-0 left-0 z-40 w-64 h-[calc(100dvh-3.5rem)] max-h-[calc(100dvh-3.5rem)] border-r border-border dark:border-r-[#00D2FF]/20 bg-card/95 dark:bg-[#05111E] backdrop-blur-sm transition-transform duration-200 ease-in-out lg:translate-x-0 overflow-y-auto overflow-x-hidden overscroll-y-contain [scrollbar-width:thin] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:bg-[#08B7C2]/25 [&::-webkit-scrollbar-thumb]:rounded-full hover:[&::-webkit-scrollbar-thumb]:bg-[#08B7C2]/50",
          isOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <div className="p-3.5 pb-24 space-y-6 min-h-full">
          {/* Main Section */}
          <div className="space-y-1">
            <h2 className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-[#8EA3BE] px-3 mb-2">
              Main
            </h2>
            <nav className="space-y-0.5">
              {navigationItems.map((item) => (
                <NavItem key={item.href} item={item} onClick={onClose} />
              ))}
            </nav>
          </div>

          {/* Smart Systems */}
          <div className="space-y-1">
            <h2 className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-[#8EA3BE] px-3 mb-2">
              Smart Systems
            </h2>
            <nav className="space-y-0.5">
              {smartSystems.map((item) => (
                <NavItem key={item.href} item={item} onClick={onClose} />
              ))}
            </nav>
          </div>

          {/* Smart Utility Services */}
          <div className="space-y-1">
            <h2 className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-[#8EA3BE] px-3 mb-2">
              Smart Utility Services
            </h2>
            <nav className="space-y-0.5">
              {smartUtilityServices.map((item) => (
                <NavItem key={item.href} item={item} onClick={onClose} />
              ))}
            </nav>
          </div>

          {/* Configurations */}
          <div className="space-y-1">
            <h2 className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-[#8EA3BE] px-3 mb-2">
              Configurations
            </h2>
            <nav className="space-y-0.5">
              {dynamicConfigItems.map((item) => (
                <NavItem key={item.href} item={item} onClick={onClose} />
              ))}
            </nav>

            {/* Device Management Nested Links */}
            <div className="pt-2 pl-3">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 px-1 block mb-1.5">
                Device Management
              </span>
              <div className="space-y-0.5 border-l-2 border-slate-200 dark:border-slate-800 pl-2">
                {deviceManagementItems.map((sub) => (
                  <NavLink
                    key={sub.href}
                    to={sub.href}
                    onClick={onClose}
                    className={({ isActive }) =>
                      cn(
                        "block px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors",
                        isActive
                          ? "bg-[#0E7390]/10 text-[#0E7390] font-bold dark:bg-[#00D2FF]/15 dark:text-[#00D2FF]"
                          : "text-slate-600 hover:text-slate-900 hover:bg-slate-100/70 dark:text-slate-400 dark:hover:text-white dark:hover:bg-[#0A223D]/60"
                      )
                    }
                  >
                    {sub.title}
                  </NavLink>
                ))}
              </div>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
