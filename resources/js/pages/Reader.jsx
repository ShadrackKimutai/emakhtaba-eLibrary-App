import { useEffect, useState, useCallback, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { getResource } from '../api/resources';
import { myResources, relinquish } from '../api/borrowing';
import client from '../api/client';

function Countdown({ expiresAt }) {
    const calc = () => Math.max(0, Math.floor((new Date(expiresAt) - Date.now()) / 1000));
    const [secs, setSecs] = useState(calc);
    useEffect(() => {
        const t = setInterval(() => setSecs(calc()), 1000);
        return () => clearInterval(t);
    }, [expiresAt]);
    const h = Math.floor(secs / 3600);
    const m = Math.floor((secs % 3600) / 60);
    const s = secs % 60;
    return (
        <span className={`font-mono text-xs ${secs < 300 ? 'text-red-400' : 'text-gray-400'}`}>
            {secs === 0 ? 'Expired' : `${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`}
        </span>
    );
}

function PreparationScreen({ resource, borrow, preparation, onReturn, returning }) {
    const pct          = preparation?.percent ?? 0;
    const generated    = preparation?.generated ?? 0;
    const total        = preparation?.total ?? 0;
    const indeterminate = !total;

    return (
        <div className="-mx-4 -mt-8 flex flex-col items-center justify-center bg-gray-950 px-6" style={{ minHeight: 'calc(100vh - 56px)' }}>

            {/* Top bar with title + timer */}
            <div className="absolute top-0 left-0 right-0 flex items-center gap-3 px-4 py-2.5 bg-gray-900 border-b border-gray-800">
                <span className="flex-1 text-sm text-white font-medium truncate">{resource?.title}</span>
                {borrow && <Countdown expiresAt={borrow.expires_at} />}
                <button
                    onClick={onReturn}
                    disabled={returning}
                    className="text-xs text-red-400 hover:text-red-300 border border-red-800 hover:border-red-600 rounded-lg px-3 py-1 transition-colors shrink-0"
                >
                    {returning ? 'Returning…' : 'Return'}
                </button>
            </div>

            {/* Preparation content */}
            <div className="flex flex-col items-center gap-8 max-w-sm w-full text-center mt-14">

                {/* Animated book icon */}
                <div className="relative">
                    <svg width="64" height="64" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" className="opacity-80">
                        <rect x="15" y="8" width="2" height="18" rx="1" fill="url(#ps)" />
                        <path d="M15 9 C15 9 8 10 5 13 L5 26 C5 26 9 24 15 25 L15 9Z" fill="url(#pl)" stroke="#6366f1" strokeWidth="0.5" strokeLinejoin="round" />
                        <path d="M17 9 C17 9 24 10 27 13 L27 26 C27 26 23 24 17 25 L17 9Z" fill="url(#pr)" stroke="#818cf8" strokeWidth="0.5" strokeLinejoin="round" />
                        <defs>
                            <linearGradient id="pl" x1="5" y1="9" x2="15" y2="26" gradientUnits="userSpaceOnUse">
                                <stop offset="0%" stopColor="#4f46e5" /><stop offset="100%" stopColor="#6366f1" />
                            </linearGradient>
                            <linearGradient id="pr" x1="27" y1="9" x2="17" y2="26" gradientUnits="userSpaceOnUse">
                                <stop offset="0%" stopColor="#818cf8" /><stop offset="100%" stopColor="#a5b4fc" />
                            </linearGradient>
                            <linearGradient id="ps" x1="16" y1="8" x2="16" y2="26" gradientUnits="userSpaceOnUse">
                                <stop offset="0%" stopColor="#312e81" /><stop offset="100%" stopColor="#4338ca" />
                            </linearGradient>
                        </defs>
                    </svg>
                    {/* Spinning ring around book */}
                    <div className="absolute inset-0 -m-3 rounded-full border-2 border-transparent border-t-indigo-500 animate-spin" />
                </div>

                <div>
                    <h2 className="text-white text-lg font-semibold mb-2">Preparing your book</h2>
                    <p className="text-gray-400 text-sm leading-relaxed">
                        Your book is being prepared for reading. This may take a few minutes for longer documents.
                        Please wait until this activity is complete.
                    </p>
                </div>

                {/* Progress bar */}
                <div className="w-full">
                    <div className="flex justify-between items-center text-xs text-gray-500 mb-2">
                        <span>
                            {indeterminate
                                ? 'Getting document ready…'
                                : `${generated} of ${total} pages ready`}
                        </span>
                        {!indeterminate && (
                            <span className="font-mono text-indigo-400">{pct}%</span>
                        )}
                    </div>
                    <div className="h-2 bg-gray-800 rounded-full overflow-hidden">
                        {indeterminate ? (
                            <div className="h-full w-1/3 bg-indigo-500 rounded-full animate-[shimmer_1.5s_ease-in-out_infinite]"
                                style={{ animation: 'pulse 1.5s ease-in-out infinite' }} />
                        ) : (
                            <div
                                className="h-full bg-indigo-500 rounded-full transition-all duration-700 ease-out"
                                style={{ width: `${pct}%` }}
                            />
                        )}
                    </div>
                </div>

                <p className="text-xs text-gray-600">
                    You can leave this page and come back — your borrow timer is still running.
                </p>
            </div>
        </div>
    );
}

export default function Reader() {
    const { id } = useParams();
    const { user } = useAuth();
    const navigate = useNavigate();

    const [resource, setResource]         = useState(null);
    const [borrow, setBorrow]             = useState(null);
    const [preparation, setPreparation]   = useState(null); // null | { generated, total, percent } | 'ready'
    const [page, setPage]                 = useState(1);
    const [pageUrl, setPageUrl]           = useState(null);
    const [pageLoading, setPageLoading]   = useState(false);
    const [error, setError]               = useState('');
    const [returning, setReturning]       = useState(false);
    const pageCache                       = useRef(new Map());

    // Load resource metadata + verify active borrow
    useEffect(() => {
        if (!user) { navigate('/login'); return; }

        Promise.all([getResource(id), myResources()])
            .then(([resRes, borrowRes]) => {
                setResource(resRes.data);
                const active = borrowRes.data.find(b => String(b.resource_id) === String(id));
                if (!active) { navigate(`/resources/${id}`); return; }
                setBorrow(active);
            })
            .catch(() => navigate(`/resources/${id}`));
    }, [id, user]);

    // Poll pages-progress until all pages are generated
    useEffect(() => {
        if (!borrow || !resource) return;

        let cancelled = false;

        const check = async () => {
            try {
                const res = await client.get(`/resources/${id}/pages-progress`);
                if (cancelled) return;
                const { generated, total, percent, ready } = res.data;
                if (ready) {
                    setPreparation('ready');
                } else {
                    setPreparation({ generated, total, percent });
                }
            } catch {
                // transient network error — keep polling
            }
        };

        check();
        const interval = setInterval(() => {
            if (!cancelled) check();
        }, 2500);

        return () => {
            cancelled = true;
            clearInterval(interval);
        };
    }, [borrow, resource, id]);

    // Silently fetch a page into cache
    const prefetch = useCallback((pageNum) => {
        if (!pageNum) return;
        if (pageCache.current.has(pageNum)) return;
        pageCache.current.set(pageNum, 'loading');
        client.get(`/resources/${id}/pages/${pageNum}`, { responseType: 'blob', timeout: 60000 })
            .then(res => pageCache.current.set(pageNum, URL.createObjectURL(res.data)))
            .catch(() => pageCache.current.delete(pageNum));
    }, [id]);

    const loadPage = useCallback(async (pageNum) => {
        setPageLoading(true);
        setError('');
        try {
            let url = pageCache.current.get(pageNum);

            if (url === 'loading') {
                url = await new Promise((resolve, reject) => {
                    const check = setInterval(() => {
                        const cached = pageCache.current.get(pageNum);
                        if (cached && cached !== 'loading') { clearInterval(check); resolve(cached); }
                        if (!pageCache.current.has(pageNum))  { clearInterval(check); reject(); }
                    }, 100);
                });
            } else if (!url) {
                const res = await client.get(`/resources/${id}/pages/${pageNum}`, {
                    responseType: 'blob',
                    timeout: 60000,
                });
                url = URL.createObjectURL(res.data);
                pageCache.current.set(pageNum, url);
            }

            setPageUrl(url);
            setPage(pageNum);
            prefetch(pageNum + 1);
        } catch (err) {
            if (err?.response?.status === 403) navigate(`/resources/${id}`);
            else if (err?.response?.status === 404) setError('No more pages.');
            else setError('Failed to load page. Please try again.');
        } finally {
            setPageLoading(false);
        }
    }, [id, prefetch]);

    // Start reading as soon as preparation finishes
    useEffect(() => {
        if (preparation === 'ready') loadPage(1);
    }, [preparation]);

    // Keyboard navigation
    useEffect(() => {
        const handler = (e) => {
            if (pageLoading) return;
            if (e.key === 'ArrowRight' || e.key === 'ArrowDown') goNext();
            if (e.key === 'ArrowLeft'  || e.key === 'ArrowUp')   goPrev();
        };
        window.addEventListener('keydown', handler);
        return () => window.removeEventListener('keydown', handler);
    }, [page, pageLoading, resource]);

    const goPrev = () => { if (page > 1) loadPage(page - 1); };
    const goNext = () => {
        if (!resource?.page_count || page < resource.page_count) loadPage(page + 1);
    };

    const handleReturn = async () => {
        if (!confirm('Return this resource early?')) return;
        setReturning(true);
        try {
            await relinquish(borrow.id);
            navigate('/dashboard');
        } catch {
            setReturning(false);
        }
    };

    const prevent = (e) => e.preventDefault();

    // Loading initial data
    if (!resource || !borrow) {
        return (
            <div className="flex items-center justify-center py-32 text-gray-400">
                <div className="w-6 h-6 border-2 border-gray-600 border-t-indigo-500 rounded-full animate-spin mr-3" />
                Loading…
            </div>
        );
    }

    // Preparation phase — pages are being generated
    if (preparation !== 'ready') {
        return (
            <PreparationScreen
                resource={resource}
                borrow={borrow}
                preparation={preparation}
                onReturn={handleReturn}
                returning={returning}
            />
        );
    }

    const atStart = page <= 1;
    const atEnd   = resource.page_count > 0 && page >= resource.page_count;

    return (
        <div className="-mx-4 -mt-8 flex flex-col bg-gray-950" style={{ minHeight: 'calc(100vh - 56px)' }}>

            {/* ── Top bar ── */}
            <div className="flex items-center gap-3 px-4 py-2.5 bg-gray-900 border-b border-gray-800 shrink-0">
                <Link
                    to={`/resources/${id}`}
                    className="text-gray-400 hover:text-white text-sm transition-colors shrink-0"
                >
                    ← Back
                </Link>
                <span className="flex-1 text-sm text-white font-medium truncate">{resource.title}</span>
                <Countdown expiresAt={borrow.expires_at} />
                <button
                    onClick={handleReturn}
                    disabled={returning}
                    className="text-xs text-red-400 hover:text-red-300 border border-red-800 hover:border-red-600 rounded-lg px-3 py-1 transition-colors shrink-0"
                >
                    {returning ? 'Returning…' : 'Return'}
                </button>
            </div>

            {/* ── Page viewer ── */}
            <div
                className="flex-1 flex items-center justify-center p-4 overflow-hidden select-none"
                onContextMenu={prevent}
            >
                {pageLoading ? (
                    <div className="text-center text-gray-500">
                        <div className="w-8 h-8 border-2 border-gray-600 border-t-indigo-500 rounded-full animate-spin mx-auto mb-3" />
                        <p className="text-sm">Loading…</p>
                    </div>
                ) : error ? (
                    <div className="text-center">
                        <p className="text-gray-400 text-sm mb-3">{error}</p>
                        <button onClick={() => loadPage(page)} className="text-indigo-400 text-sm hover:underline">
                            Retry
                        </button>
                    </div>
                ) : pageUrl ? (
                    <img
                        src={pageUrl}
                        alt={`Page ${page}`}
                        className="max-h-full max-w-full object-contain shadow-2xl rounded"
                        draggable={false}
                        onContextMenu={prevent}
                        onDragStart={prevent}
                        style={{ userSelect: 'none', WebkitUserSelect: 'none', pointerEvents: 'none' }}
                    />
                ) : null}
            </div>

            {/* ── Bottom navigation ── */}
            <div className="flex items-center justify-between px-6 py-3 bg-gray-900 border-t border-gray-800 shrink-0">
                <button
                    onClick={goPrev}
                    disabled={atStart || pageLoading}
                    className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm bg-gray-800 text-gray-300 hover:bg-gray-700 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                >
                    ← Previous
                </button>

                <div className="text-center">
                    <p className="text-sm text-gray-300">
                        Page {page}{resource.page_count > 0 ? ` of ${resource.page_count}` : ''}
                    </p>
                    {resource.page_count > 0 && (
                        <div className="mt-1 h-1 w-32 bg-gray-700 rounded-full overflow-hidden">
                            <div
                                className="h-full bg-indigo-500 rounded-full transition-all duration-300"
                                style={{ width: `${(page / resource.page_count) * 100}%` }}
                            />
                        </div>
                    )}
                </div>

                <button
                    onClick={goNext}
                    disabled={atEnd || pageLoading}
                    className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm bg-gray-800 text-gray-300 hover:bg-gray-700 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                >
                    Next →
                </button>
            </div>
        </div>
    );
}
