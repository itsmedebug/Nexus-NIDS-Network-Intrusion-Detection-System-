// NEXUS NIDS - Header Component
// Enterprise workstation design — compact, current-page title only,
// system health indicator, demo badge, notifications, user menu

import * as React from 'react';
import { useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search,
  Bell,
  HelpCircle,
  User,
  LogOut,
  ChevronDown,
  AlertTriangle,
} from 'lucide-react';
import { cn } from '../../utils';
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator } from '../ui/DropdownMenu';
import { Tooltip, TooltipTrigger, TooltipContent } from '../ui/Tooltip';
import { Toast, ToastViewport } from '../ui/Toast';
import { DEMO_MODE_LABEL } from '../../constants';
import { useToast } from '../../hooks/useToast';

interface HeaderProps {
  sidebarCollapsed: boolean;
}

const breadcrumbItems = [
  { label: 'Overview', href: '/' },
  { label: 'Live Monitoring', href: '/monitoring' },
  { label: 'Dataset Management', href: '/datasets' },
  { label: 'AI Threat Detection', href: '/detection' },
  { label: 'Threat Analysis', href: '/threats' },
  { label: 'Security Alerts', href: '/alerts' },
  { label: 'Network Topology', href: '/topology' },
  { label: 'Model Performance', href: '/models' },
  { label: 'Reports', href: '/reports' },
  { label: 'Settings', href: '/settings' },
];

