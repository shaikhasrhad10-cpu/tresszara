import { useEffect, useState, type FormEvent } from 'react';
import { ArrowRight, LogIn, UserPlus } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useRouter } from '@/context/RouterContext';
import { trackStoreEvent } from '@/lib/analytics';
import { Turnstile, TURNSTILE_SITE_KEY } from '@/components/Turnstile';

export function LoginPage() {
  const { session, loading, signIn, signUp, requestPasswordReset } = useAuth();
  const { navigate } = useRouter();
  const [mode, setMode] = useState<'sign-in' | 'sign-up'>('sign-in');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [resetRequested, setResetRequested] = useState(false);
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const [captchaNonce, setCaptchaNonce] = useState(0);
  const captchaMissing = Boolean(TURNSTILE_SITE_KEY) && !captchaToken;
  const resetCaptcha = () => {
    setCaptchaToken(null);
    setCaptchaNonce((value) => value + 1);
  };

  useEffect(() => {
    if (session && !loading) navigate({ name: 'account' });
  }, [loading, navigate, session]);

  if (session) {
    return null;
  }

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMessage(null);
    setSubmitting(true);
    const result = mode === 'sign-in'
      ? await signIn(email.trim(), password, captchaToken ?? undefined)
      : await signUp(email.trim(), password, captchaToken ?? undefined);
    setSubmitting(false);
    resetCaptcha();
    if (result.error) {
      setMessage(result.error);
      return;
    }
    trackStoreEvent(mode === 'sign-in' ? 'login' : 'sign_up', { method: 'password' });
    if (mode === 'sign-up') {
      setMessage('Account created. Check your email if confirmation is enabled, then sign in.');
      setMode('sign-in');
    } else {
      navigate({ name: 'account' });
    }
  };

  const requestReset = async () => {
    setMessage(null);
    if (!email.trim()) {
      setMessage('Enter your email address first.');
      return;
    }
    if (captchaMissing) {
      setMessage('Please complete the security check first.');
      return;
    }
    setSubmitting(true);
    const result = await requestPasswordReset(email.trim(), captchaToken ?? undefined);
    setSubmitting(false);
    resetCaptcha();
    if (result.error) {
      setMessage(result.error);
      return;
    }
    setResetRequested(true);
    setMessage('If an account exists for this email, a password-reset link is on its way. Check your inbox and spam folder.');
  };

  if (loading) {
    return <div className="container-narrow py-24 text-center text-sm text-ink-700/60">Checking your account…</div>;
  }

  return (
    <div className="container-narrow py-20">
      <div className="mx-auto max-w-md border border-cream-200 bg-cream-100 p-6 sm:p-9">
        <p className="section-eyebrow">Tresszara account</p>
        <h1 className="mt-2 font-serif text-4xl text-ink-900">{mode === 'sign-in' ? 'Welcome back' : 'Make an account'}</h1>
        <p className="mt-3 text-sm leading-relaxed text-ink-700/70">
          Save your details, revisit your orders, and keep your favorite pieces close.
        </p>
        <form onSubmit={submit} className="mt-8 space-y-5">
          <div>
            <label className="label-text" htmlFor="account-email">Email</label>
            <input id="account-email" className="input-field" type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" required />
          </div>
          <div>
            <label className="label-text" htmlFor="account-password">Password</label>
            <input id="account-password" className="input-field" type="password" value={password} onChange={(event) => setPassword(event.target.value)} minLength={6} autoComplete={mode === 'sign-in' ? 'current-password' : 'new-password'} required />
          </div>
          {message && <p className="border border-clay-500/30 bg-clay-500/10 px-3 py-2 text-sm text-ink-800">{message}</p>}
          <Turnstile key={captchaNonce} onToken={setCaptchaToken} />
          <button type="submit" disabled={submitting || captchaMissing} className="btn-primary w-full">
            {mode === 'sign-in' ? <LogIn size={16} /> : <UserPlus size={16} />}
            {submitting ? 'Please wait…' : mode === 'sign-in' ? 'Sign in' : 'Create account'}
          </button>
        </form>
        {mode === 'sign-in' && !resetRequested && (
          <button type="button" onClick={requestReset} disabled={submitting} className="mt-4 w-full text-center text-xs uppercase tracking-widest2 text-clay-700 transition-colors hover:text-ink-900">
            Forgot your password?
          </button>
        )}
        <button
          type="button"
          onClick={() => { setMode(mode === 'sign-in' ? 'sign-up' : 'sign-in'); setMessage(null); setResetRequested(false); }}
          className="mt-5 w-full text-center text-xs uppercase tracking-widest2 text-ink-700 transition-colors hover:text-ink-900"
        >
          {mode === 'sign-in' ? 'Create a Tresszara account' : 'Already have an account? Sign in'}
        </button>
        <button onClick={() => navigate({ name: 'shop' })} className="mx-auto mt-8 flex items-center gap-2 text-xs uppercase tracking-widest2 text-clay-700 hover:text-ink-900">
          Continue shopping <ArrowRight size={14} />
        </button>
      </div>
    </div>
  );
}
