import { Navigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

export function ProtectedRoute({ children }) {
    const { user, loading } = useAuth();
    if (loading) return <div className="flex justify-center py-20 text-gray-400">Loading…</div>;
    if (!user) return <Navigate to="/login" replace />;
    return children;
}

export function AdminRoute({ children }) {
    const { user, loading } = useAuth();
    if (loading) return <div className="flex justify-center py-20 text-gray-400">Loading…</div>;
    if (!user) return <Navigate to="/login" replace />;
    if (!user.is_admin) return <Navigate to="/" replace />;
    return children;
}
