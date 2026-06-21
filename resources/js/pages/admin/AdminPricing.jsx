import { useEffect, useState } from 'react';
import client from '../../api/client';
import { updatePricing } from '../../api/admin';

export default function AdminPricing() {
    const [form, setForm] = useState({ hour_rate: '', day_rate: '', premium_month_rate: '' });
    const [msg, setMsg] = useState('');
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        client.get('/pricing')
            .then((res) => {
                const p = res.data;
                setForm({ hour_rate: p.hour_rate, day_rate: p.day_rate, premium_month_rate: p.premium_month_rate });
            })
            .catch(() => setMsg('Could not load current pricing.'));
    }, []);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSaving(true);
        setMsg('');
        try {
            await updatePricing(form);
            setMsg('Pricing updated.');
        } catch {
            setMsg('Failed to update.');
        } finally {
            setSaving(false);
        }
    };

    const field = (key, label) => (
        <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{label} (KES)</label>
            <input
                type="number"
                step="0.01"
                min="0"
                value={form[key]}
                onChange={(e) => setForm({ ...form, [key]: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
            />
        </div>
    );

    return (
        <div className="max-w-sm">
            <h2 className="text-lg font-semibold mb-4">Pricing configuration</h2>
            {msg && (
                <div className={`text-sm px-4 py-3 rounded-lg mb-4 ${msg.includes('updated') ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
                    {msg}
                </div>
            )}
            <form onSubmit={handleSubmit} className="bg-white border border-gray-200 rounded-xl p-4 space-y-4">
                {field('hour_rate', 'Hourly rate')}
                {field('day_rate', 'Daily rate')}
                {field('premium_month_rate', 'Premium monthly rate')}
                <button
                    type="submit"
                    disabled={saving}
                    className="bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-indigo-700 disabled:opacity-50"
                >
                    {saving ? 'Saving…' : 'Save pricing'}
                </button>
            </form>
        </div>
    );
}
