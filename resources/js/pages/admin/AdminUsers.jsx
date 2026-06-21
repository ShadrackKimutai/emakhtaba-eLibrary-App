import { useEffect, useState } from 'react';
import { adminUsers, blockUser, unblockUser } from '../../api/admin';

export default function AdminUsers() {
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const load = () => {
        setError('');
        adminUsers()
            .then((res) => setUsers(res.data.data ?? res.data))
            .catch(() => setError('Failed to load users.'))
            .finally(() => setLoading(false));
    };

    useEffect(() => { load(); }, []);

    const toggle = async (user) => {
        setError('');
        try {
            if (user.account_blocked) {
                await unblockUser(user.id);
            } else {
                const reason = prompt('Block reason:');
                if (!reason) return;
                await blockUser(user.id, { reason });
            }
            load();
        } catch (err) {
            setError(err.response?.data?.message ?? 'Action failed.');
        }
    };

    if (loading) return <div className="text-center py-10 text-gray-400">Loading…</div>;

    return (
        <div>
            <h2 className="text-lg font-semibold mb-4">Users ({users.length})</h2>
            {error && <div className="mb-4 text-sm px-4 py-3 bg-red-50 text-red-600 rounded-lg">{error}</div>}
            <div className="overflow-x-auto">
                <table className="w-full text-sm">
                    <thead>
                        <tr className="text-left text-xs text-gray-400 border-b border-gray-200">
                            <th className="pb-2 pr-4">Name / Email</th>
                            <th className="pb-2 pr-4">Type</th>
                            <th className="pb-2 pr-4">Status</th>
                            <th className="pb-2">Action</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                        {users.map((u) => (
                            <tr key={u.id}>
                                <td className="py-3 pr-4">
                                    <div className="font-medium text-gray-800">{u.name ?? '—'}</div>
                                    <div className="text-gray-400 text-xs">{u.email}</div>
                                </td>
                                <td className="py-3 pr-4 capitalize text-gray-600">
                                    {u.user_type?.replace('_', '-')}
                                </td>
                                <td className="py-3 pr-4">
                                    <span className={`text-xs px-2 py-0.5 rounded-full ${u.account_blocked ? 'bg-red-100 text-red-600' : 'bg-green-100 text-green-600'}`}>
                                        {u.account_blocked ? 'Blocked' : 'Active'}
                                    </span>
                                </td>
                                <td className="py-3">
                                    {!u.is_admin && (
                                        <button
                                            onClick={() => toggle(u)}
                                            className={`text-xs px-3 py-1 rounded-lg border ${u.account_blocked ? 'border-green-300 text-green-600 hover:bg-green-50' : 'border-red-300 text-red-500 hover:bg-red-50'}`}
                                        >
                                            {u.account_blocked ? 'Unblock' : 'Block'}
                                        </button>
                                    )}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
