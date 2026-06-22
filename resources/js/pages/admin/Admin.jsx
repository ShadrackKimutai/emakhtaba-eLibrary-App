import { NavLink, Outlet } from 'react-router-dom';

const tabs = [
    { to: '/admin/users',     label: 'Users' },
    { to: '/admin/resources', label: 'Resources' },
    { to: '/admin/pricing',   label: 'Pricing' },
    { to: '/admin/borrows',   label: 'Borrows' },
];

export default function Admin() {
    return (
        <div>
            <h1 className="text-2xl font-semibold mb-6">Admin</h1>
            <div className="flex gap-1 mb-6 border-b border-gray-200">
                {tabs.map((t) => (
                    <NavLink
                        key={t.to}
                        to={t.to}
                        className={({ isActive }) =>
                            `px-4 py-2 text-sm font-medium border-b-2 -mb-px ${isActive ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`
                        }
                    >
                        {t.label}
                    </NavLink>
                ))}
            </div>
            <Outlet />
        </div>
    );
}
