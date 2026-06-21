import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import client from '../api/client';

export default function Pricing() {
    const [pricing, setPricing] = useState(null);
    const [error, setError] = useState('');

    useEffect(() => {
        client.get('/pricing')
            .then((res) => setPricing(res.data))
            .catch(() => setError('Could not load pricing. Please try again later.'));
    }, []);

    const plans = pricing ? [
        {
            name: 'Short-term',
            description: 'Pay per access period. Up to 2 resources at a time.',
            rates: [
                { label: 'Per hour', value: `KES ${pricing.hour_rate}` },
                { label: 'Per day', value: `KES ${pricing.day_rate}` },
            ],
            cta: 'Register short-term',
            link: '/register',
            highlight: false,
        },
        {
            name: 'Premium',
            description: 'Monthly subscription. Borrow up to 5 resources at once.',
            rates: [
                { label: 'Per month', value: `KES ${pricing.premium_month_rate}` },
            ],
            cta: 'Register premium',
            link: '/register',
            highlight: true,
        },
    ] : [];

    return (
        <div className="max-w-3xl mx-auto">
            <h1 className="text-2xl font-semibold mb-2 text-center">Pricing</h1>
            <p className="text-center text-gray-500 text-sm mb-10">Choose the plan that works for you.</p>

            {error ? (
                <div className="text-center py-10 text-red-400">{error}</div>
            ) : !pricing ? (
                <div className="text-center py-10 text-gray-400">Loading…</div>
            ) : (
                <div className="grid sm:grid-cols-2 gap-6">
                    {plans.map((plan) => (
                        <div
                            key={plan.name}
                            className={`rounded-xl border p-6 flex flex-col ${plan.highlight ? 'border-indigo-500 shadow-lg' : 'border-gray-200'}`}
                        >
                            {plan.highlight && (
                                <span className="text-xs font-medium bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded-full self-start mb-3">
                                    Popular
                                </span>
                            )}
                            <h2 className="text-lg font-semibold mb-1">{plan.name}</h2>
                            <p className="text-sm text-gray-500 mb-4">{plan.description}</p>
                            <div className="space-y-2 mb-6">
                                {plan.rates.map((r) => (
                                    <div key={r.label} className="flex justify-between text-sm">
                                        <span className="text-gray-500">{r.label}</span>
                                        <span className="font-medium">{r.value}</span>
                                    </div>
                                ))}
                            </div>
                            <Link
                                to={plan.link}
                                className={`mt-auto text-center py-2 rounded-lg text-sm font-medium ${plan.highlight ? 'bg-indigo-600 text-white hover:bg-indigo-700' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}
                            >
                                {plan.cta}
                            </Link>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
