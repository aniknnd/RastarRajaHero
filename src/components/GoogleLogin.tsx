import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { AlertCircle, Loader2, Lock, LogIn, Phone } from 'lucide-react';
import {
  getGoogleClientId,
  loadGoogleIdentityScript,
  logUserToDevTerminal,
  parseGoogleCredential,
  storeUser,
  type GoogleUser,
} from '../auth/googleAuth';
import { loginWithPhone } from '../auth/niloyAuth';

interface GoogleLoginProps {
  /** Called once with the signed-in rider; App then reveals the main game UI. */
  onSuccess: (user: GoogleUser) => void;
}

type Status = 'loading' | 'ready' | 'signing-in' | 'error';

const BUTTON_OPTIONS = {
  type: 'standard',
  theme: 'filled_black',
  size: 'large',
  shape: 'pill',
  text: 'signin_with',
  width: 300,
  locale: 'en',
} as const;

export function GoogleLogin({ onSuccess }: GoogleLoginProps) {
  const clientId = getGoogleClientId();
  const isDemoMode = !clientId;

  const buttonRef = useRef<HTMLDivElement | null>(null);
  const [status, setStatus] = useState<Status>(isDemoMode ? 'ready' : 'loading');
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  // Phone/password alternative (Niloymotors backend via the server proxy).
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [phoneError, setPhoneError] = useState<string | null>(null);
  const [phoneSubmitting, setPhoneSubmitting] = useState(false);

  useEffect(() => {
    if (!clientId) return;

    let cancelled = false;
    setStatus('loading');
    setError(null);

    void loadGoogleIdentityScript()
      .then(() => {
        if (cancelled) return;
        const google = window.google;
        if (!google?.accounts?.id) throw new Error('Google login is unavailable');

        google.accounts.id.initialize({
          client_id: clientId,
          callback: (response) => {
            if (cancelled) return;
            setStatus('signing-in');
            setError(null);
            try {
              const user = parseGoogleCredential(response.credential, clientId);
              storeUser(user);
              logUserToDevTerminal(user, 'sign-in');
              onSuccess(user);
            } catch (cause) {
              setError(cause instanceof Error ? cause.message : 'Google sign-in failed. Please try again.');
              setStatus('error');
            }
          },
          ux_mode: 'popup',
          // Returning riders skip the account chooser; One Tap can sign them
          // in automatically without clicking the button at all.
          auto_select: true,
          use_fedcm_for_button: true,
          button_auto_select: true,
        });

        const container = buttonRef.current;
        if (container) {
          container.replaceChildren();
          google.accounts.id.renderButton(container, BUTTON_OPTIONS);
        }
        setStatus('ready');

        // Must run on page load (not from a click handler). If this rider has a
        // single Google session that already granted consent, the credential
        // comes back with no click. Otherwise the button below is the fallback.
        google.accounts.id.prompt();
      })
      .catch((cause: unknown) => {
        if (cancelled) return;
        setError(cause instanceof Error ? cause.message : 'Could not load Google sign-in.');
        setStatus('error');
      });

    return () => {
      cancelled = true;
    };
  }, [clientId, onSuccess, attempt]);

  const handleRetry = useCallback(() => setAttempt((value) => value + 1), []);

  const handlePhoneSubmit = useCallback(
    async (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      setPhoneError(null);
      if (!phone.trim()) {
        setPhoneError('ফোন নম্বর দিন।');
        return;
      }
      if (!password) {
        setPhoneError('পাসওয়ার্ড দিন।');
        return;
      }
      setPhoneSubmitting(true);
      try {
        const user = await loginWithPhone(phone, password);
        onSuccess(user);
      } catch (cause) {
        setPhoneError(cause instanceof Error ? cause.message : 'লগইন করা যায়নি।');
      } finally {
        setPhoneSubmitting(false);
      }
    },
    [phone, password, onSuccess]
  );

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center overflow-y-auto bg-gradient-to-br from-slate-950 via-amber-950/90 to-slate-950 p-4">
      {/* Decorative glows, kept behind the card */}
      <div className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full bg-amber-500/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-32 -right-20 h-80 w-80 rounded-full bg-red-600/20 blur-3xl" />

      <div className="relative w-full max-w-md overflow-hidden rounded-2xl border border-amber-400/30 bg-slate-950/90 p-6 shadow-[0_24px_80px_rgba(0,0,0,0.8)] backdrop-blur sm:p-8">
        <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-transparent via-amber-400 to-transparent" />

        <img
          src={`${import.meta.env.BASE_URL}assets/coverphoto/bhaibrotherslogo.webp`}
          alt="Bhai Brothers — DTA"
          draggable={false}
          className="mx-auto w-full max-w-[260px] select-none object-contain drop-shadow-[0_4px_18px_rgba(0,0,0,0.85)] sm:max-w-[310px]"
        />
        <h1 className="font-bengali mb-7 mt-2 text-center text-sm font-extrabold tracking-wide text-amber-200 sm:text-base">
          DTA — দেশে থাকি আমি
        </h1>

        {!isDemoMode && (
          <div className="flex min-h-[48px] justify-center" aria-busy={status === 'loading' || status === 'signing-in'}>
            <div ref={buttonRef} className={status === 'error' ? 'opacity-40' : ''} />
          </div>
        )}

        {status === 'loading' && (
          <p className="font-bengali mt-2 flex items-center justify-center gap-2 text-xs text-slate-400">
            <Loader2 className="h-3.5 w-3.5 animate-spin" /> Google লগইন প্রস্তুত হচ্ছে…
          </p>
        )}

        {status === 'signing-in' && (
          <p className="font-bengali mt-3 flex items-center justify-center gap-2 text-sm text-amber-200">
            <Loader2 className="h-4 w-4 animate-spin" /> লগইন হচ্ছে…
          </p>
        )}

        {status === 'error' && error && (
          <div className="mt-3 rounded-lg border border-red-400/50 bg-red-950/60 p-3 text-center" role="alert">
            <p className="font-bengali flex items-center justify-center gap-2 text-sm font-bold text-red-200">
              <AlertCircle className="h-4 w-4 shrink-0" /> লগইন করা যায়নি
            </p>
            <p className="mt-1 text-xs text-red-200/80">{error}</p>
            <button
              type="button"
              onClick={handleRetry}
              className="mt-3 rounded-md border border-amber-400/70 bg-amber-400/10 px-4 py-1.5 text-xs font-bold text-amber-200 hover:bg-amber-400/20"
            >
              আবার চেষ্টা করুন / Retry
            </button>
          </div>
        )}

        {!isDemoMode && (
          <div className="my-5 flex items-center gap-3">
            <span className="h-px flex-1 bg-slate-700/70" />
            <span className="font-bengali text-[11px] font-bold text-slate-400">অথবা</span>
            <span className="h-px flex-1 bg-slate-700/70" />
          </div>
        )}

        <form onSubmit={handlePhoneSubmit} className="space-y-2.5">
          <label className="relative block">
            <Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              placeholder="ফোন নম্বর"
              aria-label="ফোন নম্বর"
              className="font-bengali w-full rounded-xl border border-slate-700 bg-slate-900/90 py-3 pl-10 pr-3 text-sm text-white outline-none placeholder:text-slate-500 focus:border-amber-400/70 focus:ring-2 focus:ring-amber-400/20"
            />
          </label>
          <label className="relative block">
            <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="পাসওয়ার্ড"
              aria-label="পাসওয়ার্ড"
              className="font-bengali w-full rounded-xl border border-slate-700 bg-slate-900/90 py-3 pl-10 pr-3 text-sm text-white outline-none placeholder:text-slate-500 focus:border-amber-400/70 focus:ring-2 focus:ring-amber-400/20"
            />
          </label>
          {phoneError && (
            <p className="font-bengali rounded-lg border border-red-400/50 bg-red-950/50 px-3 py-2 text-center text-xs text-red-200" role="alert">
              {phoneError}
            </p>
          )}
          <button
            type="submit"
            disabled={phoneSubmitting}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-amber-400/60 bg-gradient-to-r from-amber-500 to-red-600 px-5 py-3 text-sm font-extrabold text-slate-950 shadow-lg transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {phoneSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogIn className="h-4 w-4" />}
            <span className="font-bengali">{phoneSubmitting ? 'লগইন হচ্ছে…' : 'ফোন দিয়ে লগইন'}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
