import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { ProtectedRoute, AdminRoute } from './components/ProtectedRoute';
import Layout from './components/Layout';
import ErrorBoundary from './components/ErrorBoundary';

import Browse         from './pages/Browse';
import Login          from './pages/Login';
import Register       from './pages/Register';
import EmailVerified  from './pages/EmailVerified';
import Pricing        from './pages/Pricing';
import ResourceDetail from './pages/ResourceDetail';
import Dashboard      from './pages/Dashboard';
import Reader        from './pages/Reader';
import Admin          from './pages/admin/Admin';
import AdminUsers     from './pages/admin/AdminUsers';
import AdminResources from './pages/admin/AdminResources';
import AdminPricing   from './pages/admin/AdminPricing';
import AdminBorrows   from './pages/admin/AdminBorrows';

export default function App() {
    return (
        <BrowserRouter>
            <AuthProvider>
                <Layout>
                    <ErrorBoundary>
                    <Routes>
                        {/* Public */}
                        <Route path="/"                  element={<Browse />} />
                        <Route path="/login"             element={<Login />} />
                        <Route path="/register"          element={<Register />} />
                        <Route path="/pricing"           element={<Pricing />} />
                        <Route path="/resources/:id"     element={<ResourceDetail />} />
                        <Route path="/email-verified"    element={<EmailVerified />} />

                        {/* Authenticated */}
                        <Route path="/dashboard" element={
                            <ProtectedRoute><Dashboard /></ProtectedRoute>
                        } />
                        <Route path="/resources/:id/read" element={
                            <ProtectedRoute><Reader /></ProtectedRoute>
                        } />

                        {/* Admin */}
                        <Route path="/admin" element={
                            <AdminRoute><Admin /></AdminRoute>
                        }>
                            <Route index element={<Navigate to="/admin/users" replace />} />
                            <Route path="users"     element={<AdminUsers />} />
                            <Route path="resources" element={<AdminResources />} />
                            <Route path="pricing"   element={<AdminPricing />} />
                            <Route path="borrows"   element={<AdminBorrows />} />
                        </Route>

                        <Route path="*" element={<Navigate to="/" replace />} />
                    </Routes>
                    </ErrorBoundary>
                </Layout>
            </AuthProvider>
        </BrowserRouter>
    );
}
