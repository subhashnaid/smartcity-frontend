import React from "react";
import {
  LayoutDashboard,
  Map,
  AlertTriangle,
  Settings,
  Droplets,
  Car,
  Trash2,
  Radio,
  Activity,
  Gauge,
  ShieldAlert,
  Waves,
} from "lucide-react";
import { DrainageIcon } from "@/components/icons/DrainageIcon";
import { NavLink, useLocation } from "react-router-dom";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import logo from "@/assets/logo.png";

const mainNavItems = [
  { title: "Dashboard", url: "/dashboard", icon: LayoutDashboard },
  { title: "Device Map", url: "/map", icon: Map },
  { title: "Alerts", url: "/alerts", icon: AlertTriangle },
];

const systemItems = [
  { title: "Smart Bin", url: "/system/bins", icon: Trash2 },
  { title: "Drainage", url: "/system/drainage", icon: DrainageIcon },
  { title: "Car Parking", url: "/system/parking", icon: Car },
];

const utilityServiceItems = [
  { title: "Sewerage", url: "/sewerage", icon: Waves },
  { title: "Drainage Condition", url: "/drainage", icon: DrainageIcon },
  { title: "Water Supply", url: "/water-governance/wg01", icon: Gauge },
  { title: "Water Grievances", url: "/water-governance/wg03", icon: ShieldAlert },
];

const adminItems = [
  { title: "Network Status", url: "/network", icon: Radio },
  { title: "System Health", url: "/health", icon: Activity },
  { title: "Admin Panel", url: "/admin", icon: Settings },
];

export function AppSidebar() {
  const { state } = useSidebar();
  const location = useLocation();

  const isActive = (path: string) => location.pathname === path;

  const getNavClassName = (path: string) =>
    isActive(path)
      ? "bg-primary text-primary-foreground font-medium shadow-glow"
      : "hover:bg-sidebar-accent hover:text-sidebar-accent-foreground transition-colors";

  return (
    <Sidebar className={`${state === "collapsed" ? "w-16" : "w-64"} border-r border-sidebar-border bg-sidebar`}>
      <SidebarContent className="p-4">
        {/* Logo */}
        <div className="mb-6 flex items-center gap-2">
          {state !== "collapsed" && (
            <>
              {/* Existing logo code commented out:
              <div className="w-8 h-8 rounded-lg bg-gradient-primary flex items-center justify-center">
                <Radio className="w-4 h-4 text-white" />
              </div>
              */}
              <img src={logo} alt="Smart City Logo" className="w-8 h-8 object-contain shrink-0" />
              <div>
                <h2 className="font-semibold text-sidebar-foreground">SmartCity</h2>
                <p className="app-metadata-text text-sidebar-foreground/70">LoRa Network</p>
              </div>
            </>
          )}
          {state === "collapsed" && (
            <>
              {/* Existing logo code commented out:
              <div className="w-8 h-8 rounded-lg bg-gradient-primary flex items-center justify-center mx-auto">
                <Radio className="w-4 h-4 text-white" />
              </div>
              */}
              <img src={logo} alt="Smart City Logo" className="w-8 h-8 object-contain mx-auto" />
            </>
          )}
        </div>

        {/* Main Navigation */}
        <SidebarGroup>
          <SidebarGroupLabel className={state === "collapsed" ? "sr-only" : ""}>
            Main
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {mainNavItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton asChild>
                    <NavLink 
                      to={item.url} 
                      className={getNavClassName(item.url)}
                      title={state === "collapsed" ? item.title : undefined}
                    >
                      <item.icon className="h-4 w-4 shrink-0" />
                      {state !== "collapsed" && <span>{item.title}</span>}
                    </NavLink>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {/* Smart Systems */}
        <SidebarGroup>
          <SidebarGroupLabel className={state === "collapsed" ? "sr-only" : ""}>
            Smart Systems
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {systemItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton asChild>
                    <NavLink 
                      to={item.url} 
                      className={getNavClassName(item.url)}
                      title={state === "collapsed" ? item.title : undefined}
                    >
                      <item.icon className="h-4 w-4 shrink-0" />
                      {state !== "collapsed" && <span>{item.title}</span>}
                    </NavLink>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {/* Smart Utility Services */}
        <SidebarGroup>
          <SidebarGroupLabel className={state === "collapsed" ? "sr-only" : ""}>
            Smart Utility Services
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {utilityServiceItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton asChild>
                    <NavLink
                      to={item.url}
                      className={getNavClassName(item.url)}
                      title={state === "collapsed" ? item.title : undefined}
                    >
                      <item.icon className="h-4 w-4 shrink-0" />
                      {state !== "collapsed" && <span>{item.title}</span>}
                    </NavLink>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {/* Administration */}
        <SidebarGroup>
          <SidebarGroupLabel className={state === "collapsed" ? "sr-only" : ""}>
            Administration
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {adminItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton asChild>
                    <NavLink 
                      to={item.url} 
                      className={getNavClassName(item.url)}
                      title={state === "collapsed" ? item.title : undefined}
                    >
                      <item.icon className="h-4 w-4 shrink-0" />
                      {state !== "collapsed" && <span>{item.title}</span>}
                    </NavLink>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  );
}