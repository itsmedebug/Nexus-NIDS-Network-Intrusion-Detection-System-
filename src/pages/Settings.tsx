// NEXUS NIDS - Settings Page

import * as React from 'react';
import {
  Save,
  RefreshCw,
  Moon,
  Sun,
  Bell,
  Shield,
  Database,
  HelpCircle,
  Globe,
  Brain,
  ExternalLink,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Switch } from '../components/ui/Switch';
import { Select } from '../components/ui/Select';
import { Badge } from '../components/ui/Badge';
import { Label } from '../components/ui/Label';
import { useToastHelpers } from '../hooks/useToast';
import type { AppSettings } from '../types';
import { DEFAULT_SETTINGS, APP_INFO } from '../constants';

export function Settings() {
  const { success } = useToastHelpers();

  const [settings, setSettings] = React.useState<AppSettings>(() => {
    const saved = localStorage.getItem('nexus-settings');
    return saved ? JSON.parse(saved) : DEFAULT_SETTINGS;
  });

  React.useEffect(() => {
    localStorage.setItem('nexus-settings', JSON.stringify(settings));
  }, [settings]);

  // Apply theme from settings to document
  React.useEffect(() => {
    const theme = settings.appearance.theme;
    if (theme === 'light') {
      document.documentElement.classList.remove('dark');
      document.documentElement.classList.add('light');
    } else if (theme === 'dark') {
      document.documentElement.classList.remove('light');
      document.documentElement.classList.add('dark');
    } else {
      // system: remove explicit classes, let OS decide (default dark for this app)
      document.documentElement.classList.remove('light');
      document.documentElement.classList.add('dark');
    }
  }, [settings.appearance.theme]);

  const updateSetting = (path: string[], value: unknown) => {
    setSettings(prev => {
      const newSettings = { ...prev };
      let obj: any = newSettings;
      for (let i = 0; i < path.length - 1; i++) {
        obj = obj[path[i]];
      }
      obj[path[path.length - 1]] = value;
      return newSettings;
    });
  };

  const handleResetDefaults = () => {
    if (confirm('Are you sure you want to reset all settings to default values?')) {
      setSettings(DEFAULT_SETTINGS);
      localStorage.setItem('nexus-settings', JSON.stringify(DEFAULT_SETTINGS));
      success('Settings Reset', 'All settings have been reset to default values');
    }
  };

  const handleSaveChanges = () => {
    localStorage.setItem('nexus-settings', JSON.stringify(settings));
    success('Settings Saved', 'All changes have been applied');
  };

  return (
    <div className="space-y-6 min-w-0">
      {/* Page Header */}
      <div className="page-header min-w-0">
        <div className="min-w-0">
          <h1 className="page-title truncate max-w-[200px]">Settings</h1>
          <p className="page-subtitle mt-1 truncate max-w-[300px]">Configure NEXUS NIDS preferences and behavior</p>
        </div>
        <div className="flex items-center gap-2 min-w-0">
          <Button variant="ghost" size="sm" onClick={handleResetDefaults}>
            <RefreshCw className="w-4 h-4" />
            Reset Defaults
          </Button>
          <Button variant="primary" onClick={handleSaveChanges}>
            <Save className="w-4 h-4" />
            Save Changes
          </Button>
        </div>
      </div>

      <div className="space-y-6 min-w-0">
        {/* General Settings */}
        <Card className="min-w-0">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 whitespace-nowrap">
              <Globe className="w-5 h-5 text-nexus-primary" />
              General Settings
            </CardTitle>
            <CardDescription className="truncate">Application-wide preferences</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 min-w-0">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 min-w-0">
              <div>
                <Label>Application Name</Label>
                <p className="mt-1 text-sm text-nexus-textSecondary bg-nexus-elevated/30 p-2 rounded">{settings.general.appName}</p>
              </div>
              <div>
                <Label>Time Zone</Label>
                <Select
                  options={[
                    { value: 'UTC', label: 'UTC' },
                    { value: 'America/New_York', label: 'Eastern Time' },
                    { value: 'America/Chicago', label: 'Central Time' },
                    { value: 'America/Denver', label: 'Mountain Time' },
                    { value: 'America/Los_Angeles', label: 'Pacific Time' },
                  ]}
                  value={settings.general.timeZone}
                  onValueChange={val => updateSetting(['general', 'timeZone'], val)}
                  className="w-full"
                />
              </div>
              <div>
                <Label>Date Format</Label>
                <Select
                  options={[
                    { value: 'YYYY-MM-DD HH:mm:ss', label: 'YYYY-MM-DD HH:mm:ss (ISO)' },
                    { value: 'MM/DD/YYYY HH:mm:ss', label: 'MM/DD/YYYY HH:mm:ss' },
                    { value: 'DD/MM/YYYY HH:mm:ss', label: 'DD/MM/YYYY HH:mm:ss' },
                  ]}
                  value={settings.general.dateFormat}
                  onValueChange={val => updateSetting(['general', 'dateFormat'], val)}
                  className="w-full"
                />
              </div>
              <div>
                <Label>Language Preference</Label>
                <Select
                  options={[
                    { value: 'en', label: 'English' },
                    { value: 'es', label: 'Spanish' },
                    { value: 'fr', label: 'French' },
                    { value: 'de', label: 'German' },
                  ]}
                  value={settings.general.language}
                  onValueChange={val => updateSetting(['general', 'language'], val)}
                  className="w-full"
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Appearance Settings */}
        <Card className="min-w-0">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 whitespace-nowrap">
              {settings.appearance.theme === 'light' ? <Sun className="w-5 h-5 text-nexus-cyan" /> : <Moon className="w-5 h-5 text-nexus-cyan" />}
              Appearance
            </CardTitle>
            <CardDescription className="truncate">Customize the look and feel of the application</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 min-w-0">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 min-w-0">
              <div className="flex items-center justify-between p-4 bg-nexus-elevated/30 rounded-lg min-w-0">
                <div className="min-w-0">
                  <Label className="text-base font-medium truncate">Dark Theme</Label>
                  <p className="text-sm text-nexus-textMuted truncate">Enable dark mode interface</p>
                </div>
                <Switch
                  checked={settings.appearance.theme === 'dark' || settings.appearance.theme === 'system'}
                  onCheckedChange={checked => updateSetting(['appearance', 'theme'], checked ? 'dark' : 'light')}
                />
              </div>

              <div className="flex items-center justify-between p-4 bg-nexus-elevated/30 rounded-lg min-w-0">
                <div className="min-w-0">
                  <Label className="text-base font-medium truncate">Sidebar Collapsed</Label>
                  <p className="text-sm text-nexus-textMuted truncate">Minimized navigation sidebar by default</p>
                </div>
                <Switch
                  checked={settings.appearance.sidebarCollapsed}
                  onCheckedChange={checked => updateSetting(['appearance', 'sidebarCollapsed'], checked)}
                />
              </div>

              <div className="flex items-center justify-between p-4 bg-nexus-elevated/30 rounded-lg min-w-0">
                <div className="min-w-0">
                  <Label className="text-base font-medium truncate">Table Density</Label>
                  <p className="text-sm text-nexus-textMuted truncate">Compact or comfortable spacing</p>
                </div>
                <Select
                  options={[
                    { value: 'compact', label: 'Compact' },
                    { value: 'comfortable', label: 'Comfortable' },
                    { value: 'spacious', label: 'Spacious' },
                  ]}
                  value={settings.appearance.tableDensity}
                  onValueChange={val => updateSetting(['appearance', 'tableDensity'], val)}
                  className="w-[140px] min-w-0"
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Monitoring Settings */}
        <Card className="min-w-0">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 whitespace-nowrap">
              <Shield className="w-5 h-5 text-nexus-high" />
              Monitoring Preferences
            </CardTitle>
            <CardDescription className="truncate">Configure auto-refresh and simulation settings</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 min-w-0">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 min-w-0">
              <div className="min-w-0">
                <div className="flex items-center justify-between p-4 bg-nexus-elevated/30 rounded-lg min-w-0">
                  <div className="min-w-0">
                    <Label className="text-base font-medium truncate">Auto Refresh</Label>
                    <p className="text-sm text-nexus-textMuted truncate">Automatically refresh data</p>
                  </div>
                  <Switch
                    checked={settings.monitoring.autoRefresh}
                    onCheckedChange={checked => updateSetting(['monitoring', 'autoRefresh'], checked)}
                  />
                </div>
              </div>

              <div className="min-w-0">
                <Label className="truncate">Refresh Interval</Label>
                <Select
                  options={[
                    { value: '1000', label: '1 Second' },
                    { value: '3000', label: '3 Seconds' },
                    { value: '5000', label: '5 Seconds' },
                    { value: '10000', label: '10 Seconds' },
                    { value: '30000', label: '30 Seconds' },
                  ]}
                  value={String(settings.monitoring.refreshInterval)}
                  onValueChange={val => updateSetting(['monitoring', 'refreshInterval'], parseInt(val, 10))}
                  className="w-full min-w-0"
                />
              </div>

              <div className="md:col-span-2 min-w-0">
                <div className="flex items-center justify-between p-4 bg-nexus-elevated/30 rounded-lg min-w-0">
                  <div className="min-w-0">
                    <Label className="text-base font-medium truncate">Demo Simulation</Label>
                    <p className="text-sm text-nexus-textMuted truncate">Enable simulated network data for demonstration</p>
                  </div>
                  <Switch
                    checked={settings.monitoring.demoSimulation}
                    onCheckedChange={checked => updateSetting(['monitoring', 'demoSimulation'], checked)}
                  />
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Alert Preferences */}
        <Card className="min-w-0">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 whitespace-nowrap">
              <Bell className="w-5 h-5 text-nexus-high" />
              Alert Preferences
            </CardTitle>
            <CardDescription className="truncate">Configure alert notification settings</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 min-w-0">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 min-w-0">
              {[
                { key: 'criticalNotifications', label: 'Critical Alerts', detail: 'High priority security events', checked: settings.alerts.criticalNotifications },
                { key: 'highNotifications', label: 'High Alerts', detail: 'Significant security events', checked: settings.alerts.highNotifications },
                { key: 'mediumNotifications', label: 'Medium Alerts', detail: 'Moderate security events', checked: settings.alerts.mediumNotifications },
                { key: 'lowNotifications', label: 'Low Alerts', detail: 'Minor security events', checked: settings.alerts.lowNotifications },
              ].map((alert, i) => (
                <div key={i} className="flex items-center justify-between p-4 bg-nexus-elevated/30 rounded-lg min-w-0">
                  <div className="min-w-0">
                    <Label className="text-sm font-medium truncate">{alert.label}</Label>
                    <p className="text-xs text-nexus-textMuted truncate">{alert.detail}</p>
                  </div>
                  <Switch
                    checked={alert.checked}
                    onCheckedChange={checked => updateSetting(['alerts', alert.key], checked)}
                  />
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Detection Preferences */}
        <Card className="min-w-0">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 whitespace-nowrap">
              <Brain className="w-5 h-5 text-nexus-purple" />
              Detection Preferences
            </CardTitle>
            <CardDescription className="truncate">Configure AI threat detection settings</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 min-w-0">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 min-w-0">
              <div className="min-w-0">
                <Label className="truncate">Default Detection Model</Label>
                <Select
                  options={[
                    { value: 'RandomForest', label: 'Random Forest Classifier' },
                    { value: 'XGBoost', label: 'XGBoost Gradient Boosting' },
                    { value: 'MLP', label: 'Deep Learning MLP' },
                  ]}
                  value={settings.detection.defaultModel}
                  onValueChange={val => updateSetting(['detection', 'defaultModel'], val)}
                  className="w-full min-w-0"
                />
              </div>

              <div className="flex items-center justify-between p-4 bg-nexus-elevated/30 rounded-lg min-w-0">
                <div className="min-w-0">
                  <Label className="text-base font-medium truncate">Show Confidence Score</Label>
                  <p className="text-sm text-nexus-textMuted truncate">Display prediction confidence percentages</p>
                </div>
                <Switch
                  checked={settings.detection.showConfidence}
                  onCheckedChange={checked => updateSetting(['detection', 'showConfidence'], checked)}
                />
              </div>

              <div className="flex items-center justify-between p-4 bg-nexus-elevated/30 rounded-lg min-w-0">
                <div className="min-w-0">
                  <Label className="text-base font-medium truncate">Show Feature Importance</Label>
                  <p className="text-sm text-nexus-textMuted truncate">Display SHAP-style explanations</p>
                </div>
                <Switch
                  checked={settings.detection.showFeatureImportance}
                  onCheckedChange={checked => updateSetting(['detection', 'showFeatureImportance'], checked)}
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Data Management */}
        <Card className="min-w-0">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 whitespace-nowrap">
              <Database className="w-5 h-5 text-nexus-cyan" />
              Data Management
            </CardTitle>
            <CardDescription className="truncate">Manage application data and preferences</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 min-w-0">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 min-w-0">
              <Button variant="outline" className="w-full min-w-0" onClick={() => {
                localStorage.removeItem('nexus-settings');
                success('Settings Cleared', 'Saved preferences have been cleared');
              }}>
                <Database className="w-4 h-4 flex-shrink-0" />
                <span className="truncate">Clear Demo Data</span>
              </Button>

              <Button variant="outline" className="w-full min-w-0" onClick={() => {
                navigator.clipboard.writeText(JSON.stringify(settings, null, 2));
                success('Settings Copied', 'Settings JSON copied to clipboard');
              }}>
                <ExternalLink className="w-4 h-4 flex-shrink-0" />
                <span className="truncate">Export Settings</span>
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* About Section */}
        <Card className="min-w-0">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 whitespace-nowrap">
              <HelpCircle className="w-5 h-5 text-nexus-textMuted" />
              About NEXUS NIDS
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 min-w-0">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 min-w-0">
              <div className="space-y-3 min-w-0">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-nexus-textMuted uppercase tracking-wider truncate">Product Name</p>
                  <p className="text-nexus-textPrimary font-semibold truncate">{APP_INFO.name}</p>
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-medium text-nexus-textMuted uppercase tracking-wider truncate">Version</p>
                  <p className="text-nexus-textPrimary truncate">{APP_INFO.version}</p>
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-medium text-nexus-textMuted uppercase tracking-wider truncate">Full Name</p>
                  <p className="text-nexus-textPrimary text-sm truncate">{APP_INFO.fullName}</p>
                </div>
              </div>
              <div className="space-y-3 min-w-0">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-nexus-textMuted uppercase tracking-wider truncate">Technology Stack</p>
                  <ul className="text-sm text-nexus-textSecondary space-y-1 min-w-0">
                    {APP_INFO.techStack.map(tech => (
                      <li key={tech} className="flex items-center gap-2 min-w-0">
                        <div className="w-1.5 h-1.5 bg-nexus-primary rounded-full flex-shrink-0" />
                        <span className="truncate">{tech}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-medium text-nexus-textMuted uppercase tracking-wider truncate">Demo Mode</p>
                  <div className="flex items-center gap-2 mt-1 min-w-0">
                    <Badge variant="status" status="Active">Active</Badge>
                    <span className="text-xs text-nexus-textMuted truncate">Simulated Data</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-nexus-border min-w-0">
              <p className="text-xs text-nexus-textMuted truncate max-w-lg">
                NEXUS NIDS is a demo application. All data shown is simulated.
                Built for academic demonstration purposes only.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}