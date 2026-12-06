import { Navigate, Route, Routes } from 'react-router-dom';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import ForgotPasswordPage from './pages/ForgotPasswordPage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import ReceiptPage from './pages/ReceiptPage.jsx';
import RegisterPage from './pages/RegisterPage.jsx';
import ResetPasswordPage from './pages/ResetPasswordPage.jsx';
import TrackBookingPage from './pages/TrackBookingPage.jsx';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/login" replace />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/reset-password/:token" element={<ResetPasswordPage />} />
      <Route path="/track" element={<TrackBookingPage />} />
      <Route path="/track/:trackingNumber" element={<TrackBookingPage />} />

      <Route
        path="/dashboard"
        element={
          <ProtectedRoute allowedRoles={['customer', 'provider', 'admin']}>
            <DashboardPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/receipt/:bookingId"
        element={
          <ProtectedRoute allowedRoles={['customer', 'provider', 'admin']}>
            <ReceiptPage />
          </ProtectedRoute>
        }
      />

      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}
