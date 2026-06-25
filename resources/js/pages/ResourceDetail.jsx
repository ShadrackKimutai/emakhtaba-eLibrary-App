import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { getResource } from '../api/resources';
import { initiateBorrow, myResources } from '../api/borrowing';
import { resendVerification } from '../api/auth';
import { useAuth } from '../contexts/AuthContext';

function MetaRow({ label, value }) {
    if (!value && value !== 0) return null;
    return (
        <div className="flex flex-col">
            <span className="text-[10px] uppercase tracking-wider text-gray-400 font-medium">{label}</span>
            <span className="text-sm text-gray-700 mt-0.5 break-words">{value}</span>
        </div>
    );
}

function formatExpiresAt(iso) {
    const dt = new Date(iso);
    const days   = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
    const months = ['January','February','March','April','May','June','July','August','September','October','November','December'];
    const h = dt.getHours();
    const ampm  = h >= 12 ? 'PM' : 'AM';
    const hour  = h % 12 || 12;
    const mins  = String(dt.getMinutes()).padStart(2, '0');
    return `${days[dt.getDay()]}, ${dt.getDate()} ${months[dt.getMonth()]} ${dt.getFullYear()} at ${hour}:${mins} ${ampm}`;
}

function joinArray(arr) {
    if (!arr || !arr.length) return null;
    return Array.isArray(arr) ? arr.join(', ') : arr;
}

