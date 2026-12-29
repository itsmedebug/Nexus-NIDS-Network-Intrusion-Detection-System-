import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { MainLayout } from './components/layout/MainLayout';
import { Overview } from './pages/Overview';
import { LiveMonitoring } from './pages/LiveMonitoring';
import { ConnectedDevices } from './pages/ConnectedDevices';
import { DatasetManagement } from './pages/DatasetManagement';
import { AIThreatDetection } from './pages/AIThreatDetection';
import { ThreatAnalysis } from './pages/ThreatAnalysis';
import { SecurityAlerts } from './pages/SecurityAlerts';
import { NetworkTopology } from './pages/NetworkTopology';
import { ModelPerformance } from './pages/ModelPerformance';
import { Reports } from './pages/Reports';
import { Settings } from './pages/Settings';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<MainLayout />}>
          <Route index element={<Overview />} />
          <Route path="monitoring" element={<LiveMonitoring />} />
          <Route path="devices" element={<ConnectedDevices />} />
          <Route path="datasets" element={<DatasetManagement />} />
          <Route path="detection" element={<AIThreatDetection />} />
          <Route path="threats" element={<ThreatAnalysis />} />
          <Route path="threats/:id" element={<ThreatAnalysis />} />
          <Route path="alerts" element={<SecurityAlerts />} />
          <Route path="alerts/:id" element={<SecurityAlerts />} />
          <Route path="topology" element={<NetworkTopology />} />
          <Route path="models" element={<ModelPerformance />} />
          <Route path="reports" element={<Reports />} />
          <Route path="settings" element={<Settings />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;