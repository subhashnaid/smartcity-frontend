import React, { useState, useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import Header from './Header';
import Sidebar from './Sidebar';
import AIChat from './AIChat';
import { FilterProvider } from '@/contexts/FilterContext';
import dashboardBg from '@/assets/dashboard-bg.jpg';
import GlassIconDefs from './common/GlassIconDefs';

const Layout: React.FC = () => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(false);

  useEffect(() => {
    // Check for saved theme preference or default to light mode
    const savedTheme = localStorage.getItem('theme');
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;

    if (savedTheme === 'dark' || (!savedTheme && prefersDark)) {
      setIsDarkMode(true);
      document.documentElement.classList.add('dark');
    }
  }, []);

  const handleThemeToggle = () => {
    const newTheme = !isDarkMode;
    setIsDarkMode(newTheme);

    if (newTheme) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  };

  const handleMenuClick = () => {
    setIsSidebarOpen(!isSidebarOpen);
  };

  const handleSidebarClose = () => {
    setIsSidebarOpen(false);
  };

  return (
    <FilterProvider>
      <GlassIconDefs />
      <div className="h-[100dvh] min-h-0 overflow-hidden bg-background w-full flex flex-col">
        {/* Background Pattern */}
        <div
          className="fixed inset-0 opacity-5 dark:opacity-10 pointer-events-none"
          style={{
            backgroundImage: `url(${dashboardBg})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            backgroundRepeat: 'no-repeat'
          }}
        />

        <Header
          onMenuClick={handleMenuClick}
          isDarkMode={isDarkMode}
          onThemeToggle={handleThemeToggle}
        />

        <div className="flex flex-1 min-h-0 pt-14 w-full overflow-hidden relative">
          {/* Sidebar - Fixed Position */}
          <Sidebar
            isOpen={isSidebarOpen}
            onClose={handleSidebarClose}
          />

          {/* Main Content - Scrollable vertically only */}
          <main className="flex-1 min-w-0 h-full overflow-y-auto overflow-x-hidden p-4 lg:p-6 pb-16 lg:pb-24 lg:ml-64 relative z-10 [scrollbar-width:thin] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:bg-[#08B7C2]/25 [&::-webkit-scrollbar-thumb]:rounded-full hover:[&::-webkit-scrollbar-thumb]:bg-[#08B7C2]/50">
            <div className="mx-auto w-full max-w-[1800px] min-h-full pb-12 lg:pb-16 flex flex-col">
              <Outlet />
            </div>
          </main>
        </div>

        {/* AI Chat - Always available */}
        {/* For this Demo vesion we will keep it always invisible */}
        {/* <AIChat /> */}
      </div>
    </FilterProvider>
  );
};

export default Layout;
