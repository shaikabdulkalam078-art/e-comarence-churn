import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import Home from './pages/Home.jsx';
import CompanyComingSoon from './pages/churniq/CompanyComingSoon.jsx';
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
        <Route path="/company" element={<CompanyComingSoon />} />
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
