import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom"
import { ProtectedRoute } from "@/components/protected-route.tsx"
import { RoleGuard } from "@/components/role-guard.tsx"
import { RoleHomeRedirect } from "@/components/role-home-redirect.tsx"
import { AppShell } from "@/layouts/app-shell.tsx"
import { AcceptInvitationPage } from "@/pages/accept-invitation-page.tsx"
import { AdminAiPage } from "@/pages/admin/ai-page.tsx"
import { AdminAuditPage } from "@/pages/admin/audit-page.tsx"
import { AdminNotificationsPage } from "@/pages/admin/notifications-page.tsx"
import { AdminMiningSitesPage } from "@/pages/admin/mining-sites-page.tsx"
import { AdminMiningSiteConfigPage } from "@/pages/admin/mining-site-config-page.tsx"
import { AdminOverviewPage } from "@/pages/admin/overview-page.tsx"
import { AdminSettingsPage } from "@/pages/admin/settings-page.tsx"
import { AdminUsersPage } from "@/pages/admin/users-page.tsx"
import { AdminUserProfilePage } from "@/pages/admin/user-profile-page.tsx"
import { ArtisanAssignmentsPage } from "@/pages/artisan/assignments-page.tsx"
import { ArtisanHistoryPage } from "@/pages/artisan/history-page.tsx"
import { ArtisanSyncPage } from "@/pages/artisan/sync-page.tsx"
import { ForgotPasswordPage } from "@/pages/forgot-password-page.tsx"
import { LoginPage } from "@/pages/login-page.tsx"
import { ManagerDamageReviewPage } from "@/pages/manager/damage-review-page.tsx"
import { ManagerDashboardPage } from "@/pages/manager/dashboard-page.tsx"
import { ManagerAiAnalysisPage } from "@/pages/manager/ai-analysis-page.tsx"
import { ManagerAssignmentsPage } from "@/pages/manager/assignments-page.tsx"
import { ManagerReportsPage } from "@/pages/manager/reports-page.tsx"
import { ResetPasswordPage } from "@/pages/reset-password-page.tsx"
import { OperationsMiningSitesPage } from "@/pages/operations/mining-sites-page.tsx"
import { SitesIndexPage } from "@/pages/sites/sites-index-page.tsx"
import { SitePage } from "@/pages/sites/site-page.tsx"
import { CellDetailPage } from "@/pages/sites/cell-detail-page.tsx"
import { InspectionScoresPage } from "@/pages/sites/inspection-scores-page.tsx"
import { PowerSyncAppProvider } from "@/lib/powersync/powersync-provider.tsx"

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route
          path="/accept-invitation/:id"
          element={<AcceptInvitationPage />}
        />
        <Route
          element={
            <ProtectedRoute>
              <PowerSyncAppProvider>
                <AppShell />
              </PowerSyncAppProvider>
            </ProtectedRoute>
          }
        >
          <Route path="/" element={<RoleHomeRedirect />} />
          <Route
            path="/admin/mining-sites/:siteId"
            element={
              <RoleGuard allowedRoles={["ADMIN", "MANAGER"]}>
                <AdminMiningSiteConfigPage />
              </RoleGuard>
            }
          />
          <Route
            path="/admin/mining-sites"
            element={
              <RoleGuard allowedRoles={["ADMIN", "MANAGER"]}>
                <AdminMiningSitesPage />
              </RoleGuard>
            }
          />
          <Route
            path="/admin/overview"
            element={
              <RoleGuard allowedRoles={["ADMIN"]}>
                <AdminOverviewPage />
              </RoleGuard>
            }
          />
          <Route
            path="/admin/users/:userId"
            element={
              <RoleGuard allowedRoles={["ADMIN", "MANAGER"]}>
                <AdminUserProfilePage />
              </RoleGuard>
            }
          />
          <Route
            path="/admin/users"
            element={
              <RoleGuard allowedRoles={["ADMIN", "MANAGER"]}>
                <AdminUsersPage />
              </RoleGuard>
            }
          />
          <Route
            path="/admin/notifications"
            element={
              <RoleGuard allowedRoles={["ADMIN", "MANAGER"]}>
                <AdminNotificationsPage />
              </RoleGuard>
            }
          />
          <Route
            path="/admin/ai"
            element={
              <RoleGuard allowedRoles={["ADMIN", "MANAGER"]}>
                <AdminAiPage />
              </RoleGuard>
            }
          />
          <Route
            path="/admin/settings"
            element={
              <RoleGuard allowedRoles={["ADMIN"]}>
                <AdminSettingsPage />
              </RoleGuard>
            }
          />
          <Route
            path="/admin/audit"
            element={
              <RoleGuard allowedRoles={["ADMIN", "MANAGER"]}>
                <AdminAuditPage />
              </RoleGuard>
            }
          />
          <Route
            path="/operations/mining-sites"
            element={
              <RoleGuard allowedRoles={["ADMIN", "MANAGER"]}>
                <OperationsMiningSitesPage />
              </RoleGuard>
            }
          />
          <Route
            path="/sites"
            element={
              <RoleGuard allowedRoles={["ADMIN", "MANAGER"]}>
                <SitesIndexPage />
              </RoleGuard>
            }
          />
          <Route
            path="/sites/:siteId"
            element={
              <RoleGuard allowedRoles={["ADMIN", "MANAGER"]}>
                <SitePage />
              </RoleGuard>
            }
          />
          <Route
            path="/sites/:siteId/cells/:cellId/inspections/:inspectionId"
            element={
              <RoleGuard allowedRoles={["ADMIN", "MANAGER", "ARTISAN"]}>
                <InspectionScoresPage />
              </RoleGuard>
            }
          />
          <Route
            path="/sites/:siteId/cells/:cellId"
            element={
              <RoleGuard allowedRoles={["ADMIN", "MANAGER", "ARTISAN"]}>
                <CellDetailPage />
              </RoleGuard>
            }
          />
          <Route
            path="/manager/dashboard"
            element={
              <RoleGuard allowedRoles={["ADMIN", "MANAGER"]}>
                <ManagerDashboardPage />
              </RoleGuard>
            }
          />
          <Route
            path="/manager/damage-review"
            element={
              <RoleGuard allowedRoles={["ADMIN", "MANAGER"]}>
                <ManagerDamageReviewPage />
              </RoleGuard>
            }
          />
          <Route
            path="/manager/reports"
            element={
              <RoleGuard allowedRoles={["ADMIN", "MANAGER"]}>
                <ManagerReportsPage />
              </RoleGuard>
            }
          />
          <Route
            path="/manager/assignments"
            element={
              <RoleGuard allowedRoles={["ADMIN", "MANAGER"]}>
                <ManagerAssignmentsPage />
              </RoleGuard>
            }
          />
          <Route
            path="/manager/ai"
            element={
              <RoleGuard allowedRoles={["ADMIN", "MANAGER"]}>
                <ManagerAiAnalysisPage />
              </RoleGuard>
            }
          />
          <Route
            path="/artisan/assignments"
            element={
              <RoleGuard allowedRoles={["ADMIN", "ARTISAN"]}>
                <ArtisanAssignmentsPage />
              </RoleGuard>
            }
          />
          <Route
            path="/artisan/sync"
            element={
              <RoleGuard allowedRoles={["ADMIN", "ARTISAN"]}>
                <ArtisanSyncPage />
              </RoleGuard>
            }
          />
          <Route
            path="/artisan/history"
            element={
              <RoleGuard allowedRoles={["ADMIN", "MANAGER", "ARTISAN"]}>
                <ArtisanHistoryPage />
              </RoleGuard>
            }
          />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