export default function ResourceDetail() {
    const { id } = useParams();
    const { user } = useAuth();
    const navigate = useNavigate();
    const [resource, setResource] = useState(null);
    const [loading, setLoading] = useState(true);
    const [borrowing, setBorrowing] = useState(false);
    const [message, setMessage] = useState('');
    const [borrowType, setBorrowType] = useState('day');
    const [activeBorrow, setActiveBorrow] = useState(null);
    const [unavailableUntil, setUnavailableUntil] = useState(null);
    const [emailNotVerified, setEmailNotVerified] = useState(false);
    const [resendingVerification, setResendingVerification] = useState(false);
    const [verificationResent, setVerificationResent] = useState(false);

    useEffect(() => {
        getResource(id)
            .then((r) => setResource(r.data))
            .catch(() => setMessage('Failed to load resource.'))
            .finally(() => setLoading(false));

        if (user) {
            myResources()
                .then((r) => {
                    const found = r.data.find((b) => String(b.resource_id) === String(id));
                    setActiveBorrow(found ?? null);
                })
                .catch(() => {});
        }
    }, [id, user]);

    const handleBorrow = async () => {
        if (!user) { navigate('/login'); return; }
        setBorrowing(true);
        setMessage('');
        setEmailNotVerified(false);
        setVerificationResent(false);
        try {
            const type = user.user_type === 'premium' ? 'premium' : borrowType;
            const res = await initiateBorrow({ resource_id: id, borrow_type: type });
            setActiveBorrow(res.data.borrow);
            setMessage('');
        } catch (err) {
            const data = err.response?.data;
            if (data?.error === 'email_not_verified') {
                setEmailNotVerified(true);
            } else {
                setMessage(data?.message ?? 'Could not borrow this resource.');
                setUnavailableUntil(data?.expires_at ?? null);
            }
        } finally {
            setBorrowing(false);
        }
    };

    const handleResendVerification = async () => {
        setResendingVerification(true);
        try {
            await resendVerification();
            setVerificationResent(true);
        } catch {
            // silently ignore — user can try again
        } finally {
            setResendingVerification(false);
        }
    };

    if (loading) return <div className="text-center py-20 text-gray-400">Loading…</div>;
    if (!resource) return <div className="text-center py-20 text-gray-400">Resource not found.</div>;

    const cover = resource.page_images?.[0]?.image_path ?? resource.cover_image_url;
    const authors = joinArray(resource.authors);

    return (
        <div>

            {/* ── Hero banner — full viewport width ── */}
            <div
                className="relative overflow-hidden -mt-8"
                style={{ width: '100vw', marginLeft: 'calc(50% - 50vw)', height: '18rem' }}
            >
                {cover ? (
                    <>
                        <img
                            src={cover}
                            alt=""
                            className="absolute inset-0 w-full h-full object-cover scale-110 blur-md brightness-50"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-black/20" />
                    </>
                ) : (
                    <div className="absolute inset-0 bg-gradient-to-br from-indigo-800 to-indigo-950" />
                )}
                <div className="relative h-full flex flex-col justify-end max-w-6xl mx-auto px-8 pb-8 w-full">
                    {resource.document_type && (
                        <span className="text-xs font-medium text-indigo-300 uppercase tracking-widest mb-2">
                            {resource.document_type}
                        </span>
                    )}
                    <h1 className="text-3xl md:text-4xl font-bold text-white leading-tight">
                        {resource.title}
                    </h1>
                    {resource.subtitle && (
                        <p className="text-indigo-200 text-base mt-1.5">{resource.subtitle}</p>
                    )}
                    <p className="text-gray-300 text-sm mt-2">
                        {[authors, resource.year_of_publication, resource.language].filter(Boolean).join(' · ')}
                    </p>
                </div>
            </div>

            {/* ── Body ── */}
            <div className="flex gap-8 items-start py-8">

                {/* ── Left column: cover + metadata ── */}
                <div className="w-56 shrink-0 space-y-5">

                    {/* Cover image */}
                    <div className="w-full aspect-[2/3] bg-indigo-50 rounded-xl overflow-hidden shadow-lg">
                        {cover
                            ? <img src={cover} alt={resource.title} className="w-full h-full object-cover" />
                            : <div className="w-full h-full flex items-center justify-center text-indigo-200 text-5xl">📖</div>
                        }
                    </div>

                    {/* Metadata grid */}
                    <div className="bg-gray-50 rounded-xl p-4 space-y-3 border border-gray-100">
                        <MetaRow label="Author(s)"      value={authors} />
                        <MetaRow label="Editor(s)"      value={joinArray(resource.editors)} />
                        <MetaRow label="Translator(s)"  value={joinArray(resource.translators)} />
                        <MetaRow label="Publisher"      value={resource.publisher} />
                        <MetaRow label="Place"          value={resource.place_of_publication} />
                        <MetaRow label="Year"           value={resource.year_of_publication} />
                        <MetaRow label="Edition"        value={resource.edition} />
                        <MetaRow label="Series"         value={resource.series_title} />
                        <MetaRow label="ISBN"           value={resource.isbn} />
                        <MetaRow label="ISSN"           value={resource.issn} />
                        <MetaRow label="DOI"            value={resource.doi} />
                        <MetaRow label="Volume"         value={resource.volume} />
                        <MetaRow label="Issue"          value={resource.issue_number} />
                        <MetaRow label="Pages"          value={resource.page_range ?? (resource.page_count ? `${resource.page_count} pages` : null)} />
                        <MetaRow label="Language"       value={resource.language} />
                        <MetaRow label="Format"         value={resource.file_format} />
                        <MetaRow label="Institution"    value={resource.institution} />
                        <MetaRow label="Department"     value={resource.department} />
                        <MetaRow label="Conference"     value={resource.conference_name} />
                        <MetaRow label="Conf. location" value={resource.conference_location} />
                        {resource.source_url && (
                            <div className="flex flex-col">
                                <span className="text-[10px] uppercase tracking-wider text-gray-400 font-medium">URL</span>
                                <a href={resource.source_url} target="_blank" rel="noreferrer"
                                    className="text-sm text-indigo-600 hover:underline mt-0.5 break-all">
                                    {resource.source_url}
                                </a>
                            </div>
                        )}
                        {resource.keywords?.length > 0 && (
                            <div className="flex flex-col">
                                <span className="text-[10px] uppercase tracking-wider text-gray-400 font-medium">Keywords</span>
                                <div className="flex flex-wrap gap-1 mt-1">
                                    {resource.keywords.map((k) => (
                                        <span key={k} className="text-xs bg-indigo-50 text-indigo-600 px-2 py-0.5 rounded-full">
                                            {k}
                                        </span>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                {/* ── Right column: description + borrow ── */}
                <div className="flex-1 min-w-0 space-y-6">

                    {/* Description / abstract */}
                    {(resource.description || resource.abstract) && (
                        <div className="space-y-4">
                            {resource.description && (
                                <p className="text-gray-600 leading-relaxed">{resource.description}</p>
                            )}
                            {resource.abstract && resource.abstract !== resource.description && (
                                <div>
                                    <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1">Abstract</p>
                                    <p className="text-gray-600 leading-relaxed text-sm">{resource.abstract}</p>
                                </div>
                            )}
                        </div>
                    )}

                    {/* Borrow / Read */}
                    <div className="bg-white border border-gray-200 rounded-xl p-5 space-y-3">
                        {emailNotVerified && (
                            <div className="bg-amber-50 border border-amber-200 text-amber-800 text-sm px-3 py-2 rounded-lg">
                                <p className="font-medium">Email verification required</p>
                                <p className="text-xs mt-0.5 opacity-80">Please verify your email address before borrowing resources.</p>
                                {verificationResent ? (
                                    <p className="text-xs mt-2 text-green-700 font-medium">Verification email sent — check your inbox.</p>
                                ) : (
                                    <button
                                        onClick={handleResendVerification}
                                        disabled={resendingVerification}
                                        className="text-xs mt-2 text-amber-700 underline disabled:opacity-50"
                                    >
                                        {resendingVerification ? 'Sending…' : 'Resend verification email'}
                                    </button>
                                )}
                            </div>
                        )}
                        {message && (
                            <div className={`text-sm px-3 py-2 rounded-lg ${message.includes('Borrowed') ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
                                {message}
                                {unavailableUntil && (
                                    <p className="text-xs mt-1 opacity-80">
                                        Scheduled return: {formatExpiresAt(unavailableUntil)}
                                    </p>
                                )}
                            </div>
                        )}

                        {activeBorrow ? (
                            <Link
                                to={`/resources/${id}/read`}
                                className="block w-full bg-indigo-600 text-white py-2.5 rounded-lg hover:bg-indigo-700 text-sm font-medium transition-colors text-center"
                            >
                                Read now →
                            </Link>
                        ) : (
                            <>
                                {user && user.user_type !== 'premium' && (
                                    <div>
                                        <p className="text-xs text-gray-400 mb-2">Borrow duration</p>
                                        <div className="flex gap-2">
                                            {['hour', 'day', 'week'].map((t) => (
                                                <button
                                                    key={t}
                                                    onClick={() => setBorrowType(t)}
                                                    className={`px-4 py-1.5 rounded-lg border text-sm capitalize transition-colors ${borrowType === t ? 'bg-indigo-600 text-white border-indigo-600' : 'border-gray-300 text-gray-600 hover:border-indigo-400'}`}
                                                >
                                                    {t}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                )}
                                <button
                                    onClick={handleBorrow}
                                    disabled={borrowing}
                                    className="w-full bg-indigo-600 text-white py-2.5 rounded-lg hover:bg-indigo-700 disabled:opacity-50 text-sm font-medium transition-colors"
                                >
                                    {borrowing ? 'Processing…' : 'Borrow this resource'}
                                </button>
                            </>
                        )}

                        <p className="text-xs text-gray-400 text-center">
                            {resource.page_count > 0 ? `${resource.page_count} pages · ` : ''}
                            {((resource.file_size ?? 0) / 1024 / 1024).toFixed(1)} MB
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
}
