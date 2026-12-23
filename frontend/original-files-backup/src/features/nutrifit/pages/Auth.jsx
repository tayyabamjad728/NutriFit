import { useEffect, useState } from 'react';
import { Link, useNavigate } from '@tanstack/react-router';
import { ArrowRight, ArrowLeft, Activity, Leaf, CheckCircle2, LoaderCircle, MailCheck } from 'lucide-react';
import { authService } from '../services/api';
import { useNutriFit } from '../store';
import { Button, Field, PasswordField, Modal } from '../components/ui';
import { validateFullName, validatePassword, isEmail } from '../data/validators';

export function Login() { return <AuthPage mode="login" />; }
export function Signup() { return <AuthPage mode="signup" />; }
export function ForgotPassword() { return <AuthPage mode="forgot" />; }
export function ResetPassword() { return <AuthPage mode="reset" />; }

// counts down once per second; returns the seconds left
function useCountdown(start) {
  const [left, setLeft] = useState(0);
  useEffect(() => { setLeft(start); }, [start]);
  useEffect(() => {
    if (left <= 0) return undefined;
    const timer = setTimeout(() => setLeft(value => value - 1), 1000);
    return () => clearTimeout(timer);
  }, [left]);
  return [left, setLeft];
}
const clock = seconds => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

