import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { registerPremium, registerShortTerm, resendVerification } from '../api/auth';
import { useAuth } from '../contexts/AuthContext';

function VerificationSent({ email, userType }) {
    const navigate = useNavigate();
    const [resending, setResending] = useState(false);
    const [resent, setResent] = useState(false);
    const [resendError, setResendError] = useState('');

    const handleResend = async () => {
        setResending(true);
        setResendError('');
        try {
            await resendVerification();
            setResent(true);
        } catch {
            setResendError('Failed to resend. Please try again.');
        } finally {
            setResending(false);
        }
    };

    return (
        <div className="max-w-md mx-auto mt-16 text-center">
            <div className="text-5xl mb-4">✉️</div>
            <h1 className="text-2xl font-semibold mb-2">Check your inbox</h1>
            {userType === 'short_term' ? (
                <p className="text-gray-500 text-sm mb-6">
                    We sent your temporary password and a verification link to <strong>{email}</strong>.
                    Click the link in the email before borrowing resources.
                </p>
            ) : (
                <p className="text-gray-500 text-sm mb-6">
                    We sent a verification link to <strong>{email}</strong>.
                    Click it to activate full access to borrowing.
                </p>
            )}

            {resent ? (
                <div className="bg-green-50 text-green-700 text-sm px-4 py-3 rounded-lg mb-4">
                    Verification email resent — check your inbox.
                </div>
            ) : (
                <>
                    {resendError && (
                        <div className="bg-red-50 text-red-700 text-sm px-4 py-3 rounded-lg mb-4">{resendError}</div>
                    )}
                    <button
                        onClick={handleResend}
                        disabled={resending}
                        className="text-sm text-indigo-600 hover:underline disabled:opacity-50 mb-4 block mx-auto"
                    >
                        {resending ? 'Sending…' : "Didn't get the email? Resend"}
                    </button>
                </>
            )}

            <button
                onClick={() => navigate('/dashboard')}
                className="w-full bg-indigo-600 text-white py-2 rounded-lg hover:bg-indigo-700 text-sm font-medium mb-3"
            >
                Continue to dashboard
            </button>
            <p className="text-xs text-gray-400">
                You can browse resources now. Email verification is required to borrow.
            </p>
        </div>
    );
}

export default function Register() {
    const { login } = useAuth();
    const [type, setType] = useState('premium');
    const [form, setForm] = useState({ name: '', email: '', password: '', password_confirmation: '' });
    const [error, setError] = useState('');
    const [errors, setErrors] = useState({});
    const [loading, setLoading] = useState(false);
    const [verificationSent, setVerificationSent] = useState(false);
    const [registeredEmail, setRegisteredEmail] = useState('');

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setErrors({});
        setLoading(true);
        try {
            const res = type === 'premium'
                ? await registerPremium(form)
                : await registerShortTerm({ name: form.name, email: form.email });
            login(res.data.token, res.data.user);
            setRegisteredEmail(form.email);
            setVerificationSent(true);
        } catch (err) {
            if (err.response?.status === 422) {
                setErrors(err.response.data.errors ?? {});
            } else {
                setError(err.response?.data?.message ?? 'Registration failed.');
            }
        } finally {
            setLoading(false);
        }
    };

    if (verificationSent) {
        return <VerificationSent email={registeredEmail} userType={type} />;
    }

    const field = (key) => ({
        value: form[key],
        onChange: (e) => setForm({ ...form, [key]: e.target.value }),
        className: `w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 ${errors[key] ? 'border-red-400' : 'border-gray-300'}`,
    });

    return (
        <div className="max-w-md mx-auto mt-16">
            <h1 className="text-2xl font-semibold mb-2 text-center">Create account</h1>

            <div className="flex rounded-lg overflow-hidden border border-gray-200 mb-6">
                {['premium', 'short_term'].map((t) => (
                    <button
                        key={t}
                        onClick={() => setType(t)}
                        className={`flex-1 py-2 text-sm font-medium ${type === t ? 'bg-indigo-600 text-white' : 'bg-white text-gray-600 hover:bg-gray-50'}`}
                    >
                        {t === 'premium' ? 'Premium' : 'Short-term'}
                    </button>
                ))}
            </div>

            {error && (
                <div className="bg-red-50 text-red-700 text-sm px-4 py-3 rounded-lg mb-4">{error}</div>
            )}

            <form onSubmit={handleSubmit} className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 space-y-4">
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                        Name {type === 'short_term' && <span className="text-gray-400">(optional)</span>}
                    </label>
                    <input type="text" {...field('name')} />
                    {errors.name && <p className="text-red-500 text-xs mt-1">{errors.name[0]}</p>}
                </div>

                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                    <input type="email" required {...field('email')} />
                    {errors.email && <p className="text-red-500 text-xs mt-1">{errors.email[0]}</p>}
                </div>

                {type === 'premium' && (
                    <>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
                            <input type="password" required {...field('password')} />
                            {errors.password && <p className="text-red-500 text-xs mt-1">{errors.password[0]}</p>}
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Confirm password</label>
                            <input type="password" required {...field('password_confirmation')} />
                        </div>
                    </>
                )}

                {type === 'short_term' && (
                    <p className="text-xs text-gray-500 bg-gray-50 rounded-lg p-3">
                        A temporary password will be sent to your email. You can borrow up to 2 resources at a time.
                    </p>
                )}

                <button
                    type="submit"
                    disabled={loading}
                    className="w-full bg-indigo-600 text-white py-2 rounded-lg hover:bg-indigo-700 disabled:opacity-50 text-sm font-medium"
                >
                    {loading ? 'Creating account…' : 'Create account'}
                </button>
            </form>

            <p className="text-center text-sm text-gray-500 mt-4">
                Already have an account?{' '}
                <Link to="/login" className="text-indigo-600 hover:underline">Sign in</Link>
            </p>
        </div>
    );
}
