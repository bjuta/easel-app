import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Info,
  Loader2,
  Mail,
  ShieldCheck,
  Sparkles,
  Users,
  Zap,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import SiteLogo from "@/components/feature/SiteLogo";
import ThemeToggle from "@/components/feature/ThemeToggle";
import { DEFAULT_LOGO_DARK } from "@/contexts/BrandConfigContext";

export default function AuthPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [mode, setMode] = useState<"login" | "signup">(searchParams.get("mode") === "login" ? "login" : "signup");
  const [forgotMode, setForgotMode] = useState(false);
  const [emailInput, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [shake, setShake] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [magicMode, setMagicMode] = useState(false);
  const [rememberDevice, setRememberDevice] = useState(() => localStorage.getItem("easel_remember_device") !== "false");
  const magicLinkGuard = useRef(false);
  const forgotPasswordGuard = useRef(false);

  useEffect(() => {
    const reason = searchParams.get("reason");
    if (reason === "session_expired") setInfo("Your session expired. Please sign in again to continue.");
    const hash = window.location.hash;
    if (hash.includes("type=signup") || hash.includes("access_token=")) setSuccess("Email verified! Signing you in…");
  }, [searchParams]);

  useEffect(() => {
    const hash = window.location.hash;
    if (!hash) return;
    const params = new URLSearchParams(hash.replace(/^#/, ""));
    if (params.get("type") === "recovery") navigate(`/auth/reset-password${hash}`, { replace: true });
  }, [navigate]);

  useEffect(() => {
    async function checkSession() {
      const { data } = await supabase.auth.getUser();
      if (data.user) {
        const shouldRemember = localStorage.getItem("easel_remember_device") !== "false";
        if (!shouldRemember && !sessionStorage.getItem("easel_session_active")) {
          await supabase.auth.signOut();
          navigate("/auth?reason=session_expired", { replace: true });
          return;
        }
        navigate("/studio");
      }
    }
    checkSession();
  }, [navigate]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => setCooldown((value) => value - 1), 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  function triggerShake() {
    setShake(true);
    setTimeout(() => setShake(false), 500);
  }

  function clearMessages() {
    setError(null);
    setSuccess(null);
    setInfo(null);
  }

  function switchMode(nextMode: "login" | "signup") {
    if (mode === nextMode) return;
    setMode(nextMode);
    setMagicMode(false);
    setCooldown(0);
    clearMessages();
  }

  function enterForgot() {
    setForgotMode(true);
    setMagicMode(false);
    setCooldown(0);
    clearMessages();
  }

  function exitForgot() {
    setForgotMode(false);
    setMagicMode(false);
    setCooldown(0);
    clearMessages();
  }

  async function handleSignup(event: React.FormEvent) {
    event.preventDefault();
    clearMessages();
    if (!emailInput.trim() || !password.trim()) return setError("Please enter both email and password."), triggerShake();
    if (password.length < 6) return setError("Password must be at least 6 characters."), triggerShake();
    if (password !== confirmPassword) return setError("Passwords do not match."), triggerShake();
    setLoading(true);
    const basePath = __BASE_PATH__.split("/").filter(Boolean).join("/");
    const pathPrefix = basePath ? `/${basePath}` : "";
    const emailRedirectTo = `${window.location.origin}${pathPrefix}/auth?mode=login`;
    const { data, error: signupError } = await supabase.auth.signUp({ email: emailInput.trim(), password, options: { emailRedirectTo } });
    setLoading(false);
    if (signupError) return setError(signupError.message), triggerShake();
    if (data.user) {
      if (!data.user.confirmed_at) {
        localStorage.setItem("easel_welcome_pending", "true");
        navigate(`/auth/verify?email=${encodeURIComponent(emailInput.trim())}`);
        return;
      }
      setSuccess("Account created! Setting up your workspace…");
      setTimeout(() => navigate("/onboarding"), 900);
    }
  }

  async function handleLogin(event: React.FormEvent) {
    event.preventDefault();
    clearMessages();
    if (!emailInput.trim() || !password.trim()) return setError("Please enter both email and password."), triggerShake();
    setLoading(true);
    const { data, error: loginError } = await supabase.auth.signInWithPassword({ email: emailInput.trim(), password });
    setLoading(false);
    if (loginError) {
      const message = loginError.message.toLowerCase();
      if (message.includes("email not confirmed") || message.includes("not confirmed") || message.includes("verification") || loginError.code === "email_not_confirmed") {
        navigate(`/auth/verify?email=${encodeURIComponent(emailInput.trim())}`);
        return;
      }
      setError(loginError.message);
      triggerShake();
      return;
    }
    if (data.user) {
      if (!rememberDevice) sessionStorage.setItem("easel_session_active", Date.now().toString());
      navigate("/studio");
    }
  }

  async function handleForgotPassword(event: React.FormEvent) {
    event.preventDefault();
    if (forgotPasswordGuard.current || loading) return;
    clearMessages();
    const email = emailInput.trim();
    if (!email) return setError("Please enter your email address."), triggerShake();
    forgotPasswordGuard.current = true;
    setLoading(true);
    try {
      const { error: recoveryError } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: "https://app.easelmode.com/auth/reset-password" });
      if (recoveryError) return setError(recoveryError.message), triggerShake();
      setSuccess("Reset link sent. Check your inbox and spam folder.");
      setEmail("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Password recovery request failed.");
      triggerShake();
    } finally {
      setLoading(false);
      forgotPasswordGuard.current = false;
    }
  }

  async function handleGoogleOAuth() {
    clearMessages();
    localStorage.setItem("easel_remember_device", rememberDevice ? "true" : "false");
    if (!rememberDevice) sessionStorage.setItem("easel_session_active", Date.now().toString());
    const basePath = __BASE_PATH__.split("/").filter(Boolean).join("/");
    const pathPrefix = basePath ? `/${basePath}` : "";
    const redirectTo = `${window.location.origin}${pathPrefix}/studio`;
    const { error: oauthError } = await supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo } });
    if (oauthError) return setError(oauthError.message), triggerShake();
  }

  async function handleMagicLink(event: React.FormEvent) {
    event.preventDefault();
    if (magicLinkGuard.current) return;
    magicLinkGuard.current = true;
    clearMessages();
    if (!emailInput.trim()) {
      setError("Please enter your email address.");
      triggerShake();
      magicLinkGuard.current = false;
      return;
    }
    setLoading(true);
    const basePath = __BASE_PATH__.split("/").filter(Boolean).join("/");
    const pathPrefix = basePath ? `/${basePath}` : "";
    const redirectTo = `${window.location.origin}${pathPrefix}/studio`;
    const { error: otpError } = await supabase.auth.signInWithOtp({ email: emailInput.trim(), options: { emailRedirectTo: redirectTo } });
    setLoading(false);
    if (otpError) {
      setError(otpError.message);
      triggerShake();
      magicLinkGuard.current = false;
      return;
    }
    if (!rememberDevice) sessionStorage.setItem("easel_session_active", Date.now().toString());
    setSuccess("Magic link sent! Check your inbox and spam folder.");
    setCooldown(60);
    setTimeout(() => { magicLinkGuard.current = false; }, 60000);
  }

  const valueProps = [
    { icon: Zap, label: "AI-powered generation" },
    { icon: ShieldCheck, label: "Brand guardrails" },
    { icon: Users, label: "Team workflows" },
  ];

  const labelClass = "mb-2 block font-inter text-[11px] font-semibold uppercase tracking-wider text-[var(--easel-text-muted)]";
  const inputClass = "w-full rounded-lg border border-[var(--easel-border)] bg-[var(--easel-bg)] px-4 py-3 font-inter text-sm text-[var(--easel-text)] outline-none transition-all placeholder:text-[var(--easel-text-faint)] focus:border-[var(--easel-accent)] focus:ring-2 focus:ring-[var(--easel-accent-glow)]";
  const inputIconClass = "absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--easel-text-muted)] transition-colors group-focus-within:text-[var(--easel-accent-label)]";

  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--easel-bg)] px-4 py-6 font-inter text-[var(--easel-text)] animate-page-enter md:py-10">
      <div className="absolute right-4 top-4 z-20 flex items-center gap-2">
        <ThemeToggle />
        <Link to="/" className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--easel-border)] bg-[var(--easel-bg-surface)] text-[var(--easel-text-muted)] hover:bg-[var(--easel-bg-raised)] hover:text-[var(--easel-text)]" aria-label="Back to home">
          <ArrowLeft className="h-4 w-4" />
        </Link>
      </div>

      <div className="grid w-full max-w-5xl grid-cols-1 overflow-hidden rounded-2xl border border-[var(--easel-border)] bg-[var(--easel-bg-surface)] shadow-[var(--easel-shadow-lg)] lg:grid-cols-5">
        <aside className="relative flex min-h-[280px] flex-col justify-between overflow-hidden bg-[#1c1c1e] p-8 text-[#f5f5f5] md:p-12 lg:col-span-2 lg:min-h-[640px]">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_10%_10%,rgba(142,228,186,0.16),transparent_34%),radial-gradient(circle_at_85%_90%,rgba(142,228,186,0.08),transparent_30%)]" />
          <div className="relative z-10">
            <div className="mb-10 flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-[rgba(142,228,186,0.25)] bg-[rgba(142,228,186,0.14)]">
                <img src={DEFAULT_LOGO_DARK} alt="Easel" className="h-5 w-auto" />
              </div>
              <SiteLogo dark to="/" />
            </div>
            <blockquote className="mb-8 font-garamond text-[26px] leading-[1.25] md:text-[30px]">
              “The only studio where brand consistency and creative speed are not mutually exclusive.”
            </blockquote>
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/10"><span className="text-xs font-semibold text-white/80">MK</span></div>
              <div><p className="text-sm font-medium text-white/90">Marcus Klein</p><p className="text-xs text-white/45">Head of Brand, Northwind Studio</p></div>
            </div>
          </div>
          <div className="relative z-10 flex flex-wrap items-center gap-2">
            {valueProps.map((prop) => <div key={prop.label} className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.06] px-3 py-1.5 text-[11px] text-white/60"><prop.icon className="h-3 w-3 text-[var(--easel-accent)]" />{prop.label}</div>)}
          </div>
        </aside>

        <main className={`flex flex-col justify-center p-8 md:p-12 lg:col-span-3 lg:p-14 ${shake ? "auth-shake" : ""}`}>
          <div className="mx-auto w-full max-w-sm">
            <div className="mb-8 text-center lg:text-left">
              <h1 className="mb-2 font-garamond text-[28px] font-semibold leading-tight text-[var(--easel-text)]">{forgotMode ? "Reset your password" : mode === "signup" ? "Create your account" : "Welcome back"}</h1>
              <p className="font-inter text-sm leading-relaxed text-[var(--easel-text-muted)]">{forgotMode ? "Enter your email and we will send you a secure link." : mode === "signup" ? "Start your 14-day free trial — no credit card required." : "Sign in to your Easel workspace."}</p>
            </div>

            {!forgotMode && (
              <div className="relative mb-6 flex rounded-full border border-[var(--easel-border)] bg-[var(--easel-bg)] p-1">
                <div className="absolute bottom-1 top-1 rounded-full bg-[var(--easel-accent)] transition-all duration-300" style={{ left: mode === "login" ? "4px" : "50%", width: "calc(50% - 4px)" }} />
                <button onClick={() => switchMode("login")} className={`relative z-10 flex-1 rounded-full py-2 text-sm font-medium transition-colors ${mode === "login" ? "text-[var(--easel-accent-on)]" : "text-[var(--easel-text-muted)] hover:text-[var(--easel-text)]"}`}>Log in</button>
                <button onClick={() => switchMode("signup")} className={`relative z-10 flex-1 rounded-full py-2 text-sm font-medium transition-colors ${mode === "signup" ? "text-[var(--easel-accent-on)]" : "text-[var(--easel-text-muted)] hover:text-[var(--easel-text)]"}`}>Sign up</button>
              </div>
            )}

            {info && <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-[var(--easel-warning)]/30 bg-[var(--easel-warning-dim)] p-3.5"><Info className="mt-0.5 h-4 w-4 shrink-0 text-[var(--easel-warning)]" /><p className="text-xs leading-relaxed text-[var(--easel-warning)]">{info}</p></div>}
            {error && <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-[var(--easel-danger)]/30 bg-[var(--easel-danger-dim)] p-3.5"><AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--easel-danger)]" /><p className="text-xs leading-relaxed text-[var(--easel-danger)]">{error}</p></div>}
            {success && <div className="auth-success-in mb-5 flex items-start gap-2.5 rounded-xl border border-[rgba(142,228,186,0.3)] bg-[var(--easel-accent-dim)] p-3.5"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--easel-accent-label)]" /><p className="text-xs leading-relaxed text-[var(--easel-accent-label)]">{success}</p></div>}

            {forgotMode ? (
              <form onSubmit={handleForgotPassword} className="space-y-5">
                <label className="block"><span className={labelClass}>Email address</span><div className="group relative"><Mail className={inputIconClass} /><input type="email" value={emailInput} onChange={(e) => setEmail(e.target.value)} placeholder="you@company.com" required className={`${inputClass} pl-11`} /></div></label>
                <button type="submit" disabled={loading} className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[var(--easel-accent)] px-5 py-3 text-sm font-semibold text-[var(--easel-accent-on)] transition-colors hover:bg-[var(--easel-accent-hover)] disabled:opacity-50">{loading && <Loader2 className="h-4 w-4 animate-spin" />}Send reset link<ArrowRight className="h-4 w-4" /></button>
                <button type="button" onClick={exitForgot} className="inline-flex w-full items-center justify-center gap-1.5 text-xs text-[var(--easel-text-muted)] transition-colors hover:text-[var(--easel-text)]"><ArrowLeft className="h-3.5 w-3.5" />Back to sign in</button>
              </form>
            ) : (
              <div>
                <button onClick={handleGoogleOAuth} disabled={loading} className="inline-flex w-full items-center justify-center gap-2.5 rounded-lg border border-[var(--easel-border)] bg-[var(--easel-bg)] px-5 py-3 text-sm font-medium text-[var(--easel-text)] transition-all hover:bg-[var(--easel-bg-raised)] disabled:opacity-50"><span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-[var(--easel-border)] bg-[var(--easel-bg-surface)] text-sm font-bold" style={{ color: "#4285F4" }}>G</span>Continue with Google</button>
                <div className="relative my-6 flex items-center"><div className="h-px flex-1 bg-[var(--easel-border)]" /><span className="px-3 text-[11px] uppercase tracking-wider text-[var(--easel-text-muted)]">or continue with email</span><div className="h-px flex-1 bg-[var(--easel-border)]" /></div>
                <form onSubmit={magicMode ? handleMagicLink : mode === "signup" ? handleSignup : handleLogin} className="space-y-5">
                  <label className="block"><span className={labelClass}>Email address</span><div className="group relative"><Mail className={inputIconClass} /><input type="email" value={emailInput} onChange={(e) => setEmail(e.target.value)} placeholder="you@company.com" required className={`${inputClass} pl-11`} /></div></label>
                  {!magicMode && <label className="block"><div className="mb-2 flex items-center justify-between"><span className="block text-[11px] font-semibold uppercase tracking-wider text-[var(--easel-text-muted)]">Password</span>{mode === "login" && <button type="button" onClick={enterForgot} className="text-[11px] text-[var(--easel-text-muted)] hover:text-[var(--easel-text)]">Forgot password?</button>}</div><div className="relative"><input type={showPassword ? "text" : "password"} value={password} onChange={(e) => setPassword(e.target.value)} placeholder={mode === "signup" ? "Min. 6 characters" : "Enter password"} required={!magicMode} className={`${inputClass} pr-11`} /><button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3.5 top-1/2 -translate-y-1/2 p-0.5 text-[var(--easel-text-muted)] hover:text-[var(--easel-text)]">{showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button></div>{mode === "signup" && password.length > 0 && <div className="mt-2 flex items-center gap-2"><div className="h-1 flex-1 overflow-hidden rounded-full bg-[var(--easel-bg-raised)]"><div className={`h-full rounded-full transition-all ${password.length >= 10 ? "w-full bg-[var(--easel-accent)]" : password.length >= 6 ? "w-2/3 bg-[var(--easel-warning)]" : "w-1/3 bg-[var(--easel-danger)]"}`} /></div><span className="text-[10px] text-[var(--easel-text-muted)]">{password.length >= 10 ? "Strong" : password.length >= 6 ? "Fair" : "Weak"}</span></div>}</label>}
                  {mode === "signup" && !magicMode && <label className="block"><span className={labelClass}>Confirm password</span><div className="relative"><input type={showConfirm ? "text" : "password"} value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} placeholder="Re-enter password" required className={`${inputClass} pr-11`} /><button type="button" onClick={() => setShowConfirm(!showConfirm)} className="absolute right-3.5 top-1/2 -translate-y-1/2 p-0.5 text-[var(--easel-text-muted)] hover:text-[var(--easel-text)]">{showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button></div>{confirmPassword.length > 0 && password !== confirmPassword && <p className="mt-1.5 text-[11px] text-[var(--easel-danger)]">Passwords do not match</p>}{confirmPassword.length > 0 && password === confirmPassword && <p className="mt-1.5 flex items-center gap-1 text-[11px] text-[var(--easel-accent-label)]"><CheckCircle2 className="h-3 w-3" />Passwords match</p>}</label>}
                  {magicMode && <p className="text-xs leading-relaxed text-[var(--easel-text-muted)]">We will email you a secure, one-time login link. No password needed.</p>}
                  <label className="flex cursor-pointer select-none items-center gap-2" onClick={() => { const next = !rememberDevice; setRememberDevice(next); localStorage.setItem("easel_remember_device", next ? "true" : "false"); }}><div className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-all ${rememberDevice ? "border-[var(--easel-accent)] bg-[var(--easel-accent)]" : "border-[var(--easel-border-strong)] bg-[var(--easel-bg)]"}`}>{rememberDevice && <svg className="h-2.5 w-2.5 text-[var(--easel-accent-on)]" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="1 6 4 9 11 2" /></svg>}</div><span className="text-xs text-[var(--easel-text-muted)]">Remember this device</span></label>
                  <button type="submit" disabled={loading || cooldown > 0} className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[var(--easel-accent)] px-5 py-3.5 text-sm font-semibold text-[var(--easel-accent-on)] shadow-[var(--easel-shadow-sm)] transition-all hover:bg-[var(--easel-accent-hover)] disabled:opacity-50">{loading && <Loader2 className="h-4 w-4 animate-spin" />}{magicMode ? cooldown > 0 ? `Resend in ${cooldown}s` : <>Send magic link<ArrowRight className="h-4 w-4" /></> : mode === "signup" ? <>Start free trial<ArrowRight className="h-4 w-4" /></> : <>Sign in<ArrowRight className="h-4 w-4" /></>}</button>
                </form>
                {mode === "login" && !magicMode && <div className="mt-4 text-center"><button onClick={() => { setMagicMode(true); setCooldown(0); }} className="text-xs text-[var(--easel-text-muted)] hover:text-[var(--easel-text)]">Send magic link instead</button></div>}
                {magicMode && <div className="mt-4 text-center"><button onClick={() => { setMagicMode(false); setCooldown(0); }} className="text-xs text-[var(--easel-text-muted)] hover:text-[var(--easel-text)]">Sign in with password</button></div>}
                <p className="mt-6 text-center text-xs text-[var(--easel-text-muted)]">{mode === "signup" ? <>Already have an account? <button onClick={() => switchMode("login")} className="font-medium text-[var(--easel-text)] hover:underline">Log in</button></> : <>Need an account? <button onClick={() => switchMode("signup")} className="font-medium text-[var(--easel-text)] hover:underline">Start free trial</button></>}</p>
              </div>
            )}

            <div className="mt-10 border-t border-[var(--easel-border)] pt-6">
              <p className="text-center text-[11px] leading-relaxed text-[var(--easel-text-muted)]">By signing up, you agree to our <Link to="/terms-of-service" className="text-[var(--easel-text)] hover:underline">Terms of Service</Link> and <Link to="/privacy-policy" className="text-[var(--easel-text)] hover:underline">Privacy Policy</Link>.</p>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
