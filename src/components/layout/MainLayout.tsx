// NEXUS NIDS - Main Layout Component

import * as React from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Sidebar } from './Sidebar';
import { Header } from './Header';
import { ErrorBoundary } from '../common/ErrorBoundary';
import { TooltipProvider } from '../ui/Tooltip';
import { ToastProvider } from '../ui/Toast';
import { ToastProvider as CustomToastProvider } from '../../hooks/useToast';

export function MainLayout() {
  const [sidebarCollapsed, setSidebarCollapsed] = React.useState(false);
  const location = useLocation();

  const mainClassName = `pt-16 transition-all duration-300 min-h-screen ${sidebarCollapsed ? 'ml-[72px]' : 'ml-[280px]'}`

  return (
    <CustomToastProvider>
      <ToastProvider>
        <TooltipProvider>
          <div className="min-h-screen bg-nexus-bg">
            <Sidebar collapsed={sidebarCollapsed} onToggle={() => setSidebarCollapsed(!sidebarCollapsed)} />
            <Header sidebarCollapsed={sidebarCollapsed} />
            <motion.main
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className={mainClassName}
              role="main"
              aria-label="Main content"
            >
              <div className="p-4 sm:p-6 lg:p-8 min-w-0">
                <motion.div
                  key={location.pathname}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  transition={{ duration: 0.3, ease: [0.4, 0, 0.2, 1] }}
                  className="animate-in min-w-0"
                >
                  <ErrorBoundary>
                    <Outlet />
                  </ErrorBoundary>
                </motion.div>
              </div>
            </motion.main>
          </div>
        </TooltipProvider>
      </ToastProvider>
    </CustomToastProvider>
  );
}