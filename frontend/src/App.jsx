import React, { useEffect, useState } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { api } from './api/client';
import Layout from './components/Layout';
import AboutProjectPage from './pages/AboutProjectPage';
import DashboardPage from './pages/DashboardPage';
import DataManagementPage from './pages/DataManagementPage';
import GeographicAnalysisPage from './pages/GeographicAnalysisPage';
import HBaseExplorerPage from './pages/HBaseExplorerPage';
import MigrationPatternsPage from './pages/MigrationPatternsPage';
import PatternDiscoveryPage from './pages/PatternDiscoveryPage';
import ReportsPage from './pages/ReportsPage';
import SpeciesAnalysisPage from './pages/SpeciesAnalysisPage';
import WildlifeDataPage from './pages/WildlifeDataPage';

export default function App() {
  const [systemStatus, setSystemStatus] = useState({
    active_mode: 'demo',
    is_demo: true,
    hbase_verified: false,
  });

  const refreshStatus = async () => {
    try {
      const res = await api.getHBaseStatus();
      setSystemStatus(res);
    } catch {
      // Backend might be restarting; retain previous status safely
    }
  };

  useEffect(() => {
    refreshStatus();
  }, []);

  return (
    <BrowserRouter>
      <Layout systemStatus={systemStatus} onRefreshStatus={refreshStatus}>
        <Routes>
          <Route path="/" element={<DashboardPage systemStatus={systemStatus} />} />
          <Route path="/wildlife" element={<WildlifeDataPage systemStatus={systemStatus} />} />
          <Route path="/species" element={<SpeciesAnalysisPage systemStatus={systemStatus} />} />
          <Route path="/migration" element={<MigrationPatternsPage systemStatus={systemStatus} />} />
          <Route path="/geographic" element={<GeographicAnalysisPage systemStatus={systemStatus} />} />
          <Route path="/patterns" element={<PatternDiscoveryPage systemStatus={systemStatus} />} />
          <Route path="/data-management" element={<DataManagementPage systemStatus={systemStatus} />} />
          <Route
            path="/hbase"
            element={<HBaseExplorerPage systemStatus={systemStatus} onRefreshStatus={refreshStatus} />}
          />
          <Route path="/reports" element={<ReportsPage systemStatus={systemStatus} />} />
          <Route path="/about" element={<AboutProjectPage />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  );
}
