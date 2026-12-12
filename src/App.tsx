import React from 'react';
import { LayoutShell } from './components/LayoutShell';
import { RewardIQProvider, useRewardIQ } from './context/RewardIQContext';
import { AIAssistantPage } from './pages/AIAssistantPage';
import { AIRecommendationsPage } from './pages/AIRecommendationsPage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { AutomationCenterPage } from './pages/AutomationCenterPage';
import { CampaignsPage } from './pages/CampaignsPage';
import { EmployeeDetailPage } from './pages/EmployeeDetailPage';
import { EmployeesPage } from './pages/EmployeesPage';
import { NotificationsPage } from './pages/NotificationsPage';
import { OverviewPage } from './pages/OverviewPage';
import { RewardsCataloguePage } from './pages/RewardsCataloguePage';
import { SettingsPage } from './pages/SettingsPage';

function PageRouter() {
  const { activePage } = useRewardIQ();

  switch (activePage) {
    case 'overview':
      return <OverviewPage />;
    case 'employees':
      return <EmployeesPage />;
    case 'employee-detail':
      return <EmployeeDetailPage />;
    case 'rewards-catalogue':
      return <RewardsCataloguePage />;
    case 'campaigns':
      return <CampaignsPage />;
    case 'ai-recommendations':
      return <AIRecommendationsPage />;
    case 'analytics':
      return <AnalyticsPage />;
    case 'ai-assistant':
      return <AIAssistantPage />;
    case 'automation-center':
      return <AutomationCenterPage />;
    case 'notifications':
      return <NotificationsPage />;
    case 'settings':
      return <SettingsPage />;
    default:
      return <OverviewPage />;
  }
}

export default function App() {
  return (
    <RewardIQProvider>
      <LayoutShell>
        <PageRouter />
      </LayoutShell>
    </RewardIQProvider>
  );
}
