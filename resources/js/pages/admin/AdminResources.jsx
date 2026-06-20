import { useEffect, useRef, useState } from 'react';
import { adminResources, deleteResource, uploadResource } from '../../api/admin';

export default function AdminResources() {
    const [resources, setResources] = useState([]);
    const [loading, setLoading] = useState(true);
    const [uploading, setUploading] = useState(false);
    const [uploadMsg, setUploadMsg] = useState('');
    const formRef = useRef();

    const load = () => {
        adminResources().then((res) => setResources(res.data)).finally(() => setLoading(false));
    };

    useEffect(() => { load(); }, []);

    const handleUpload = async (e) => {
        e.preventDefault();
        setUploading(true);
        setUploadMsg('');
        const fd = new FormData(formRef.current);
        try {
            await uploadResource(fd);
            setUploadMsg('Uploaded successfully.');
            formRef.current.reset();
            load();
        } catch (err) {
            setUploadMsg(err.response?.data?.message ?? 'Upload failed.');
        } finally {
            setUploading(false);
        }
    };

    const handleDelete = async (id, title) => {
        if (!confirm(`Delete "${title}"?`)) return;
        await deleteResource(id);
        load();
    };

    return (
        <div className="space-y-8">
            <div>
                <h2 className="text-lg font-semibold mb-4">Upload resource</h2>
                {uploadMsg && (
                    <div className={`text-sm px-4 py-3 rounded-lg mb-4 ${uploadMsg.includes('success') ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
                        {uploadMsg}
                    </div>
                )}
                <form ref={formRef} onSubmit={handleUpload} className="bg-white border border-gray-200 rounded-xl p-4 space-y-3">
                    <input name="title" required placeholder="Title" className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" />
                    <textarea name="description" placeholder="Description" rows={2} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" />
                    <input name="file" type="file" accept=".pdf" required className="text-sm" />
                    <button
                        type="submit"
                        disabled={uploading}
                        className="bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-indigo-700 disabled:opacity-50"
                    >
                        {uploading ? 'Uploading…' : 'Upload PDF'}
                    </button>
                </form>
            </div>

            <div>
                <h2 className="text-lg font-semibold mb-4">Resources ({resources.length})</h2>
                {loading ? (
                    <div className="text-center py-10 text-gray-400">Loading…</div>
                ) : (
                    <div className="space-y-2">
                        {resources.map((r) => (
                            <div key={r.id} className="bg-white border border-gray-200 rounded-xl p-4 flex items-center justify-between">
                                <div>
                                    <div className="font-medium text-gray-800">{r.title}</div>
                                    <div className="text-xs text-gray-400 mt-0.5">{r.page_count} pages · {(r.file_size / 1024 / 1024).toFixed(1)} MB</div>
                                </div>
                                <button
                                    onClick={() => handleDelete(r.id, r.title)}
                                    className="text-xs text-red-500 border border-red-200 rounded-lg px-3 py-1.5 hover:bg-red-50"
                                >
                                    Delete
                                </button>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
