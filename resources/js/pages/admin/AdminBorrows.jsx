import { useEffect, useState } from 'react';
import { adminBorrows, adminReturnBorrow, adminReturnAll } from '../../api/admin';

function timeLeft(expiresAt) {
    const secs = Math.max(0, Math.floor((new Date(expiresAt) - Date.now()) / 1000));
    if (secs === 0) return { label: 'Expired', urgent: true };
    const h = Math.floor(secs / 3600);
    const m = Math.floor((secs % 3600) / 60);
    const s = secs % 60;
    const label = h > 0
        ? `${h}h ${String(m).padStart(2,'0')}m`
        : `${m}m ${String(s).padStart(2,'0')}s`;
    return { label, urgent: secs < 300 };
}

export default function AdminBorrows() {
    const [borrows, setBorrows]   = useState([]);
    const [loading, setLoading]   = useState(true);
    const [returning, setReturning] = useState(new Set());
    const [tick, setTick]         = useState(0);

    const load = () => {
        setLoading(true);
        adminBorrows()
            .then(res => setBorrows(res.data))
            .finally(() => setLoading(false));
    };

    useEffect(() => { load(); }, []);

    // Refresh countdown display every 30s
    useEffect(() => {
        const t = setInterval(() => setTick(n => n + 1), 30000);
        return () => clearInterval(t);
    }, []);

    const handleReturn = async (id) => {
        if (!confirm('Return this borrow? The user will lose access and generated pages will be purged.')) return;
        setReturning(prev => new Set(prev).add(id));
        try {
            await adminReturnBorrow(id);
            setBorrows(prev => prev.filter(b => b.id !== id));
        } catch {
            alert('Failed to return. Please try again.');
        } finally {
            setReturning(prev => { const s = new Set(prev); s.delete(id); return s; });
        }
    };

    const handleReturnAll = async () => {
        if (!confirm(`Return ALL ${borrows.length} active borrows? This will immediately revoke access for every borrower and purge their generated pages.`)) return;
        setLoading(true);
        try {
            const res = await adminReturnAll();
            alert(`${res.data.returned} borrow${res.data.returned !== 1 ? 's' : ''} returned.`);
            setBorrows([]);
        } catch {
            alert('Failed to return all. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return (
            <div className="flex items-center gap-2 text-gray-400 py-12">
                <div className="w-5 h-5 border-2 border-gray-300 border-t-indigo-500 rounded-full animate-spin" />
                Loading borrows…
            </div>
        );
    }

    return (
        <div>
            {/* Header */}
            <div className="flex items-center justify-between mb-6">
                <div>
                    <h2 className="text-lg font-semibold text-gray-900">Active Borrows</h2>
                    <p className="text-sm text-gray-500 mt-0.5">
                        {borrows.length} resource{borrows.length !== 1 ? 's' : ''} currently checked out
                    </p>
                </div>
                <div className="flex gap-3">
                    <button
                        onClick={load}
                        className="text-sm text-gray-500 hover:text-gray-700 border border-gray-200 rounded-lg px-3 py-1.5 transition-colors"
                    >
                        Refresh
                    </button>
                    {borrows.length > 0 && (
                        <button
                            onClick={handleReturnAll}
                            className="text-sm text-white bg-red-600 hover:bg-red-700 rounded-lg px-4 py-1.5 transition-colors"
                        >
                            Return All ({borrows.length})
                        </button>
                    )}
                </div>
            </div>

            {borrows.length === 0 ? (
                <div className="text-center py-16 text-gray-400">
                    <p className="text-4xl mb-3">📚</p>
                    <p className="text-sm">No resources are currently borrowed.</p>
                </div>
            ) : (
                <div className="overflow-x-auto rounded-xl border border-gray-200">
                    <table className="w-full text-sm">
                        <thead>
                            <tr className="bg-gray-50 text-left text-xs text-gray-500 uppercase tracking-wide">
                                <th className="px-4 py-3 font-medium">User</th>
                                <th className="px-4 py-3 font-medium">Resource</th>
                                <th className="px-4 py-3 font-medium">Type</th>
                                <th className="px-4 py-3 font-medium">Borrowed</th>
                                <th className="px-4 py-3 font-medium">Expires</th>
                                <th className="px-4 py-3 font-medium">Time Left</th>
                                <th className="px-4 py-3 font-medium">Action</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            {borrows.map(b => {
                                const tl = timeLeft(b.expires_at);
                                return (
                                    <tr key={b.id} className="hover:bg-gray-50 transition-colors">
                                        <td className="px-4 py-3">
                                            <p className="font-medium text-gray-900">{b.user?.name ?? '—'}</p>
                                            <p className="text-xs text-gray-400">{b.user?.email}</p>
                                        </td>
                                        <td className="px-4 py-3">
                                            <p className="font-medium text-gray-900 max-w-xs truncate">{b.resource?.title ?? '—'}</p>
                                        </td>
                                        <td className="px-4 py-3">
                                            <span className="inline-block capitalize text-xs bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded-full font-medium">
                                                {b.borrow_type}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3 text-gray-500 whitespace-nowrap">
                                            {new Date(b.started_at).toLocaleString()}
                                        </td>
                                        <td className="px-4 py-3 text-gray-500 whitespace-nowrap">
                                            {new Date(b.expires_at).toLocaleString()}
                                        </td>
                                        <td className="px-4 py-3 whitespace-nowrap">
                                            <span className={`font-mono text-xs font-medium ${tl.urgent ? 'text-red-500' : 'text-gray-600'}`}>
                                                {tl.label}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3">
                                            <button
                                                onClick={() => handleReturn(b.id)}
                                                disabled={returning.has(b.id)}
                                                className="text-xs text-red-600 hover:text-red-700 border border-red-200 hover:border-red-400 rounded-lg px-3 py-1 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                                            >
                                                {returning.has(b.id) ? 'Returning…' : 'Return'}
                                            </button>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
}
