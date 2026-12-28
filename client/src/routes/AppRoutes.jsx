import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import DashboardLayout from '@/layouts/DashboardLayout';
import AuthLayout from '@/layouts/AuthLayout';
import { ProtectedRoute } from '@/components/common/ProtectedRoute';
import LoginPage from '@/pages/auth/LoginPage';
import RegisterPage from '@/pages/auth/RegisterPage';
import TenantOnboardingPage from '@/pages/auth/TenantOnboardingPage';
import DashboardPage from '@/pages/DashboardPage';

import StaffPage from '@/pages/staff/StaffPage';

import BuildingsPage from '@/pages/buildings/BuildingsPage';
import BuildingDetailPage from '@/pages/buildings/BuildingDetailPage';
import UnitsPage from '@/pages/units/UnitsPage';

import TenantsPage from '@/pages/tenants/TenantsPage';
import NewTenantPage from '@/pages/tenants/NewTenantPage';
import TenantDetailPage from '@/pages/tenants/TenantDetailPage';

import AgreementsPage from '@/pages/agreements/AgreementsPage';
import MoveInWizardPage from '@/pages/agreements/MoveInWizardPage';
import AgreementDetailPage from '@/pages/agreements/AgreementDetailPage';

import BillTypesPage from '@/pages/billing/BillTypesPage';
import MeterReadingsPage from '@/pages/billing/MeterReadingsPage';
import InvoicesPage from '@/pages/billing/InvoicesPage';
import InvoiceDetailPage from '@/pages/billing/InvoiceDetailPage';
import PaymentsPage from '@/pages/billing/PaymentsPage';
import DuesPage from '@/pages/billing/DuesPage';
import ExpensesPage from '@/pages/expenses/ExpensesPage';
import OperationsPage from '@/pages/operations/OperationsPage';
import ActivityLogsPage from '@/pages/operations/ActivityLogsPage';
import ReportsPage from '@/pages/reports/ReportsPage';

import TenantLayout from '@/layouts/TenantLayout';
import TenantDashboardPage from '@/pages/portal/TenantDashboardPage';
import TenantInvoicesPage from '@/pages/portal/TenantInvoicesPage';
import TenantServiceDeskPage from '@/pages/portal/TenantServiceDeskPage';
import TenantSelfOnboardingPage from '@/pages/portal/TenantSelfOnboardingPage';
import SuperAdminPage from '@/pages/superAdmin/SuperAdminPage';
import SuperAdminLoginPage from '@/pages/superAdmin/SuperAdminLoginPage';
import LicensePage from '@/pages/settings/LicensePage';
import { useAuth } from '@/context/AuthContext';

function RootRedirect() {
  const { user, isAuthenticated, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (user?.role === 'SUPER_ADMIN') {
    return <Navigate to="/super-admin" replace />;
  }
  if (user?.role === 'TENANT') {
    if (user.tenant_status !== 'ACTIVE') {
      return <Navigate to="/portal/onboarding" replace />;
    }
    return <Navigate to="/portal/dashboard" replace />;
  }
  return <Navigate to="/dashboard" replace />;
}

export default function AppRoutes() {
  return (
    <Routes>
      {/* Smart Root Redirect */}
      <Route path="/" element={<RootRedirect />} />

      {/* Public Auth Routes */}
      <Route element={<AuthLayout />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/invite" element={<TenantOnboardingPage />} />
      </Route>

      {/* Protected Owner / Manager Dashboard Routes */}
      <Route
        element={
          <ProtectedRoute roles={['OWNER', 'MANAGER']}>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/buildings" element={<BuildingsPage />} />
        <Route path="/buildings/:id" element={<BuildingDetailPage />} />
        <Route path="/units" element={<UnitsPage />} />
        <Route path="/tenants" element={<TenantsPage />} />
        <Route path="/tenants/new" element={<NewTenantPage />} />
        <Route path="/tenants/:id" element={<TenantDetailPage />} />
        <Route path="/agreements" element={<AgreementsPage />} />
        <Route path="/agreements/:id" element={<AgreementDetailPage />} />
        <Route path="/move-in" element={<MoveInWizardPage />} />

        {/* Billing & Meter Routes (AP-09 to AP-15) */}
        <Route path="/billing/bill-types" element={<BillTypesPage />} />
        <Route path="/billing/meter-readings" element={<MeterReadingsPage />} />
        <Route path="/billing/invoices" element={<InvoicesPage />} />
        <Route path="/billing/invoices/:id" element={<InvoiceDetailPage />} />
        <Route path="/billing/payments" element={<PaymentsPage />} />
        <Route path="/billing/dues" element={<DuesPage />} />
        <Route path="/expenses" element={<ExpensesPage />} />
        <Route path="/operations" element={<OperationsPage />} />
        <Route path="/operations/*" element={<OperationsPage />} />
        <Route path="/reports" element={<ReportsPage />} />
        <Route
          path="/staff"
          element={
            <ProtectedRoute roles={['OWNER']}>
              <StaffPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/activity-log"
          element={
            <ProtectedRoute roles={['OWNER']}>
              <ActivityLogsPage />
            </ProtectedRoute>
          }
        />
        <Route path="/settings/license" element={<LicensePage />} />
      </Route>

      {/* Super Admin Dedicated Login */}
      <Route path="/super-admin/login" element={<SuperAdminLoginPage />} />

      {/* Protected Super Admin Route */}
      <Route
        path="/super-admin"
        element={
          <ProtectedRoute roles={['SUPER_ADMIN']}>
            <SuperAdminPage />
          </ProtectedRoute>
        }
      />

      {/* Protected Tenant Portal Routes (AP-20) */}
      <Route
        path="/portal"
        element={
          <ProtectedRoute roles={['TENANT', 'OWNER']}>
            <TenantLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<RootRedirect />} />
        <Route path="onboarding" element={<TenantSelfOnboardingPage />} />
        <Route path="dashboard" element={<TenantDashboardPage />} />
        <Route path="invoices" element={<TenantInvoicesPage />} />
        <Route path="service-desk" element={<TenantServiceDeskPage />} />
      </Route>

      {/* Fallback */}
      <Route path="*" element={<RootRedirect />} />
    </Routes>
  );
}

