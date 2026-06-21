import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { listResources } from '../api/resources';

export default function Browse() {
    const [resources, setResources] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [search, setSearch] = useState('');

    useEffect(() => {
        setLoading(true);
        setError('');
        listResources({ search })
            .then((res) => setResources(res.data.data ?? res.data))
            .catch(() => setError('Failed to load resources. Please try again.'))
            .finally(() => setLoading(false));
    }, [search]);

    return (
        <div>
            <div className="flex items-center justify-between mb-6">
                <h1 className="text-2xl font-semibold">Browse Library</h1>
                <input
                    type="search"
                    placeholder="Search resources…"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="border border-gray-300 rounded-lg px-3 py-2 text-sm w-64 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
            </div>

            {loading ? (
                <div className="text-center py-20 text-gray-400">Loading…</div>
            ) : error ? (
                <div className="text-center py-20 text-red-400">{error}</div>
            ) : resources.length === 0 ? (
                <div className="text-center py-20 text-gray-400">No resources found.</div>
            ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {resources.map((r) => (
                        <Link
                            key={r.id}
                            to={`/resources/${r.id}`}
                            className="bg-white rounded-xl border border-gray-200 p-4 hover:shadow-md transition-shadow"
                        >
                            <div className="h-32 bg-indigo-50 rounded-lg overflow-hidden mb-3">
                                {r.cover_image_url
                                    ? <img src={r.cover_image_url} alt={r.title} className="w-full h-full object-cover" />
                                    : <div className="w-full h-full flex items-center justify-center text-indigo-300 text-4xl">📖</div>
                                }
                            </div>
                            <h3 className="font-medium text-gray-800 line-clamp-2 mb-1">{r.title}</h3>
                            <p className="text-xs text-gray-500 line-clamp-2">{r.description}</p>
                            <div className="flex gap-3 mt-3 text-xs text-gray-400">
                                <span>{r.page_count} pages</span>
                                <span>{(r.file_size / 1024 / 1024).toFixed(1)} MB</span>
                            </div>
                        </Link>
                    ))}
                </div>
            )}
        </div>
    );
}
