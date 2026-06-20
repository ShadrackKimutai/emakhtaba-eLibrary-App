import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

export default function Navbar() {
    const { user, logout } = useAuth();
    const navigate = useNavigate();

    const handleLogout = async () => {
        await logout();
        navigate('/login');
    };

    return (
        <nav className="bg-white border-b border-gray-200 px-6 py-3 flex items-center justify-between">
            <Link to="/" className="text-xl font-semibold text-indigo-600 tracking-tight">
                mkataba
            </Link>

            <div className="flex items-center gap-6 text-sm">
                <Link to="/" className="text-gray-600 hover:text-indigo-600">Browse</Link>
                <Link to="/pricing" className="text-gray-600 hover:text-indigo-600">Pricing</Link>

                {user ? (
                    <>
                        <Link to="/dashboard" className="text-gray-600 hover:text-indigo-600">Dashboard</Link>
                        {user.is_admin && (
                            <Link to="/admin" className="text-gray-600 hover:text-indigo-600">Admin</Link>
                        )}
                        <span className="text-gray-400">|</span>
                        <span className="text-gray-700">{user.name ?? user.email}</span>
                        <button
                            onClick={handleLogout}
                            className="text-gray-500 hover:text-red-500"
                        >
                            Logout
                        </button>
                    </>
                ) : (
                    <>
                        <Link to="/login" className="text-gray-600 hover:text-indigo-600">Login</Link>
                        <Link
                            to="/register"
                            className="bg-indigo-600 text-white px-4 py-1.5 rounded-lg hover:bg-indigo-700"
                        >
                            Register
                        </Link>
                    </>
                )}
            </div>
        </nav>
    );
}