export function Header({ sidebarCollapsed }: HeaderProps) {
  const location = useLocation();
  const { state: toastState } = useToast();
  const [searchOpen, setSearchOpen] = React.useState(false);
  const [notificationsOpen, setNotificationsOpen] = React.useState(false);
  const [userMenuOpen, setUserMenuOpen] = React.useState(false);
  const [globalSearch, setGlobalSearch] = React.useState('');

  const currentPath = location.pathname;

  const notifications = [
    { id: '1', title: 'Critical Alert: DDoS Attack', message: 'Web server under attack', time: '2 min ago', read: false, severity: 'critical' },
    { id: '2', title: 'High Alert: Brute Force', message: 'SSH brute force detected', time: '15 min ago', read: false, severity: 'high' },
    { id: '3', title: 'Model Updated', message: 'Random Forest v2.4.1 deployed', time: '2 hours ago', read: true, severity: 'info' },
    { id: '4', title: 'Dataset Validated', message: 'CICIDS2017 validation complete', time: '4 hours ago', read: true, severity: 'success' },
  ];

  const unreadCount = notifications.filter(n => !n.read).length;

  const handleGlobalSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (globalSearch.trim()) {
      console.log('Search:', globalSearch);
      setSearchOpen(false);
    }
  };

  return (
    <>
      <header className={cn(
        'fixed top-0 right-0 z-30 h-16 bg-nexus-sidebar/95 backdrop-blur-sm border-b border-nexus-border flex items-center gap-2 px-3 sm:px-4 transition-all duration-300',
        sidebarCollapsed ? 'left-[72px]' : 'left-[280px]'
      )}>
        {/* Current Page Title (Replacing Breadcrumbs) */}
        <nav className="hidden md:flex items-center flex-shrink-0 min-w-0" aria-label="Current page">
          <span className="text-sm font-semibold text-nexus-textPrimary whitespace-normal max-w-[260px]">
            {breadcrumbItems.find(item => item.href === currentPath)?.label || 'Dashboard'}
          </span>
        </nav>

        {/* Global Search */}
        <div className="relative hidden lg:block flex-shrink-0">
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                onClick={() => setSearchOpen(!searchOpen)}
                className={cn(
                  'relative p-2 rounded-md text-nexus-textSecondary hover:bg-nexus-elevated hover:text-nexus-textPrimary transition-colors',
                  searchOpen && 'bg-nexus-elevated text-nexus-textPrimary'
                )}
                aria-label="Global search"
                aria-expanded={searchOpen}
              >
                <Search className="w-5 h-5" />
              </button>
            </TooltipTrigger>
            <TooltipContent side="bottom" align="end">
              Global Search (Cmd+K)
            </TooltipContent>
          </Tooltip>

          <AnimatePresence>
            {searchOpen && (
              <motion.div
                initial={{ opacity: 0, y: -10, width: 0 }}
                animate={{ opacity: 1, y: 0, width: 320 }}
                exit={{ opacity: 0, y: -10, width: 0 }}
                transition={{ duration: 0.2 }}
                className="absolute right-0 top-full mt-2 z-50"
              >
                <form onSubmit={handleGlobalSearch} className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-nexus-textMuted" />
                  <input
                    type="search"
                    value={globalSearch}
                    onChange={(e) => setGlobalSearch(e.target.value)}
                    placeholder="Search alerts, IPs, hosts, threats..."
                    className="w-full bg-nexus-elevated border border-nexus-border rounded-md px-10 py-2 text-sm text-nexus-textPrimary placeholder:text-nexus-textMuted focus:outline-none focus:ring-2 focus:ring-nexus-primary/50 focus:border-nexus-primary"
                    autoFocus
                  />
                </form>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* System Health Indicator */}
        <Tooltip>
          <TooltipTrigger asChild>
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-md bg-nexus-elevated border border-nexus-border">
              <div className="w-2 h-2 rounded-full bg-nexus-low animate-pulse" />
              <span className="text-xs font-medium text-nexus-textSecondary hidden sm:block whitespace-normal">All Systems Operational</span>
            </div>
          </TooltipTrigger>
          <TooltipContent side="bottom">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-sm">
                <div className="w-2 h-2 rounded-full bg-nexus-low" />
                <span className="whitespace-normal">API Server: Healthy</span>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <div className="w-2 h-2 rounded-full bg-nexus-low" />
                <span className="whitespace-normal">Detection Engine: Running</span>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <div className="w-2 h-2 rounded-full bg-nexus-low" />
                <span className="whitespace-normal">Database: Connected</span>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <div className="w-2 h-2 rounded-full bg-nexus-high" />
                <span className="whitespace-normal">ML Models: 2/3 Active</span>
              </div>
            </div>
          </TooltipContent>
        </Tooltip>

        {/* Demo Mode Badge */}
        <span className="demo-badge hidden sm:inline-flex">
          <AlertTriangle className="w-3 h-3" />
          {DEMO_MODE_LABEL}
        </span>

        {/* Notifications */}
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              onClick={() => setNotificationsOpen(!notificationsOpen)}
              className="relative p-2 rounded-md text-nexus-textSecondary hover:bg-nexus-elevated hover:text-nexus-textPrimary transition-colors"
              aria-label={`Notifications${unreadCount > 0 ? `, ${unreadCount} unread` : ''}`}
              aria-expanded={notificationsOpen}
            >
              <Bell className="w-5 h-5" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 w-5 h-5 flex items-center justify-center text-[10px] font-bold text-white bg-nexus-critical rounded-full">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>
          </TooltipTrigger>
          <TooltipContent side="bottom" align="end">
            Notifications
          </TooltipContent>
        </Tooltip>

        {notificationsOpen && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.15 }}
            className="absolute right-4 top-full mt-2 z-50 w-[360px] bg-nexus-card border border-nexus-border rounded-md overflow-hidden"
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-nexus-border">
              <h3 className="text-sm font-semibold text-nexus-textPrimary">Notifications</h3>
              <button
                onClick={() => setNotificationsOpen(false)}
                className="p-1 rounded-md text-nexus-textMuted hover:text-nexus-textPrimary hover:bg-nexus-elevated transition-colors"
              >
                <ChevronDown className="w-4 h-4" />
              </button>
            </div>
            <div className="max-h-[400px] overflow-y-auto">
              {notifications.length === 0 ? (
                <div className="p-8 text-center text-nexus-textMuted text-sm">No notifications</div>
              ) : (
                notifications.map(notification => (
                  <button
                    key={notification.id}
                    className={cn(
                      'w-full p-4 text-left hover:bg-nexus-elevated/50 transition-colors border-b border-nexus-border/50',
                      !notification.read && 'bg-nexus-primary/5'
                    )}
                  >
                    <div className="flex items-start gap-3">
                      <div className={cn(
                        'w-2 h-2 mt-1.5 flex-shrink-0 rounded-full',
                        notification.severity === 'critical' && 'bg-nexus-critical',
                        notification.severity === 'high' && 'bg-nexus-high',
                        notification.severity === 'info' && 'bg-nexus-primary',
                        notification.severity === 'success' && 'bg-nexus-low'
                      )} />
                      <div className="flex-1 min-w-0">
                        <p className={cn('text-sm font-medium', !notification.read && 'text-nexus-textPrimary', notification.read && 'text-nexus-textSecondary')}>
                          {notification.title}
                        </p>
                        <p className="text-xs text-nexus-textMuted mt-0.5 whitespace-normal">{notification.message}</p>
                        <p className="text-[10px] text-nexus-textMuted mt-1">{notification.time}</p>
                      </div>
                    </div>
                  </button>
                ))
              )}
            </div>
            <div className="px-4 py-3 border-t border-nexus-border">
              <button className="w-full text-sm text-nexus-primary hover:text-nexus-primary/80 font-medium">
                View all notifications
              </button>
            </div>
          </motion.div>
        )}

        {/* Help */}
        <Tooltip>
          <TooltipTrigger asChild>
            <button className="p-2 rounded-md text-nexus-textSecondary hover:bg-nexus-elevated hover:text-nexus-textPrimary transition-colors" aria-label="Help & Documentation">
              <HelpCircle className="w-5 h-5" />
            </button>
          </TooltipTrigger>
          <TooltipContent side="bottom" align="end">Help & Documentation</TooltipContent>
        </Tooltip>

        {/* User Menu */}
        <div className="relative">
          <button
            onClick={() => setUserMenuOpen(!userMenuOpen)}
            className="flex items-center gap-2 p-1.5 rounded-lg hover:bg-nexus-surface-hover transition-colors"
            aria-label="User menu"
            aria-expanded={userMenuOpen}
          >
            <div className="w-8 h-8 rounded-full bg-nexus-primary flex items-center justify-center">
              <User className="w-5 h-5 text-white" />
            </div>
            <span className="hidden sm:block text-sm font-medium text-nexus-textPrimary">Analyst</span>
            <ChevronDown className="w-4 h-4 text-nexus-textMuted hidden sm:block" />
          </button>

          {userMenuOpen && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.15 }}
              className="absolute right-0 top-full mt-2 z-50 w-[220px] bg-nexus-card border border-nexus-border rounded-md overflow-hidden"
            >
              <div className="px-4 py-3 border-b border-nexus-border">
                <p className="text-sm font-medium text-nexus-textPrimary">Security Analyst</p>
                <p className="text-xs text-nexus-textMuted">analyst@nexus-nids.local</p>
              </div>
              <div className="py-1">
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <DropdownMenuContent align="end" className="w-full bg-transparent border-0 shadow-none p-0">
                      <DropdownMenuItem className="px-4 py-2" onClick={() => { setUserMenuOpen(false); }}>Profile</DropdownMenuItem>
                      <DropdownMenuItem className="px-4 py-2" onClick={() => { setUserMenuOpen(false); }}>Settings</DropdownMenuItem>
                      <DropdownMenuSeparator className="my-1" />
                      <DropdownMenuItem className="px-4 py-2 text-nexus-critical" onClick={() => { setUserMenuOpen(false); }}>
                        <LogOut className="w-4 h-4 mr-2" /> Sign Out
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenuTrigger>
                </DropdownMenu>
              </div>
            </motion.div>
          )}
        </div>
      </header>

      {/* Toast Viewport */}
      <ToastViewport>
        {toastState.toasts.map(toast => (
          <Toast key={toast.id} variant={toast.variant} title={toast.title} description={toast.description} />
        ))}
      </ToastViewport>
    </>
  );
}
