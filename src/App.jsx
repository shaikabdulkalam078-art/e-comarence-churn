import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import Home from './pages/Home.jsx';
import AdminLayout from './pages/admin/AdminLayout.jsx';
import MarketAdminPage from './pages/admin/MarketAdminPage.jsx';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/market/*" element={<Navigate to="/admin" replace />} />

        <Route path="/login" element={<Navigate to="/market" replace />} />

        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<MarketAdminPage section="overview" />} />
          <Route path="customers" element={<MarketAdminPage section="customers" />} />
          <Route path="customers/:customerId" element={<MarketAdminPage section="customers" />} />
          <Route path="visits" element={<MarketAdminPage section="visits" />} />
          <Route path="purchases" element={<MarketAdminPage section="purchases" />} />
          <Route path="intelligence" element={<MarketAdminPage section="intelligence" />} />
          <Route path="offers" element={<MarketAdminPage section="offers" />} />
          <Route path="approvals" element={<MarketAdminPage section="approvals" />} />
          <Route path="history" element={<MarketAdminPage section="history" />} />
          <Route path="reports" element={<MarketAdminPage section="reports" />} />
          <Route path="analytics" element={<MarketAdminPage section="reports" />} />
          <Route path="at-risk" element={<MarketAdminPage section="intelligence" />} />
          <Route path="settings" element={<MarketAdminPage section="settings" />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}