// NEXUS NIDS - Sidebar Component
// Enterprise workstation design — clean navigation, tooltips only when collapsed,
// restrained hover states, professional typography

import { NavLink, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard,
  Activity,
  Database,
  Brain,
  AlertTriangle,
  AlertCircle,
  GitBranch,
  BarChart3,
  FileText,
  Settings,
  ChevronLeft,
  ChevronRight,
  Shield,
  Zap,
} from 'lucide-react';
import { cn } from '../../utils';
import { Tooltip, TooltipContent, TooltipTrigger } from '../../components/ui/Tooltip';

interface SidebarProps {
  collapsed: boolean;
  onToggle: () => void;
}

const navigationItems = [
  {
    label: 'Overview',
    href: '/',
    icon: LayoutDashboard,
    description: 'Security Command Center',
  },
  {
    label: 'Live Monitoring',
    href: '/monitoring',
    icon: Activity,
    description: 'Real-time network traffic',
  },
  {
    label: 'Connected Devices',
    href: '/devices',
    icon: Shield,
    description: 'SOC device inventory',
  },
  {
    label: 'Dataset Management',
    href: '/datasets',
    icon: Database,
    description: 'Manage training datasets',
  },
  {
    label: 'AI Threat Detection',
    href: '/detection',
    icon: Brain,
    description: 'ML-powered threat analysis',
  },
  {
    label: 'Threat Analysis',
    href: '/threats',
    icon: AlertTriangle,
    description: 'Investigate threats',
  },
  {
    label: 'Security Alerts',
    href: '/alerts',
    icon: AlertCircle,
    description: 'Manage security incidents',
  },
  {
    label: 'Network Topology',
    href: '/topology',
    icon: GitBranch,
    description: 'Network map & visualization',
  },
  {
    label: 'Model Performance',
    href: '/models',
    icon: BarChart3,
    description: 'ML model evaluation',
  },
  {
    label: 'Reports',
    href: '/reports',
    icon: FileText,
    description: 'Generate security reports',
  },
  {
    label: 'Settings',
    href: '/settings',
    icon: Settings,
    description: 'Application preferences',
  },
] as const;

export function Sidebar({ collapsed, onToggle }: SidebarProps) {
  const location = useLocation();

  return (
    <aside
      className={cn(
        'fixed left-0 top-0 z-40 h-screen bg-nexus-sidebar border-r border-nexus-border flex flex-col transition-all duration-300 overflow-hidden',
        collapsed ? 'w-[72px]' : 'w-[280px]'
      )}
    >
      {/* Logo Section */}
      <div className="flex items-center justify-between h-16 px-4 border-b border-nexus-border flex-shrink-0">
        <div className="flex items-center gap-3 flex-shrink-0">
          <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-nexus-primary relative overflow-hidden flex-shrink-0">
            <Shield className="w-6 h-6 text-white" />
          </div>
          <AnimatePresence mode="wait">
            {!collapsed && (
              <motion.div
                key="logo-text"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.2 }}
                className="overflow-hidden"
              >
                <div className="flex flex-col min-w-0">
                  <span className="text-xl font-bold text-nexus-textPrimary tracking-tight whitespace-nowrap">NEXUS</span>
                  <span className="text-xs text-nexus-textMuted uppercase tracking-wider whitespace-nowrap">NIDS</span>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
        <button
          onClick={onToggle}
          className={cn(
            'p-2 rounded-lg text-nexus-textSecondary hover:bg-nexus-elevated hover:text-nexus-textPrimary transition-colors flex-shrink-0',
            collapsed && 'ml-auto'
          )}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          aria-expanded={!collapsed}
        >
          {collapsed ? <ChevronRight className="w-5 h-5 flex-shrink-0" /> : <ChevronLeft className="w-5 h-5 flex-shrink-0" />}
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto" role="navigation" aria-label="Main navigation">
        <AnimatePresence mode="wait">
          {!collapsed && (
            <motion.div
              key="nav-label"
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.15 }}
              className="px-3 py-2 text-[10px] font-semibold text-nexus-textMuted uppercase tracking-tighter"
            >
              MAIN NAVIGATION
            </motion.div>
          )}
        </AnimatePresence>

        {navigationItems.map((item) => {
          const Icon = item.icon;
          const isActive = location.pathname === item.href || (item.href !== '/' && location.pathname.startsWith(item.href));

          const navContent = (
            <NavLink
              to={item.href}
              className={({ isActive: active }) => cn(
                collapsed ? 'sidebar-link-collapsed' : 'sidebar-link',
                active ? 'sidebar-link-active' : ''
              )}
              title={collapsed ? undefined : item.description}
              aria-current={isActive ? 'page' : undefined}
            >
              <div className="flex items-center gap-3 rounded-lg text-sm font-medium min-w-0">
                <div className="w-10 flex-shrink-0">
                  <Icon className="w-5 h-5 flex-shrink-0" aria-hidden="true" />
                </div>
                <AnimatePresence mode="wait">
                  {!collapsed && (
                    <motion.span
                      key="label"
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -10 }}
                      transition={{ duration: 0.15 }}
                      className="truncate flex-1 min-w-0"
                    >
                      {item.label}
                    </motion.span>
                  )}
                </AnimatePresence>
                {isActive && (
                  <div className="w-[3px] bg-nexus-primary rounded-r-lg flex-shrink-0" />
                )}
              </div>
            </NavLink>
          );

          if (collapsed) {
            return (
              <Tooltip key={item.label} disableHoverableContent={true}>
                <TooltipTrigger asChild>
                  {navContent}
                </TooltipTrigger>
                <TooltipContent side="right" align="center" className="bg-nexus-card border border-nexus-border">
                  <div className="font-medium">{item.label}</div>
                  <div className="text-xs text-nexus-textSecondary">{item.description}</div>
                </TooltipContent>
              </Tooltip>
            );
          }

          return <div key={item.label}>{navContent}</div>;
        })}
      </nav>

      {/* Footer */}
      <div className="p-4 border-t border-nexus-border flex-shrink-0">
        <AnimatePresence mode="wait">
          {!collapsed && (
            <motion.div
              key="footer"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 20 }}
              transition={{ duration: 0.2 }}
            >
              <div className="flex items-center gap-3 p-3 rounded-lg bg-nexus-elevated/50 border border-nexus-border min-w-0">
                <Zap className="w-5 h-5 text-nexus-high flex-shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-medium text-nexus-textPrimary truncate">Demo Mode Active</p>
                  <p className="text-[11px] text-nexus-textMuted truncate">Simulated data for presentation</p>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
        <div className={cn('mt-3 text-center text-[10px] text-nexus-textMuted uppercase tracking-wider', collapsed && 'hidden')}>
          NEXUS NIDS v1.0.0
        </div>
      </div>
    </aside>
  );
}
