// src/App.jsx
import React, { Suspense, lazy } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import ProtectedRoute from './components/shared/ProtectedRoute';
import { LoadingScreen } from './components/shared/UI';

// =============================================
// Lazy-loaded pages — تحسين الأداء
// =============================================
// Auth
const LoginPage        = lazy(() => import('./pages/LoginPage'));
const RegisterPage     = lazy(() => import('./pages/RegisterPage'));
const VerifyOtpPage    = lazy(() => import('./pages/VerifyOtpPage'));

// Client
const ClientHomePage      = lazy(() => import('./pages/client/ClientHomePage'));
const ClientShipmentsPage = lazy(() => import('./pages/client/ClientShipmentsPage'));
const NewShipmentPage     = lazy(() => import('./pages/client/NewShipmentPage'));
const ShipmentDetailPage  = lazy(() => import('./pages/client/ShipmentDetailPage'));

// Driver
const DriverHomePage         = lazy(() => import('./pages/driver/DriverHomePage'));
const DriverAvailablePage    = lazy(() => import('./pages/driver/DriverAvailablePage'));
const DriverShipmentsPage    = lazy(() => import('./pages/driver/DriverShipmentsPage'));
const DriverShipmentDetail   = lazy(() => import('./pages/driver/DriverShipmentDetail'));
const DriverProfilePage      = lazy(() => import('./pages/driver/DriverProfilePage'));

// Admin
const AdminDashboard   = lazy(() => import('./pages/admin/AdminDashboard'));
const AdminDrivers     = lazy(() => import('./pages/admin/AdminDrivers'));
const AdminShipments   = lazy(() => import('./pages/admin/AdminShipments'));

const App = () => {
  return (
    <Suspense fallback={<LoadingScreen />}>
      <Routes>
        {/* Public */}
        <Route path="/login"       element={<LoginPage />} />
        <Route path="/register"    element={<RegisterPage />} />
        <Route path="/verify-otp"  element={<VerifyOtpPage />} />

        {/* Client */}
        <Route
          path="/client"
          element={
            <ProtectedRoute roles={['CLIENT']}>
              <ClientHomePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/client/shipments"
          element={
            <ProtectedRoute roles={['CLIENT']}>
              <ClientShipmentsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/client/new-shipment"
          element={
            <ProtectedRoute roles={['CLIENT']}>
              <NewShipmentPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/client/shipments/:id"
          element={
            <ProtectedRoute roles={['CLIENT']}>
              <ShipmentDetailPage />
            </ProtectedRoute>
          }
        />

        {/* Driver */}
        <Route
          path="/driver"
          element={
            <ProtectedRoute roles={['DRIVER']}>
              <DriverHomePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/driver/available"
          element={
            <ProtectedRoute roles={['DRIVER']}>
              <DriverAvailablePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/driver/shipments"
          element={
            <ProtectedRoute roles={['DRIVER']}>
              <DriverShipmentsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/driver/shipments/:id"
          element={
            <ProtectedRoute roles={['DRIVER']}>
              <DriverShipmentDetail />
            </ProtectedRoute>
          }
        />
        <Route
          path="/driver/profile"
          element={
            <ProtectedRoute roles={['DRIVER']}>
              <DriverProfilePage />
            </ProtectedRoute>
          }
        />

        {/* Admin */}
        <Route
          path="/admin"
          element={
            <ProtectedRoute roles={['ADMIN']}>
              <AdminDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/drivers"
          element={
            <ProtectedRoute roles={['ADMIN']}>
              <AdminDrivers />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/shipments"
          element={
            <ProtectedRoute roles={['ADMIN']}>
              <AdminShipments />
            </ProtectedRoute>
          }
        />

        {/* Redirects */}
        <Route path="/"  element={<Navigate to="/login" replace />} />
        <Route path="*"  element={<NotFound />} />
      </Routes>
    </Suspense>
  );
};

const NotFound = () => (
  <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-gray-50 text-center px-4">
    <div className="text-6xl">🚛</div>
    <h1 className="text-2xl font-bold text-gray-800">الصفحة غير موجودة</h1>
    <p className="text-gray-500">هذا المسار غير موجود في ناقل</p>
    <a href="/" className="btn-primary px-6 py-3 rounded-xl text-white bg-primary-900 font-semibold">
      العودة للرئيسية
    </a>
  </div>
);

export default App;
