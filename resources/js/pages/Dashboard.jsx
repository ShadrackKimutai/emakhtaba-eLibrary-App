import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { myResources, relinquish } from '../api/borrowing';
import { useAuth } from '../contexts/AuthContext';

function Countdown({ expiresAt }) {
    const calc = () => Math.max(0, Math.floor((new Date(expiresAt) - Date.now()) / 1000));
    const [secs, setSecs] = useState(calc);

    useEffect(() => {
        const t = setInterval(() => setSecs(calc()), 1000);
        return () => clearInterval(t);
    }, [expiresAt]);

    const h = Math.floor(secs / 3600);
    const m = Math.floor((secs % 3600) / 60);
    const s = secs % 60;
    const str = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;

    return (
        <span className={`font-mono text-sm ${secs < 300 ? 'text-red-600' : 'text-indigo-600'}`}>
            {secs === 0 ? 'Expired' : str}
        </span>
    );
}

export default function Dashboard() {
    const { user } = useAuth();
    const [borrows, setBorrows] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [actionError, setActionError] = useState('');

    const load = () => {
        setError('');
        myResources()
            .then((res) => setBorrows(res.data))
            .catch(() => setError('Failed to load your borrowed resources.'))
            .finally(() => setLoading(false));
    };

    useEffect(() => { load(); }, []);

    const handleRelinquish = async (recordId) => {
        if (!confirm('Return this resource early?')) return;
        setActionError('');
        try {
            await relinquish(recordId);
            load();
        } catch (err) {
            setActionError(err.response?.data?.message ?? 'Could not return this resource.');
        }
    };

    return (
        <div>
            <div className="flex items-center justify-between mb-6">
                <div>
                    <h1 className="text-2xl font-semibold">Dashboard</h1>
                    <p className="text-sm text-gray-500 mt-0.5">
                        Welcome back, {user?.name ?? user?.email}
                        {' · '}
                        <span className="capitalize">{user?.user_type?.replace('_', '-')} account</span>
                    </p>
                </div>
                <Link
                    to="/"
                    className="bg-indigo-600 text-white text-sm px-4 py-2 rounded-lg hover:bg-indigo-700"
                >
                    Browse more
                </Link>
            </div>

            {actionError && (
                <div className="mb-4 text-sm px-4 py-3 bg-red-50 text-red-600 rounded-lg">{actionError}</div>
            )}
            {loading ? (
                <div className="text-center py-20 text-gray-400">Loading…</div>
            ) : error ? (
                <div className="text-center py-20 text-red-400">{error}</div>
            ) : borrows.length === 0 ? (
                <div className="text-center py-20">
                    <p className="text-gray-400 mb-4">You haven't borrowed anything yet.</p>
                    <Link to="/" className="text-indigo-600 hover:underline text-sm">Browse the library</Link>
                </div>
            ) : (
                <div className="space-y-3">
                    {borrows.map((b) => (
                        <div key={b.id} className="bg-white border border-gray-200 rounded-xl p-4 flex items-center justify-between">
                            <div>
                                <Link
                                    to={`/resources/${b.resource_id}`}
                                    className="font-medium text-gray-800 hover:text-indigo-600"
                                >
                                    {b.resource?.title ?? `Resource #${b.resource_id}`}
                                </Link>
                                <div className="flex gap-4 mt-1 text-xs text-gray-400">
                                    <span className="capitalize">{b.borrow_type} borrow</span>
                                    <span>Time left: <Countdown expiresAt={b.expires_at} /></span>
                                </div>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                                <Link
                                    to={`/resources/${b.resource_id}/read`}
                                    className="text-xs bg-indigo-600 text-white rounded-lg px-3 py-1.5 hover:bg-indigo-700 transition-colors"
                                >
                                    Read
                                </Link>
                                <button
                                    onClick={() => handleRelinquish(b.id)}
                                    className="text-xs text-red-500 hover:text-red-700 border border-red-200 rounded-lg px-3 py-1.5"
                                >
                                    Return
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
