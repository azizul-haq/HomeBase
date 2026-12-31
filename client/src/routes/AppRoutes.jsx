import React, { Suspense, lazy } from 'react';
import { Routes, Route, Navigate, useParams } from 'react-router-dom';
import DashboardLayout from '@/layouts/DashboardLayout';
import AuthLayout from '@/layouts/AuthLayout';
import TenantLayout from '@/layouts/TenantLayout';
import PublicLayout from '@/layouts/PublicLayout';
import { ProtectedRoute } from '@/components/common/ProtectedRoute';
import { useAuth } from '@/context/AuthContext';
import { getDefaultRouteForUser } from '@/lib/utils';

// Route-level code-splitting for fast initial Landing / Login load
const LandingPage = lazy(() => import('@/pages/LandingPage'));
const NotFoundPage = lazy(() => import('@/pages/NotFoundPage'));
const FeaturesPage = lazy(() => import('@/pages/public/FeaturesPage'));
const PricingPage = lazy(() => import('@/pages/public/PricingPage'));
const AboutPage = lazy(() => import('@/pages/public/AboutPage'));
const ContactPage = lazy(() => import('@/pages/public/ContactPage'));
const LoginPage = lazy(() => import('@/pages/auth/LoginPage'));
const RegisterPage = lazy(() => import('@/pages/auth/RegisterPage'));
const TenantOnboardingPage = lazy(() => import('@/pages/auth/TenantOnboardingPage'));
const DashboardPage = lazy(() => import('@/pages/DashboardPage'));
const ProfilePage = lazy(() => import('@/pages/ProfilePage'));

const StaffPage = lazy(() => import('@/pages/staff/StaffPage'));

const BuildingsPage = lazy(() => import('@/pages/buildings/BuildingsPage'));
const BuildingDetailPage = lazy(() => import('@/pages/buildings/BuildingDetailPage'));
const UnitsPage = lazy(() => import('@/pages/units/UnitsPage'));

const TenantsPage = lazy(() => import('@/pages/tenants/TenantsPage'));
const NewTenantPage = lazy(() => import('@/pages/tenants/NewTenantPage'));
const TenantDetailPage = lazy(() => import('@/pages/tenants/TenantDetailPage'));

const AgreementsPage = lazy(() => import('@/pages/agreements/AgreementsPage'));
const MoveInWizardPage = lazy(() => import('@/pages/agreements/MoveInWizardPage'));
const AgreementDetailPage = lazy(() => import('@/pages/agreements/AgreementDetailPage'));

const BillTypesPage = lazy(() => import('@/pages/billing/BillTypesPage'));
const MeterReadingsPage = lazy(() => import('@/pages/billing/MeterReadingsPage'));
const InvoicesPage = lazy(() => import('@/pages/billing/InvoicesPage'));
const InvoiceDetailPage = lazy(() => import('@/pages/billing/InvoiceDetailPage'));
const PaymentsPage = lazy(() => import('@/pages/billing/PaymentsPage'));
const DuesPage = lazy(() => import('@/pages/billing/DuesPage'));
const ExpensesPage = lazy(() => import('@/pages/expenses/ExpensesPage'));
const OperationsPage = lazy(() => import('@/pages/operations/OperationsPage'));
const ActivityLogsPage = lazy(() => import('@/pages/operations/ActivityLogsPage'));
const ReportsPage = lazy(() => import('@/pages/reports/ReportsPage'));

const TenantDashboardPage = lazy(() => import('@/pages/portal/TenantDashboardPage'));
const TenantLeasePage = lazy(() => import('@/pages/portal/TenantLeasePage'));
const TenantProfilePage = lazy(() => import('@/pages/portal/TenantProfilePage'));
const TenantInvoicesPage = lazy(() => import('@/pages/portal/TenantInvoicesPage'));
const TenantServiceDeskPage = lazy(() => import('@/pages/portal/TenantServiceDeskPage'));
const TenantSelfOnboardingPage = lazy(() => import('@/pages/portal/TenantSelfOnboardingPage'));

const SuperAdminPage = lazy(() => import('@/pages/superAdmin/SuperAdminPage'));
const SuperAdminLoginPage = lazy(() => import('@/pages/superAdmin/SuperAdminLoginPage'));
const LicensePage = lazy(() => import('@/pages/settings/LicensePage'));

function PageLoader() {
  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3 bg-transparent">
      <div className="h-8 w-8 animate-spin rounded-full border-[3px] border-[#0F766E] border-t-transparent" />
      <span className="text-[12px] font-medium text-[#475569]">Loading page…</span>
    </div>
  );
}

function WorkspaceRootRedirect() {
  const { slug } = useParams();
  return <Navigate to={`/w/${encodeURIComponent(slug || '')}/login`} replace />;
}

function DashboardRoute() {
  const { user, hasPermission } = useAuth();
  if (user?.role === 'MANAGER' && !hasPermission('report.view')) {
    return <Navigate to={getDefaultRouteForUser(user)} replace />;
  }
  return <DashboardPage />;
}

function RootRedirect() {
  const { user, isAuthenticated, loading } = useAuth();
  if (loading) {
    return <PageLoader />;
  }
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return <Navigate to={getDefaultRouteForUser(user)} replace />;
}

export default function AppRoutes() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        {/* Public Commercial Website */}
        <Route element={<PublicLayout />}>
          <Route path="/" element={<LandingPage />} />
          <Route path="/features" element={<FeaturesPage />} />
          <Route path="/pricing" element={<PricingPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/contact" element={<ContactPage />} />
        </Route>

        {/* Public Auth Routes */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/w/:slug" element={<WorkspaceRootRedirect />} />
        <Route path="/w/:slug/login" element={<LoginPage />} />
        <Route path="/w/:slug/register" element={<RegisterPage />} />
        <Route element={<AuthLayout />}>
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
          <Route path="/dashboard" element={<DashboardRoute />} />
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
            path="/activity-logs"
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
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  );
}
