import { Suspense, lazy, useEffect } from "react";
import { authStorage, startTokenRefreshTimer, stopTokenRefreshTimer } from "@/lib/auth";

import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import ProtectedRoute from "./components/ProtectedRoute"; 

// === PUBLIC PAGES (Your friend's imports) ===
import Home from "./pages/public/Home";
import Features from "./pages/public/Features";
import About from "./pages/public/About";
import Auth from "./pages/public/Auth";
import ResetPassword from './pages/public/ResetPassword';
import PublicNotFound from "./pages/public/NotFound";

// === DASHBOARD PAGES (Your imports) ===
import Layout from "./components/Layout";
// import AuthPage from "./pages/dashboard/AuthPage"; // Commented out to use the public Auth page
import Dashboard from "./pages/dashboard/Dashboard";
import DeviceMap from "./pages/dashboard/DeviceMap";
import AlertsPage from "./pages/dashboard/AlertsPage";
import AnalyticsPage from "./pages/dashboard/AnalyticsPage";
import UserManagement from "./pages/dashboard/UserManagement";
import Settings from "./pages/dashboard/Settings";
import WaterTank from "./pages/dashboard/WaterTank";
import SmartParking from "./pages/dashboard/SmartParking";
import SmartBinSystem from "./pages/dashboard/SmartBinSystem";
import DrainageMonitoring from "./pages/dashboard/DrainageMonitoring";
import DrainConditionMonitoring from "./pages/dashboard/DrainConditionMonitoring";
import SewerageMonitoring from "./pages/dashboard/SewerageMonitoring";
import Networks from "./pages/dashboard/Networks";
import DeviceProvisioning from "./pages/dashboard/DeviceProvisioning";
import DeviceConfig from "./pages/dashboard/DeviceConfig";

// Note: The PublicLayout component is not used in this setup because the public pages are directly rendered without a shared layout. If you want to wrap all public pages in a common layout, you can modify the routes accordingly.
import PublicLayout from "./components/PublicLayout";
import BookParking from "./components/BookParking";

const Wg01DashboardPage = lazy(() => import("./pages/dashboard/Wg01DashboardPage"));
const Wg03DashboardPage = lazy(() => import("./pages/dashboard/Wg03DashboardPage"));
const YearlyForecasting = lazy(() => import("./pages/dashboard/YearlyForecasting"));
const YearlyForecastingDashboard = lazy(() => import("./pages/dashboard/YearlyForecastingDashboard"));

const queryClient = new QueryClient();

const App = () => {
  useEffect(() => {
    // startTokenRefreshTimer is async — it checks for expired token on startup
    // and also handles the "tab closed then reopened hours later" scenario
    startTokenRefreshTimer();
    return () => stopTokenRefreshTimer();
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <Routes>

            {/* PUBLIC ROUTES */}
            <Route element={<PublicLayout />}>
              <Route path="/" element={<Home />} />
              <Route path="/features" element={<Features />} />
              <Route path="/about" element={<About />} />
              <Route path="/auth" element={<Auth />} />
              <Route path="/reset-password" element={<ResetPassword />} />
            </Route>

            {/* PROTECTED ROUTES */}
            <Route element={<ProtectedRoute />}>
              <Route element={<Layout />}>
                <Route path="/dashboard" element={<Dashboard />} />
                <Route path="/map" element={<DeviceMap />} />
                <Route path="/alerts" element={<AlertsPage />} />
                <Route path="/analytics" element={<AnalyticsPage />} />
                <Route path="/water-tank" element={<WaterTank />} />
                <Route path="/dashboard/water-tank" element={<WaterTank />} />
                <Route path="/parking" element={<SmartParking />} />
                <Route path="/dashboard/parking" element={<SmartParking />} />
                <Route path="/dashboard/smart-parking" element={<SmartParking />} />
                <Route path="/bin-system" element={<SmartBinSystem />} />
                <Route path="/dashboard/bin-system" element={<SmartBinSystem />} />
                <Route path="/dashboard/smart-bin" element={<SmartBinSystem />} />
                <Route path="/dashboard/smart-bins" element={<SmartBinSystem />} />
                <Route path="/drainage" element={<DrainageMonitoring />} />
                <Route path="/dashboard/drainage" element={<DrainageMonitoring />} />
                <Route path="/drain-condition" element={<DrainConditionMonitoring />} />
                <Route path="/dashboard/drain-condition" element={<DrainConditionMonitoring />} />
                <Route path="/sewerage" element={<SewerageMonitoring />} />
                <Route path="/dashboard/sewerage" element={<SewerageMonitoring />} />
                <Route path="/networks" element={<Networks />} />
                <Route path="/device-management/provisioning" element={<DeviceProvisioning />} />
                <Route path="/device-management/config" element={<DeviceConfig />} />
                <Route path="/admin/users" element={<UserManagement />} />
                <Route path="/admin/settings" element={<Settings />} />
                <Route path="/parking/book" element={<BookParking/>} />
                <Route
                  path="/water-governance/wg01"
                  element={
                    <Suspense
                      fallback={
                        <div className="p-6 text-sm text-muted-foreground">
                          Loading Water Supply Monitoring...
                        </div>
                      }
                    >
                      <Wg01DashboardPage />
                    </Suspense>
                  }
                />
                <Route
                  path="/water-governance/wg03"
                  element={
                    <Suspense
                      fallback={
                        <div className="p-6 text-sm text-muted-foreground">
                          Loading Water Grievances...
                        </div>
                      }
                    >
                      <Wg03DashboardPage />
                    </Suspense>
                  }
                />
                <Route
                  path="/yearly-forecasting"
                  element={
                    <Suspense
                      fallback={
                        <div className="p-6 text-sm text-muted-foreground">
                          Loading Yearly Forecasting...
                        </div>
                      }
                    >
                      <YearlyForecasting />
                    </Suspense>
                  }
                />
                <Route
                  path="/yearly-forecasting/dashboard"
                  element={
                    <Suspense
                      fallback={
                        <div className="p-6 text-sm text-muted-foreground">
                          Loading MTMC GeoUtilityAI Dashboard...
                        </div>
                      }
                    >
                      <YearlyForecastingDashboard />
                    </Suspense>
                  }
                />

              </Route>
            </Route>

            {/* 404 */}
            <Route path="*" element={<PublicNotFound />} />

          </Routes>
        </BrowserRouter>
      </TooltipProvider>
    </QueryClientProvider>
  );
};

export default App;