import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { LockKeyhole, LogIn } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import { Turnstile, TURNSTILE_SITE_KEY } from '@/components/Turnstile';

export function AdminAccess({ children }: { children: ReactNode }) {
  const { session, loading, signIn, requestPasswordReset, signOut } = useAuth();
  const [isStoreAdmin, setIsStoreAdmin] = useState(false);
  const [adminCheckLoading, setAdminCheckLoading] = useState(false);
  const [adminCheckError, setAdminCheckError] = useState<string | null>(null);
  const [adminCheckValue, setAdminCheckValue] = useState<boolean | null>(null);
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
    let active = true;
    if (!session) {
      setIsStoreAdmin(false);
      setAdminCheckLoading(false);
      return () => { active = false; };
    }

    setAdminCheckLoading(true);
    setAdminCheckError(null);
    setAdminCheckValue(null);
    supabase.rpc('is_store_admin').then(({ data, error }) => {
      if (!active) return;
      setAdminCheckValue(Boolean(data));
      setAdminCheckError(error?.message ?? null);
      setIsStoreAdmin(Boolean(data) && !error);
      setAdminCheckLoading(false);
    });

    return () => { active = false; };
  }, [session]);

  if (loading || (session && adminCheckLoading)) {
    return <div className="container-narrow py-24 text-center text-sm text-ink-700/60">Checking store access…</div>;
  }

  if (session && isStoreAdmin) return <>{children}</>;

  if (session) {
    const rerunCheck = async () => {
      setAdminCheckLoading(true);
      setAdminCheckError(null);
      const { data, error } = await supabase.rpc('is_store_admin');
      setAdminCheckValue(Boolean(data));
      setAdminCheckError(error?.message ?? null);
      setIsStoreAdmin(Boolean(data) && !error);
      setAdminCheckLoading(false);
    };

    const clearStaleSession = async () => {
      await supabase.auth.signOut({ scope: 'local' });
      const projectRef = new URL(import.meta.env.VITE_SUPABASE_URL).hostname.split('.')[0];
      window.localStorage.removeItem(`sb-${projectRef}-auth-token`);
      window.location.replace('/admin');
    };

    return <div className="container-narrow py-24 text-center"><p className="section-eyebrow">Store access</p><h1 className="mt-2 font-serif text-3xl text-ink-900">This account is not a store operator.</h1><p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-ink-700/70">Signed in as <strong>{session.user.email}</strong>. Sign out and use the configured store-owner account.</p><div className="mx-auto mt-8 max-w-xl border border-cream-200 bg-cream-100 p-5 text-left text-xs text-ink-700"><p className="font-medium uppercase tracking-widest2 text-ink-900">Authentication diagnostics</p><dl className="mt-4 space-y-2"><div className="flex justify-between gap-4"><dt>Project</dt><dd className="max-w-[70%] break-all text-right">{new URL(import.meta.env.VITE_SUPABASE_URL).hostname}</dd></div><div className="flex justify-between gap-4"><dt>Signed-in email</dt><dd className="max-w-[70%] break-all text-right">{session.user.email ?? 'missing'}</dd></div><div className="flex justify-between gap-4"><dt>User ID</dt><dd className="max-w-[70%] break-all text-right">{session.user.id}</dd></div><div className="flex justify-between gap-4"><dt>Admin RPC result</dt><dd className="text-right">{adminCheckValue === null ? 'not returned' : String(adminCheckValue)}</dd></div>{adminCheckError && <div className="border-t border-cream-300 pt-2 text-error"><dt>Admin RPC error</dt><dd className="mt-1 break-words">{adminCheckError}</dd></div>}</dl><button onClick={() => void rerunCheck()} disabled={adminCheckLoading} className="btn-outline mt-5 w-full">{adminCheckLoading ? 'Checking…' : 'Run authentication check again'}</button><button onClick={() => void clearStaleSession()} className="mt-3 w-full border border-clay-600 px-4 py-2 text-xs uppercase tracking-widest2 text-clay-700 hover:bg-clay-500/10">Clear stale browser session</button></div><div className="mt-6 flex justify-center gap-3"><button onClick={() => void signOut()} className="btn-outline">Sign out</button></div></div>;
  }

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMessage(null);
    setSubmitting(true);
    const result = await signIn(email.trim(), password, captchaToken ?? undefined);
    setSubmitting(false);
    resetCaptcha();
    setMessage(result.error);
  };

  const requestReset = async () => {
    setMessage(null);
    if (!email.trim()) {
      setMessage('Enter your admin email address first.');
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
    setMessage('If this admin account exists, a password-reset link is on its way. Check your inbox and spam folder.');
  };

  return (
    <div className="container-narrow py-20">
      <div className="mx-auto max-w-md border border-cream-200 bg-cream-100 p-6 sm:p-8">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-ink-800 text-cream-50">
          <LockKeyhole size={21} />
        </div>
        <p className="section-eyebrow mt-6">Tresszara Store</p>
        <h1 className="mt-2 font-serif text-3xl text-ink-900">Store team sign in</h1>
        <p className="mt-3 text-sm leading-relaxed text-ink-700/70">Sign in with a configured store-operator account to manage products, site text, and private customer orders.</p>

        <form onSubmit={submit} className="mt-7 space-y-4">
          <div>
            <label className="label-text" htmlFor="admin-email">Email</label>
            <input id="admin-email" className="input-field" type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" required />
          </div>
          <div>
            <label className="label-text" htmlFor="admin-password">Password</label>
            <input id="admin-password" className="input-field" type="password" value={password} onChange={(event) => setPassword(event.target.value)} minLength={6} autoComplete="current-password" required />
          </div>
          {message && <p className="border border-clay-500/30 bg-clay-500/10 px-3 py-2 text-sm text-ink-800">{message}</p>}
          <Turnstile key={captchaNonce} onToken={setCaptchaToken} />
          <button type="submit" disabled={submitting || captchaMissing} className="btn-primary w-full">
            <LogIn size={16} />
            {submitting ? 'Please wait…' : 'Sign in'}
          </button>
        </form>

        {!resetRequested && (
          <button type="button" onClick={requestReset} disabled={submitting} className="mt-4 w-full text-center text-xs uppercase tracking-widest2 text-clay-700 transition-colors hover:text-ink-900">
            Forgot your password?
          </button>
        )}

      </div>
    </div>
  );
}
