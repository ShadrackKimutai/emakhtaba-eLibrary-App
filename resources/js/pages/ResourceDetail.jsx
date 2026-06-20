import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getResource, previewResource } from '../api/resources';
import { initiateBorrow } from '../api/borrowing';
import { useAuth } from '../contexts/AuthContext';

export default function ResourceDetail() {
    const { id } = useParams();
    const { user } = useAuth();
    const navigate = useNavigate();
    const [resource, setResource] = useState(null);
    const [previews, setPreviews] = useState([]);
    const [loading, setLoading] = useState(true);
    const [borrowing, setBorrowing] = useState(false);
    const [message, setMessage] = useState('');

    useEffect(() => {
        Promise.all([getResource(id), previewResource(id)])
            .then(([r, p]) => {
                setResource(r.data);
                setPreviews(p.data ?? []);
            })
            .finally(() => setLoading(false));
    }, [id]);

    const handleBorrow = async () => {
        if (!user) { navigate('/login'); return; }
        setBorrowing(true);
        setMessage('');
        try {
            await initiateBorrow({ resource_id: id });
            setMessage('Borrow initiated! Go to your dashboard to confirm.');
        } catch (err) {
            setMessage(err.response?.data?.message ?? 'Could not borrow this resource.');
        } finally {
            setBorrowing(false);
        }
    };

    if (loading) return <div className="text-center py-20 text-gray-400">Loading…</div>;
    if (!resource) return <div className="text-center py-20 text-gray-400">Resource not found.</div>;

    return (
        <div className="max-w-3xl mx-auto">
            <h1 className="text-2xl font-semibold mb-2">{resource.title}</h1>
            <p className="text-gray-500 text-sm mb-6">{resource.description}</p>

            <div className="flex gap-4 text-sm text-gray-500 mb-6">
                <span>{resource.page_count} pages</span>
                <span>{(resource.file_size / 1024 / 1024).toFixed(1)} MB</span>
            </div>

            {message && (
                <div className={`text-sm px-4 py-3 rounded-lg mb-4 ${message.includes('initiated') ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
                    {message}
                </div>
            )}

            <button
                onClick={handleBorrow}
                disabled={borrowing}
                className="bg-indigo-600 text-white px-6 py-2 rounded-lg hover:bg-indigo-700 disabled:opacity-50 text-sm font-medium mb-8"
            >
                {borrowing ? 'Processing…' : 'Borrow this resource'}
            </button>

            {previews.length > 0 && (
                <div>
                    <h2 className="text-lg font-medium mb-3">Preview (first 3 pages)</h2>
                    <div className="space-y-3">
                        {previews.map((p) => (
                            <img
                                key={p.id}
                                src={p.image_path}
                                alt={`Page ${p.page_number}`}
                                className="w-full rounded-lg border border-gray-200"
                            />
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}
