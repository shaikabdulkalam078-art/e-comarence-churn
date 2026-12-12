import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import Home from './pages/Home.jsx';
import CompanyLayout from './pages/company/CompanyLayout.jsx';
import CompanyDashboard from './pages/company/CompanyDashboard.jsx';
import CompanyCustomers from './pages/company/CompanyCustomers.jsx';
import CompanyCustomerDetail from './pages/company/CompanyCustomerDetail.jsx';
import CompanyAnalytics from './pages/company/CompanyAnalytics.jsx';
import CompanyPredictions from './pages/company/CompanyPredictions.jsx';
import CompanyRetention from './pages/company/CompanyRetention.jsx';
import CompanyOffers from './pages/company/CompanyOffers.jsx';
import CompanyReports from './pages/company/CompanyReports.jsx';
import CompanySettings from './pages/company/CompanySettings.jsx';
import CompanyLogin from './pages/company/CompanyLogin.jsx';
import SupermarketLayout from './pages/churniq/SupermarketLayout.jsx';
import SupermarketHome from './pages/churniq/SupermarketHome.jsx';
import CustomerRegistration from './pages/churniq/CustomerRegistration.jsx';
import CustomerSearch from './pages/churniq/CustomerSearch.jsx';
import SupermarketDashboard from './pages/churniq/SupermarketDashboard.jsx';
import ChurnPrediction from './pages/churniq/ChurnPrediction.jsx';
import SmartOffers from './pages/churniq/SmartOffers.jsx';
import SupermarketOverview from './pages/churniq/SupermarketOverview.jsx';
import './churniq.css';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/company" element={<CompanyLayout />}>
          <Route index element={<CompanyDashboard />} />
          <Route path="dashboard" element={<Navigate to="/company" replace />} />
          <Route path="customers" element={<CompanyCustomers />} />
          <Route path="customers/:customerId" element={<CompanyCustomerDetail />} />
          <Route path="analytics" element={<CompanyAnalytics />} />
          <Route path="predictions" element={<CompanyPredictions />} />
          <Route path="retention" element={<CompanyRetention />} />
          <Route path="offers" element={<CompanyOffers />} />
          <Route path="reports" element={<CompanyReports />} />
          <Route path="settings" element={<CompanySettings />} />
          <Route path="login" element={<CompanyLogin />} />
        </Route>
        <Route path="/supermarket" element={<SupermarketLayout />}>
          <Route index element={<SupermarketHome />} />
          <Route path="customers/new" element={<CustomerRegistration />} />
          <Route path="customers/search" element={<CustomerSearch />} />
          <Route path="dashboard" element={<SupermarketDashboard />} />
          <Route path="analytics" element={<SupermarketDashboard />} />
          <Route path="churn" element={<ChurnPrediction />} />
          <Route path="offers" element={<SmartOffers />} />
          <Route path="overview" element={<SupermarketOverview />} />
        </Route>
        <Route path="/overview" element={<Navigate to="/supermarket/overview" replace />} />
        <Route path="/admin/*" element={<Navigate to="/supermarket/dashboard" replace />} />
        <Route path="/market/*" element={<Navigate to="/supermarket" replace />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
