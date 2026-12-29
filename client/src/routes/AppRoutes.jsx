import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import DashboardLayout from '@/layouts/DashboardLayout';
import AuthLayout from '@/layouts/AuthLayout';
import { ProtectedRoute } from '@/components/common/ProtectedRoute';
import LandingPage from '@/pages/LandingPage';
import LoginPage from '@/pages/auth/LoginPage';
import RegisterPage from '@/pages/auth/RegisterPage';
import TenantOnboardingPage from '@/pages/auth/TenantOnboardingPage';
import DashboardPage from '@/pages/DashboardPage';
import ProfilePage from '@/pages/ProfilePage';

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
import TenantLeasePage from '@/pages/portal/TenantLeasePage';
import TenantProfilePage from '@/pages/portal/TenantProfilePage';
import TenantInvoicesPage from '@/pages/portal/TenantInvoicesPage';
import TenantServiceDeskPage from '@/pages/portal/TenantServiceDeskPage';
import TenantSelfOnboardingPage from '@/pages/portal/TenantSelfOnboardingPage';
import SuperAdminPage from '@/pages/superAdmin/SuperAdminPage';
import SuperAdminLoginPage from '@/pages/superAdmin/SuperAdminLoginPage';
import LicensePage from '@/pages/settings/LicensePage';
import { useAuth } from '@/context/AuthContext';
import { getDefaultRouteForUser } from '@/lib/utils';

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
  return <Navigate to={getDefaultRouteForUser(user)} replace />;
}

export default function AppRoutes() {
  return (
    <Routes>
      {/* Public Commercial Landing Page */}
      <Route path="/" element={<LandingPage />} />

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
        <Route path="/profile" element={<ProfilePage />} />
        <Route
          path="/buildings"
          element={
            <ProtectedRoute permission="building.manage">
              <BuildingsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/buildings/:id"
          element={
            <ProtectedRoute permission="building.manage">
              <BuildingDetailPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/units"
          element={
            <ProtectedRoute permission="unit.manage">
              <UnitsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/tenants"
          element={
            <ProtectedRoute permission="tenant.manage">
              <TenantsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/tenants/new"
          element={
            <ProtectedRoute permission="tenant.manage">
              <NewTenantPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/tenants/:id"
          element={
            <ProtectedRoute permission="tenant.manage">
              <TenantDetailPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/agreements"
          element={
            <ProtectedRoute permission="agreement.manage">
              <AgreementsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/agreements/:id"
          element={
            <ProtectedRoute permission="agreement.manage">
              <AgreementDetailPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/move-in"
          element={
            <ProtectedRoute permission="agreement.manage">
              <MoveInWizardPage />
            </ProtectedRoute>
          }
        />

        {/* Billing & Meter Routes (AP-09 to AP-15) */}
        <Route
          path="/billing/bill-types"
          element={
            <ProtectedRoute roles={['OWNER']}>
              <BillTypesPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/billing/meter-readings"
          element={
            <ProtectedRoute permission="meter.enter">
              <MeterReadingsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/billing/invoices"
          element={
            <ProtectedRoute permission="invoice.manage">
              <InvoicesPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/billing/invoices/:id"
          element={
            <ProtectedRoute permission="invoice.manage">
              <InvoiceDetailPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/billing/payments"
          element={
            <ProtectedRoute permission="payment.collect">
              <PaymentsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/billing/dues"
          element={
            <ProtectedRoute permission="invoice.manage">
              <DuesPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/expenses"
          element={
            <ProtectedRoute permission="expense.manage">
              <ExpensesPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/operations"
          element={
            <ProtectedRoute permission={['maintenance.manage', 'complaint.manage', 'notice.manage']}>
              <OperationsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/operations/maintenance"
          element={
            <ProtectedRoute permission="maintenance.manage">
              <OperationsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/operations/mechanics"
          element={
            <ProtectedRoute permission="maintenance.manage">
              <OperationsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/operations/complaints"
          element={
            <ProtectedRoute permission="complaint.manage">
              <OperationsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/operations/notices"
          element={
            <ProtectedRoute permission="notice.manage">
              <OperationsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/reports"
          element={
            <ProtectedRoute permission="report.view">
              <ReportsPage />
            </ProtectedRoute>
          }
        />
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
        <Route
          path="/settings/license"
          element={
            <ProtectedRoute roles={['OWNER']}>
              <LicensePage />
            </ProtectedRoute>
          }
        />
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
        <Route path="lease" element={<TenantLeasePage />} />
        <Route path="invoices" element={<TenantInvoicesPage />} />
        <Route path="service-desk" element={<TenantServiceDeskPage />} />
        <Route path="profile" element={<TenantProfilePage />} />
      </Route>

      {/* Fallback */}
      <Route path="*" element={<RootRedirect />} />
    </Routes>
  );
}

