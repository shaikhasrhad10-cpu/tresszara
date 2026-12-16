import { useEffect, useState, type FormEvent } from 'react';
import { ArrowRight, KeyRound, Loader2 } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useRouter } from '@/context/RouterContext';

export function ResetPasswordPage() {
  const { session, loading, updatePassword } = useAuth();
  const { navigate } = useRouter();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!loading && !session) {
      setMessage('This reset link is invalid or has expired. Request a new link from the sign-in page.');
    }
  }, [loading, session]);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMessage(null);
    if (password.length < 6) {
      setMessage('Choose a password with at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setMessage('The passwords do not match.');
      return;
    }

    setSubmitting(true);
    const result = await updatePassword(password);
    setSubmitting(false);
    if (result.error) {
      setMessage(result.error);
      return;
    }
    setSaved(true);
    setMessage('Your password has been updated. You can now sign in with it.');
  };

  if (loading) {
    return <div className="container-narrow py-24 text-center text-sm text-ink-700/60">Validating your reset link…</div>;
  }

  return (
    <div className="container-narrow py-20">
      <div className="mx-auto max-w-md border border-cream-200 bg-cream-100 p-6 sm:p-9">
        <KeyRound size={22} className="text-clay-600" />
        <p className="section-eyebrow mt-5">Tresszara account</p>
        <h1 className="mt-2 font-serif text-4xl text-ink-900">Set a new password</h1>
        <p className="mt-3 text-sm leading-relaxed text-ink-700/70">
          Choose a new password for your Tresszara account.
        </p>

        {session && !saved ? (
          <form onSubmit={submit} className="mt-8 space-y-5">
            <div>
              <label className="label-text" htmlFor="new-password">New password</label>
              <input id="new-password" className="input-field" type="password" value={password} onChange={(event) => setPassword(event.target.value)} minLength={6} autoComplete="new-password" required />
            </div>
            <div>
              <label className="label-text" htmlFor="confirm-password">Confirm new password</label>
              <input id="confirm-password" className="input-field" type="password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} minLength={6} autoComplete="new-password" required />
            </div>
            {message && <p className="border border-clay-500/30 bg-clay-500/10 px-3 py-2 text-sm text-ink-800">{message}</p>}
            <button type="submit" disabled={submitting} className="btn-primary w-full">
              {submitting ? <Loader2 size={16} className="animate-spin" /> : <KeyRound size={16} />}
              {submitting ? 'Updating password…' : 'Update password'}
            </button>
          </form>
        ) : (
          <p className="mt-6 border border-clay-500/30 bg-clay-500/10 px-3 py-2 text-sm text-ink-800">{message}</p>
        )}

        <button onClick={() => navigate({ name: saved ? 'account' : 'login' })} className="mx-auto mt-8 flex items-center gap-2 text-xs uppercase tracking-widest2 text-clay-700 hover:text-ink-900">
          {saved ? 'Go to your account' : 'Back to sign in'} <ArrowRight size={14} />
        </button>
      </div>
    </div>
  );
}
