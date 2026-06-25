import { useSearchParams, Link } from 'react-router-dom';

const STATES = {
    verified: {
        icon: '✅',
        title: 'Email verified!',
        body: 'Your email address has been verified. You can now borrow resources.',
        cta: 'Browse resources',
        href: '/',
    },
    'already-verified': {
        icon: '✅',
        title: 'Already verified',
        body: 'Your email address is already verified. You\'re all set.',
        cta: 'Browse resources',
        href: '/',
    },
    invalid: {
        icon: '⚠️',
        title: 'Invalid link',
        body: 'This verification link is invalid or has expired. Log in and request a new verification email.',
        cta: 'Go to login',
        href: '/login',
    },
};

export default function EmailVerified() {
    const [params] = useSearchParams();
    const status = params.get('status') ?? 'invalid';
    const state = STATES[status] ?? STATES.invalid;

    return (
        <div className="max-w-md mx-auto mt-24 text-center">
            <div className="text-5xl mb-4">{state.icon}</div>
            <h1 className="text-2xl font-semibold mb-2">{state.title}</h1>
            <p className="text-gray-500 text-sm mb-8">{state.body}</p>
            <Link
                to={state.href}
                className="inline-block bg-indigo-600 text-white px-6 py-2.5 rounded-lg hover:bg-indigo-700 text-sm font-medium transition-colors"
            >
                {state.cta}
            </Link>
        </div>
    );
}