function AuthPage({ mode }) {
  const { setSession } = useNutriFit();
  const navigate = useNavigate();
  const signup = mode === 'signup', forgot = mode === 'forgot', reset = mode === 'reset', login = mode === 'login';
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '', terms: false, remember: false });
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [success, setSuccess] = useState(false);
  const [termsOpen, setTermsOpen] = useState(false);
  // email verification step of sign-up
  const [otp, setOtp] = useState(null); // { email } while waiting for the code
  const [code, setCode] = useState('');
  const [resendStart, setResendStart] = useState(0);
  const [expiryStart, setExpiryStart] = useState(0);
  const [resendLeft, setResendLeft] = useCountdown(resendStart);
  const [expiresLeft] = useCountdown(expiryStart);

  const title = signup ? 'Start your wellness journey' : forgot ? 'Forgot your password?' : reset ? 'Choose a new password' : 'Welcome back';
  const change = e => {
    const { name, value } = e.target;
    setForm(f => ({ ...f, [name]: value }));
    setFieldErrors(errs => ({ ...errs, [name]: '' }));
  };

  const validate = () => {
    const errs = {};
    if (signup) errs.name = validateFullName(form.name);
    if (!reset && !isEmail(form.email)) errs.email = 'Enter a valid email address.';
    if (signup || reset) errs.password = validatePassword(form.password);
    if ((signup || reset) && !errs.password && form.password !== form.confirm) errs.confirm = 'Your passwords don’t match.';
    if (login && !form.password) errs.password = 'Enter your password.';
    setFieldErrors(errs);
    return !Object.values(errs).some(Boolean);
  };

  const submit = async e => {
    e.preventDefault();
    setError('');
    if (!validate()) return;
    setLoading(true);
    try {
      if (forgot) {
        await authService.forgotPassword(form.email);
        setSuccess(true);
      } else if (reset) {
        const token = new URLSearchParams(window.location.search).get('token') || '';
        if (!token) throw new Error('This reset link is incomplete. Open the link from your email again.');
        await authService.resetPassword({ token, password: form.password });
        setSuccess(true);
      } else if (signup) {
        const result = await authService.signup(form);
        setOtp({ email: result.email });
        setCode('');
        setResendStart(result.resendAfterSeconds);
        setExpiryStart(result.expiresInSeconds);
      } else {
        const result = await authService.login(form);
        setSession({ loggedIn: true, email: result.email });
        setForm(f => ({ ...f, password: '', confirm: '' }));
        navigate({ to: '/' });
      }
    } catch (err) {
      if (err.retryAfter) setResendLeft(err.retryAfter);
      setError(err.message || 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const verify = async e => {
    e.preventDefault();
    setError('');
    if (!/^\d{6}$/.test(code)) { setError('Enter the 6-digit code from your email.'); return; }
    setLoading(true);
    try {
      const result = await authService.verifyOtp({ email: otp.email, code });
      setSession({ loggedIn: true, email: result.email });
      navigate({ to: '/' });
    } catch (err) {
      setError(err.message || 'Could not verify the code. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const resend = async () => {
    setError('');
    setLoading(true);
    try {
      const result = await authService.resendOtp(otp.email);
      setCode('');
      setResendStart(result.resendAfterSeconds);
      setExpiryStart(result.expiresInSeconds);
    } catch (err) {
      if (err.retryAfter) setResendLeft(err.retryAfter);
      setError(err.message || 'Could not send a new code.');
    } finally {
      setLoading(false);
    }
  };

  const passwordRule = (signup || reset) ? 'At least 8 characters' : undefined;
  const disabledSubmit = loading;

  const verifyView = <form onSubmit={verify} noValidate>
    <MailCheck size={40} className="mb-4 text-primary" />
    <h2>Check your email</h2>
    <p className="text-sm leading-6 text-muted-foreground">We sent a 6-digit code to <strong className="text-foreground">{otp?.email}</strong>. Enter it below to finish creating your account.</p>
    <label className="field mt-6"><span>Verification code</span>
      <input className="otp-input" inputMode="numeric" autoComplete="one-time-code" maxLength={6} pattern="\d{6}" placeholder="••••••" aria-label="6-digit verification code"
        value={code} onChange={e => { setCode(e.target.value.replace(/\D/g, '').slice(0, 6)); setError(''); }} autoFocus />
    </label>
    <p className="field-hint mt-2">{expiresLeft > 0 ? `Code expires in ${clock(expiresLeft)}` : 'This code has expired. Request a new one.'}</p>
    {error && <p role="alert" className="field-error mt-3">{error}</p>}
    <Button type="submit" className="mt-6 w-full" disabled={loading || code.length !== 6 || expiresLeft <= 0}>{loading ? <LoaderCircle className="animate-spin" /> : <ArrowRight />}{loading ? 'Verifying…' : 'Verify and create account'}</Button>
    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs">
      <Button type="button" variant="ghost" size="sm" onClick={() => { setOtp(null); setError(''); }}><ArrowLeft /> Change email</Button>
      <Button type="button" variant="outline" size="sm" onClick={resend} disabled={loading || resendLeft > 0}>{resendLeft > 0 ? `Resend code in ${resendLeft}s` : 'Resend code'}</Button>
    </div>
  </form>;

  const doneView = <div>
    <CheckCircle2 size={45} className="mb-5 text-primary" />
    <h2>{reset ? 'Password reset complete' : 'Check your inbox'}</h2>
    <p className="mt-3 text-sm leading-7 text-muted-foreground">{reset ? 'Your password has been changed. You can now log in with the new password.' : 'If an account exists for that email address, we have sent a password reset link. It works for 1 hour and only once. Check your spam folder too.'}</p>
    <Button asChild className="mt-6"><Link to="/login">Back to login <ArrowRight /></Link></Button>
  </div>;

  const formView = <>
    <h2>{title}</h2>
    <p className="text-sm leading-6 text-muted-foreground">{signup ? 'Small steps today. A healthier tomorrow.' : forgot ? 'Enter your email and we will send you a reset link.' : reset ? 'Choose a new password for your account.' : 'Your next healthy chapter is waiting for you.'}</p>
    <form onSubmit={submit} noValidate>
      {signup && <Field label="Full name" name="name" value={form.name} onChange={change} autoComplete="name" required error={fieldErrors.name} />}
      {!reset && <Field label="Email address" name="email" type="email" value={form.email} onChange={change} placeholder="you@example.com" autoComplete="email" required error={fieldErrors.email} />}
      {!forgot && <PasswordField label={reset ? 'New password' : 'Password'} name="password" value={form.password} onChange={change} show={show} onToggle={() => setShow(v => !v)} autoComplete={login ? 'current-password' : 'new-password'} error={fieldErrors.password} hint={passwordRule} />}
      {(signup || reset) && <PasswordField label="Confirm password" name="confirm" value={form.confirm} onChange={change} show={show} onToggle={() => setShow(v => !v)} autoComplete="new-password" error={fieldErrors.confirm} />}
      {login && <div className="mt-5 flex items-center justify-between text-xs">
        <label className="flex items-center gap-2"><input type="checkbox" checked={form.remember} onChange={e => setForm(f => ({ ...f, remember: e.target.checked }))} className="accent-primary" /> Remember me</label>
        <Link to="/forgot-password" className="text-primary">Forgot password?</Link>
      </div>}
      {signup && <label className="mt-5 flex items-center gap-2 text-xs"><input type="checkbox" required checked={form.terms} onChange={e => setForm(f => ({ ...f, terms: e.target.checked }))} className="accent-primary" /> I agree to the <Button variant="link" size="sm" type="button" className="h-auto px-0 text-xs" onClick={() => setTermsOpen(true)}>Terms & conditions</Button></label>}
      {error && <p role="alert" className="field-error mt-4">{error}</p>}
      <Button type="submit" className="mt-6 w-full" disabled={disabledSubmit || (signup && !form.terms)}>{loading ? <LoaderCircle className="animate-spin" /> : <ArrowRight />}{loading ? 'Please wait…' : signup ? 'Create account' : forgot ? 'Send reset link' : reset ? 'Reset password' : 'Log in'}</Button>
    </form>
    <p className="mt-6 text-center text-xs text-muted-foreground">{signup ? 'Already have an account? ' : forgot || reset ? 'Remember your password? ' : 'New to NutriFit? '}<Link to={signup || forgot || reset ? '/login' : '/signup'} className="font-semibold text-primary">{signup || forgot || reset ? 'Log in' : 'Create an account'}</Link></p>
  </>;

  return <div className="auth-page">
    <section className="auth-story"><div className="brand"><Activity size={32} /><span>NutriFit.</span></div><Leaf size={90} strokeWidth={1} className="mt-16 opacity-80" /><h1>A healthier you.<br />One day at a time.</h1><p>Eat well, move more, rest better. Your personal wellness journey starts with a small step.</p><p className="mt-12 text-xs">YOUR WELLNESS. YOUR PACE.</p></section>
    <section className="auth-form"><div className="auth-form-inner">
      <div className="mb-10 flex items-center gap-2 text-2xl font-bold text-primary"><Activity /> NutriFit.</div>
      {success ? doneView : otp ? verifyView : formView}
      <Modal open={termsOpen} onClose={() => setTermsOpen(false)} title="Terms & conditions" description="Please read before creating your account"><p className="text-sm leading-7 text-muted-foreground">NutriFit is a general wellness tracker. It is not a medical service, and nothing in it is a diagnosis or medical advice. Please speak with a qualified healthcare professional about any health concern. Your information is used only to provide the app to you.</p><Button onClick={() => { setForm(f => ({ ...f, terms: true })); setTermsOpen(false); }}>Agree and continue</Button></Modal>
    </div></section>
  </div>;
}
