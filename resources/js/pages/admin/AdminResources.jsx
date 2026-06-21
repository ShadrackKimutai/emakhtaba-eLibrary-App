import { useEffect, useRef, useState } from 'react';
import { adminResources, deleteResource, uploadResource } from '../../api/admin';

const DOCUMENT_TYPES = ['Book', 'Journal Article', 'Thesis', 'Report', 'Conference Paper', 'Magazine', 'Newspaper', 'Other'];
const LANGUAGES = ['English', 'Swahili', 'French', 'Arabic', 'Spanish', 'Portuguese', 'Other'];

function Section({ title, children }) {
    return (
        <div>
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">{title}</p>
            <div className="grid grid-cols-2 gap-3">{children}</div>
        </div>
    );
}

function Field({ label, name, type = 'text', full, ...props }) {
    const cls = `w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 ${full ? 'col-span-2' : ''}`;
    return (
        <div className={full ? 'col-span-2' : ''}>
            <label className="block text-xs text-gray-500 mb-1">{label}</label>
            <input type={type} name={name} className={cls} {...props} />
        </div>
    );
}

function TextareaField({ label, name, rows = 2 }) {
    return (
        <div className="col-span-2">
            <label className="block text-xs text-gray-500 mb-1">{label}</label>
            <textarea name={name} rows={rows} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400" />
        </div>
    );
}

function SelectField({ label, name, options }) {
    return (
        <div>
            <label className="block text-xs text-gray-500 mb-1">{label}</label>
            <select name={name} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400">
                <option value="">— select —</option>
                {options.map((o) => <option key={o} value={o}>{o}</option>)}
            </select>
        </div>
    );
}

export default function AdminResources() {
    const [resources, setResources] = useState([]);
    const [loading, setLoading] = useState(true);
    const [uploading, setUploading] = useState(false);
    const [uploadMsg, setUploadMsg] = useState('');
    const [open, setOpen] = useState(false);
    const formRef = useRef();

    const load = () => {
        adminResources()
            .then((res) => setResources(res.data.data ?? res.data))
            .catch(() => setUploadMsg('Failed to load resources.'))
            .finally(() => setLoading(false));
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
            setOpen(false);
            load();
        } catch (err) {
            setUploadMsg(err.response?.data?.message ?? 'Upload failed.');
        } finally {
            setUploading(false);
        }
    };

    const handleDelete = async (id, title) => {
        if (!confirm(`Delete "${title}"?`)) return;
        try {
            await deleteResource(id);
            load();
        } catch (err) {
            setUploadMsg(err.response?.data?.message ?? 'Delete failed.');
        }
    };

    return (
        <div className="space-y-8">

            {/* Upload section */}
            <div>
                <div className="flex items-center justify-between mb-3">
                    <h2 className="text-lg font-semibold">Resources</h2>
                    <button
                        onClick={() => setOpen((v) => !v)}
                        className="bg-indigo-600 text-white text-sm px-4 py-2 rounded-lg hover:bg-indigo-700"
                    >
                        {open ? 'Cancel' : '+ Upload PDF'}
                    </button>
                </div>

                {uploadMsg && (
                    <div className={`text-sm px-4 py-3 rounded-lg mb-4 ${uploadMsg.includes('success') ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
                        {uploadMsg}
                    </div>
                )}

                {open && (
                    <form ref={formRef} onSubmit={handleUpload} className="bg-white border border-gray-200 rounded-xl p-5 space-y-5">

                        <Section title="Basic">
                            <Field label="Title *" name="title" required full />
                            <Field label="Subtitle" name="subtitle" full />
                            <Field label="Author(s)" name="authors" placeholder="Comma-separated" full />
                            <TextareaField label="Description" name="description" rows={2} />
                            <TextareaField label="Abstract" name="abstract" rows={3} />
                        </Section>

                        <Section title="Publication">
                            <Field label="Publisher" name="publisher" />
                            <Field label="Place of publication" name="place_of_publication" />
                            <Field label="Year" name="year_of_publication" type="number" placeholder="2024" />
                            <Field label="Publication date" name="publication_date" type="date" />
                            <Field label="Edition" name="edition" placeholder="e.g. 3rd" />
                            <Field label="Series title" name="series_title" />
                            <Field label="Editor(s)" name="editors" placeholder="Comma-separated" />
                            <Field label="Translator(s)" name="translators" placeholder="Comma-separated" />
                        </Section>

                        <Section title="Identifiers">
                            <Field label="ISBN" name="isbn" placeholder="978-…" />
                            <Field label="ISSN" name="issn" />
                            <Field label="DOI" name="doi" placeholder="10.xxxx/…" />
                            <Field label="Volume" name="volume" />
                            <Field label="Issue number" name="issue_number" />
                            <Field label="Page range" name="page_range" placeholder="e.g. 45–67" />
                        </Section>

                        <Section title="Classification">
                            <SelectField label="Document type" name="document_type" options={DOCUMENT_TYPES} />
                            <SelectField label="Language" name="language" options={LANGUAGES} />
                            <Field label="Keywords" name="keywords" placeholder="Comma-separated" full />
                        </Section>

                        <Section title="Institution / Conference">
                            <Field label="Institution / Organisation" name="institution" />
                            <Field label="Department / Faculty" name="department" />
                            <Field label="Conference name" name="conference_name" full />
                            <Field label="Conference location" name="conference_location" />
                            <Field label="Conference date" name="conference_date" type="date" />
                        </Section>

                        <Section title="Online source">
                            <Field label="URL" name="source_url" type="url" full />
                            <Field label="Date of access" name="date_of_access" type="date" />
                            <Field label="File format" name="file_format" placeholder="PDF" />
                        </Section>

                        <div className="border-t border-gray-100 pt-4 flex items-center gap-4">
                            <div>
                                <label className="block text-xs text-gray-500 mb-1">PDF file *</label>
                                <input name="file" type="file" accept=".pdf" required className="text-sm" />
                            </div>
                            <button
                                type="submit"
                                disabled={uploading}
                                className="ml-auto bg-indigo-600 text-white px-5 py-2 rounded-lg text-sm hover:bg-indigo-700 disabled:opacity-50"
                            >
                                {uploading ? 'Uploading…' : 'Upload'}
                            </button>
                        </div>
                    </form>
                )}
            </div>

            {/* Resource list */}
            <div>
                {loading ? (
                    <div className="text-center py-10 text-gray-400">Loading…</div>
                ) : (
                    <div className="space-y-2">
                        {resources.map((r) => (
                            <div key={r.id} className="bg-white border border-gray-200 rounded-xl p-4 flex items-center gap-4">
                                {r.cover_image_url && (
                                    <img src={r.cover_image_url} alt={r.title} className="w-10 h-14 object-cover rounded shrink-0" />
                                )}
                                <div className="flex-1 min-w-0">
                                    <div className="font-medium text-gray-800 truncate">{r.title}</div>
                                    <div className="text-xs text-gray-400 mt-0.5">
                                        {[r.document_type, r.year_of_publication, r.page_count ? `${r.page_count} pages` : null, `${(r.file_size / 1024 / 1024).toFixed(1)} MB`].filter(Boolean).join(' · ')}
                                    </div>
                                </div>
                                <button
                                    onClick={() => handleDelete(r.id, r.title)}
                                    className="text-xs text-red-500 border border-red-200 rounded-lg px-3 py-1.5 hover:bg-red-50 shrink-0"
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
