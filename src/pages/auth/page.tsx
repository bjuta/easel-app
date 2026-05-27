import { useState, useEffect, useRef } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  ArrowRight,
  Eye,
  EyeOff,
  AlertCircle,
  Sparkles,
  Loader2,
  Diamond,
  Mail,
  ArrowLeft,
  ShieldCheck,
  Zap,
  Users,
  CheckCircle2,
  Info,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import SiteLogo from "@/components/feature/SiteLogo";

/* =========================================================
   AUTH PAGE — Premium split-layout sign in / sign up
   ========================================================= */

export default function AuthPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [mode, setMode] = useState<"login" | "signup">(
    searchParams.get("mode") === "login" ? "login" : "signup"
  );
  const [forgotMode, setForgotMode] = useState(false);
  const [prevForgot, setPrevForgot] = useState(false);

  const [email, setEmail] = useState("");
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
  const [rememberDevice, setRememberDevice] = useState(() =>
    localStorage.getItem("easel_remember_device") !== "false"
  );

  const formRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Show session-expired notice when kicked back from enforced sign-out
    const reason = searchParams.get("reason");
    if (reason === "session_expired") {
      setInfo("Your session expired. Please sign in again to continue.");
    }
    // Show a welcome-back hint when landing after email verification
    const hash = window.location.hash;
    if (hash.includes("type=signup") || hash.includes("access_token=")) {
      setSuccess("Email verified! Signing you in…");
    }
  }, [searchParams]);

  useEffect(() => {
    async function checkSession() {
      // Demo bypass — redirect straight to studio
      if (localStorage.getItem("easel_demo_bypass") === "true") {
        navigate("/studio", { replace: true });
        return;
      }

      const { data } = await supabase.auth.getUser();
      if (data.user) {
        // If user chose "don't remember", but this is a new tab/session,
        // sign them out immediately and kick back with a notice.
        const shouldRemember =
          localStorage.getItem("easel_remember_device") !== "false";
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

  /* ---- Cooldown ticker ---- */
  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setInterval(() => setCooldown((c) => c - 1), 1000);
    return () => clearInterval(t);
  }, [cooldown]);

  function triggerShake() {
    setShake(true);
    setTimeout(() => setShake(false), 500);
  }

  function switchMode(newMode: "login" | "signup") {
    if (mode === newMode) return;
    setMode(newMode);
    setMagicMode(false);
    setCooldown(0);
    setError(null);
    setSuccess(null);
    setInfo(null);
  }

  function enterForgot() {
    setPrevForgot(false);
    setForgotMode(true);
    setMagicMode(false);
    setCooldown(0);
    setError(null);
    setSuccess(null);
    setInfo(null);
  }

  function exitForgot() {
    setForgotMode(false);
    setMagicMode(false);
    setCooldown(0);
    setError(null);
    setSuccess(null);
    setInfo(null);
  }

  async function handleSignup(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setInfo(null);

    if (!email.trim() || !password.trim()) {
      setError("Please enter both email and password.");
      triggerShake();
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      triggerShake();
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      triggerShake();
      return;
    }

    setLoading(true);
    const basePath = __BASE_PATH__.split("/").filter(Boolean).join("/");
    const pathPrefix = basePath ? `/${basePath}` : "";
    const emailRedirectTo = `${window.location.origin}${pathPrefix}/auth?mode=login`;

    const { data, error: signupError } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: { emailRedirectTo },
    });
    setLoading(false);

    if (signupError) {
      setError(signupError.message);
      triggerShake();
      return;
    }

    if (data.user) {
      // Check if email confirmation is required
      if (!data.user.confirmed_at) {
        // Mark welcome toast for first-time users landing on the dashboard
        localStorage.setItem("easel_welcome_pending", "true");
        // Redirect to dedicated verification page for a nicer full-screen experience
        navigate(`/auth/verify?email=${encodeURIComponent(email.trim())}`);
        return;
      }
      setSuccess("Account created! Setting up your workspace…");
      setTimeout(() => navigate("/onboarding"), 900);
    }
  }

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setInfo(null);

    if (!email.trim() || !password.trim()) {
      setError("Please enter both email and password.");
      triggerShake();
      return;
    }

    setLoading(true);
    const { data, error: loginError } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    setLoading(false);

    if (loginError) {
      // Detect unconfirmed email and redirect to dedicated verification page
      const msg = loginError.message.toLowerCase();
      if (
        msg.includes("email not confirmed") ||
        msg.includes("not confirmed") ||
        msg.includes("verification") ||
        loginError.code === "email_not_confirmed"
      ) {
        navigate(`/auth/verify?email=${encodeURIComponent(email.trim())}`);
        return;
      }
      setError(loginError.message);
      triggerShake();
      return;
    }

    if (data.user) {
      if (!rememberDevice) {
        sessionStorage.setItem("easel_session_active", Date.now().toString());
      }
      navigate("/studio");
    }
  }

  async function handleForgotPassword(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setInfo(null);

    if (!email.trim()) {
      setError("Please enter your email address.");
      triggerShake();
      return;
    }

    setLoading(true);
    const basePath = __BASE_PATH__.split("/").filter(Boolean).join("/");
    const pathPrefix = basePath ? `/${basePath}` : "";
    const redirectTo = `${window.location.origin}${pathPrefix}/auth/reset`;

    const { error: resetError } = await supabase.auth.resetPasswordForEmail(
      email.trim(),
      { redirectTo }
    );
    setLoading(false);

    if (resetError) {
      setError(resetError.message);
      triggerShake();
      return;
    }

    setSuccess("Reset link sent. Check your inbox (and spam folder).");
    setEmail("");
  }

  async function handleGoogleOAuth() {
    setError(null);
    setSuccess(null);
    setInfo(null);

    // Persist remember preference so OAuth callback can enforce it
    localStorage.setItem(
      "easel_remember_device",
      rememberDevice ? "true" : "false"
    );
    if (!rememberDevice) {
      sessionStorage.setItem("easel_session_active", Date.now().toString());
    }

    const basePath = __BASE_PATH__.split("/").filter(Boolean).join("/");
    const pathPrefix = basePath ? `/${basePath}` : "";
    const redirectTo = `${window.location.origin}${pathPrefix}/studio`;

    const { error: oauthError } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo },
    });

    if (oauthError) {
      setError(oauthError.message);
      triggerShake();
    }
  }

  async function handleMagicLink(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setInfo(null);

    if (!email.trim()) {
      setError("Please enter your email address.");
      triggerShake();
      return;
    }

    setLoading(true);
    const basePath = __BASE_PATH__.split("/").filter(Boolean).join("/");
    const pathPrefix = basePath ? `/${basePath}` : "";
    const redirectTo = `${window.location.origin}${pathPrefix}/studio`;

    const { error: otpError } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: { emailRedirectTo: redirectTo },
    });
    setLoading(false);

    if (otpError) {
      setError(otpError.message);
      triggerShake();
      return;
    }

    if (!rememberDevice) {
      sessionStorage.setItem("easel_session_active", Date.now().toString());
    }
    setSuccess("Magic link sent! Check your inbox (and spam folder).");
    setCooldown(60);
  }

  /* ---- Left-panel value props ---- */
  const valueProps = [
    { icon: Zap, label: "AI-Powered Generation" },
    { icon: ShieldCheck, label: "Brand Guardrails" },
    { icon: Users, label: "Team Workflows" },
  ];

  return (
    <div className="min-h-screen bg-wk-paper flex items-center justify-center px-4 py-6 md:py-10 animate-page-enter">
      <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-5 gap-0 rounded-wkXl overflow-hidden shadow-wkXl bg-white border border-wk-soft-grey">
        {/* ─────────── LEFT PANEL ─────────── */}
        <div className="lg:col-span-2 relative bg-wk-ink p-8 md:p-12 flex flex-col justify-between min-h-[280px] lg:min-h-[640px] overflow-hidden">
          {/* Background layers */}
          <div className="absolute inset-0 bg-gradient-to-br from-wk-ink via-[#0f0f0f] to-wk-charcoal" />
          <div
            className="absolute inset-0 opacity-[0.035]"
            style={{
              backgroundImage:
                "radial-gradient(circle at 1px 1px, rgba(255,255,255,0.6) 1px, transparent 0)",
              backgroundSize: "28px 28px",
            }}
          />
          {/* Slow-moving ambient blobs */}
          <div className="absolute -top-20 -left-20 w-72 h-72 rounded-full bg-wk-green/5 blur-3xl animate-pulse" style={{ animationDuration: "6s" }} />
          <div className="absolute -bottom-20 -right-10 w-64 h-64 rounded-full bg-wk-lime/4 blur-3xl animate-pulse" style={{ animationDuration: "8s", animationDelay: "2s" }} />

          <div className="relative z-10">
            <div className="flex items-center gap-2.5 mb-10">
              <div className="w-8 h-8 rounded-lg bg-wk-green/15 border border-wk-green/25 flex items-center justify-center">
                <Diamond className="w-4 h-4 text-wk-green" />
              </div>
              <span className="font-garamond text-lg font-semibold text-white tracking-tight">
                EASEL
              </span>
              {/* Logo shown via SiteLogo on light panel */}
            </div>

            <blockquote className="font-garamond text-[26px] md:text-[30px] text-white leading-[1.25] mb-8">
              "The only studio where brand consistency and creative speed aren't mutually exclusive."
            </blockquote>

            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-white/10 border border-white/15 flex items-center justify-center">
                <span className="text-xs font-inter font-semibold text-white/80">MK</span>
              </div>
              <div>
                <p className="text-sm font-medium text-white/90 font-inter">
                  Marcus Klein
                </p>
                <p className="text-xs text-white/45 font-inter">
                  Head of Brand, Northwind Studio
                </p>
              </div>
            </div>
          </div>

          <div className="relative z-10">
            <div className="flex flex-wrap items-center gap-2">
              {valueProps.map((prop, i) => (
                <div
                  key={prop.label}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/[0.06] border border-white/[0.08] text-white/50 text-[11px] font-inter"
                  style={{ animationDelay: `${i * 120}ms` }}
                >
                  <prop.icon className="w-3 h-3 text-wk-green/70" />
                  <span>{prop.label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ─────────── RIGHT PANEL ─────────── */}
        <div className="lg:col-span-3 p-8 md:p-12 lg:p-14 flex flex-col justify-center">
          <div className="max-w-sm mx-auto w-full">
            {/* Header */}
            <div className="mb-8 text-center lg:text-left">
              <h1 className="font-garamond text-[28px] font-semibold text-wk-ink leading-tight mb-2">
                {forgotMode
                  ? "Reset your password"
                  : mode === "signup"
                    ? "Create your account"
                    : "Welcome back"}
              </h1>
              <p className="text-sm text-wk-meta-grey font-inter leading-relaxed">
                {forgotMode
                  ? "Enter your email and we'll send you a secure link."
                  : mode === "signup"
                    ? "Start your 14-day free trial — no credit card required."
                    : "Sign in to your Easel workspace."}
              </p>
            </div>

            {/* Mode switcher */}
            {!forgotMode && (
              <div className="relative flex rounded-full border border-wk-soft-grey p-1 mb-6 bg-wk-paper/60">
                <div
                  className="absolute top-1 bottom-1 rounded-full bg-wk-ink transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]"
                  style={{
                    left: mode === "login" ? "4px" : "50%",
                    width: "calc(50% - 4px)",
                  }}
                />
                <button
                  onClick={() => switchMode("login")}
                  className={`relative z-10 flex-1 py-2 rounded-full text-sm font-inter font-medium transition-colors duration-200 whitespace-nowrap ${
                    mode === "login" ? "text-white" : "text-wk-meta-grey hover:text-wk-ink"
                  }`}
                >
                  Log in
                </button>
                <button
                  onClick={() => switchMode("signup")}
                  className={`relative z-10 flex-1 py-2 rounded-full text-sm font-inter font-medium transition-colors duration-200 whitespace-nowrap ${
                    mode === "signup" ? "text-white" : "text-wk-meta-grey hover:text-wk-ink"
                  }`}
                >
                  Sign up
                </button>
              </div>
            )}

            {/* ── Demo Quick Access (login mode only) ── */}
            {mode === "login" && !forgotMode && !magicMode && (
              <div className="mb-5">
                <p className="text-[10px] text-wk-meta-grey font-inter uppercase tracking-wider mb-2">Quick Access</p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setEmail("demo-founder@easel.local");
                      setPassword("demofounder123");
                      // Auto-submit after a tick so state updates
                      setTimeout(() => {
                        const fakeEvent = { preventDefault: () => {} } as React.FormEvent;
                        handleLogin(fakeEvent);
                      }, 50);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-wk-green/10 border border-wk-green/25 text-wk-green text-[11px] font-inter font-medium hover:bg-wk-green/15 transition-colors whitespace-nowrap"
                  >
                    <ShieldCheck className="w-3 h-3" />
                    Founder
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEmail("demo-editor@easel.local");
                      setPassword("demoeditor123");
                      setTimeout(() => {
                        const fakeEvent = { preventDefault: () => {} } as React.FormEvent;
                        handleLogin(fakeEvent);
                      }, 50);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-wk-paper border border-wk-soft-grey text-wk-meta-grey text-[11px] font-inter font-medium hover:text-wk-ink hover:border-wk-line transition-colors whitespace-nowrap"
                  >
                    <Users className="w-3 h-3" />
                    Editor
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEmail("demo-viewer@easel.local");
                      setPassword("demoviewer123");
                      setTimeout(() => {
                        const fakeEvent = { preventDefault: () => {} } as React.FormEvent;
                        handleLogin(fakeEvent);
                      }, 50);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-wk-paper border border-wk-soft-grey text-wk-meta-grey text-[11px] font-inter font-medium hover:text-wk-ink hover:border-wk-line transition-colors whitespace-nowrap"
                  >
                    <Eye className="w-3 h-3" />
                    Viewer
                  </button>
                </div>
              </div>
            )}

            {/* Alerts */}
            {info && (
              <div className="mb-5 p-3.5 rounded-wkLg bg-amber-50 border border-amber-100 flex items-start gap-2.5">
                <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <p className="text-xs text-amber-800 font-inter leading-relaxed">{info}</p>
              </div>
            )}

            {error && (
              <div
                className={`mb-5 p-3.5 rounded-wkLg bg-red-50 border border-red-100 flex items-start gap-2.5 ${shake ? "auth-shake" : ""}`}
              >
                <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
                <p className="text-xs text-red-700 font-inter leading-relaxed">{error}</p>
              </div>
            )}

            {success && (
              <div className="mb-5 p-3.5 rounded-wkLg bg-green-50 border border-green-100 flex items-start gap-2.5 auth-success-in">
                <CheckCircle2 className="w-4 h-4 text-wk-green shrink-0 mt-0.5" />
                <p className="text-xs text-green-700 font-inter leading-relaxed">{success}</p>
              </div>
            )}

            {/* Form container with animated transitions */}
            <div ref={formRef} className="relative overflow-hidden">
              {/* FORGOT PASSWORD FORM */}
              <div
                className={`transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                  forgotMode
                    ? "opacity-100 translate-y-0 pointer-events-auto"
                    : "opacity-0 -translate-y-3 pointer-events-none absolute inset-0"
                }`}
              >
                <form onSubmit={handleForgotPassword} className="space-y-5">
                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-wk-meta-grey mb-2 font-inter">
                      Email address
                    </label>
                    <div className="relative group">
                      <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-wk-meta-grey/70 transition-colors group-focus-within:text-wk-green" />
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@company.com"
                        required
                        className="w-full pl-11 pr-4 py-3 rounded-wkMd border border-wk-soft-grey bg-wk-paper/40 text-sm font-inter text-wk-ink placeholder:text-wk-meta-grey/50 focus:outline-none focus:border-wk-green/60 focus:ring-2 focus:ring-wk-green/10 transition-all"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 bg-wk-ink text-white rounded-wkMd text-sm font-inter font-medium hover:bg-wk-soft-black transition-colors disabled:opacity-50 whitespace-nowrap hover-scale"
                  >
                    {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                    Send reset link
                    <ArrowRight className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={exitForgot}
                    className="w-full inline-flex items-center justify-center gap-1.5 text-xs text-wk-meta-grey hover:text-wk-ink font-inter transition-colors"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    Back to sign in
                  </button>
                </form>
              </div>

              {/* LOGIN / SIGNUP FORM */}
              <div
                className={`transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                  !forgotMode
                    ? "opacity-100 translate-y-0 pointer-events-auto"
                    : "opacity-0 translate-y-3 pointer-events-none absolute inset-0"
                }`}
              >
                {/* ── Google OAuth ── */}
                <button
                  onClick={handleGoogleOAuth}
                  disabled={loading}
                  className="w-full inline-flex items-center justify-center gap-2.5 px-5 py-3 bg-white border border-wk-soft-grey text-wk-ink rounded-wkMd text-sm font-inter font-medium hover:bg-wk-paper hover:border-wk-line transition-all disabled:opacity-50 whitespace-nowrap hover-lift"
                >
                  <span className="w-5 h-5 rounded-full bg-white border border-gray-200 flex items-center justify-center text-sm font-bold font-inter shrink-0" style={{ color: '#4285F4' }}>G</span>
                  Continue with Google
                </button>

                {/* Divider */}
                <div className="relative my-6 flex items-center">
                  <div className="flex-1 h-px bg-wk-soft-grey" />
                  <span className="px-3 text-[11px] text-wk-meta-grey font-inter uppercase tracking-wider">or continue with email</span>
                  <div className="flex-1 h-px bg-wk-soft-grey" />
                </div>

                <form
                  onSubmit={magicMode ? handleMagicLink : mode === "signup" ? handleSignup : handleLogin}
                  className="space-y-5"
                >
                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-wk-meta-grey mb-2 font-inter">
                      Email address
                    </label>
                    <div className="relative group">
                      <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-wk-meta-grey/70 transition-colors group-focus-within:text-wk-green" />
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@company.com"
                        required
                        className="w-full pl-11 pr-4 py-3 rounded-wkMd border border-wk-soft-grey bg-wk-paper/40 text-sm font-inter text-wk-ink placeholder:text-wk-meta-grey/50 focus:outline-none focus:border-wk-green/60 focus:ring-2 focus:ring-wk-green/10 transition-all"
                      />
                    </div>
                  </div>

                  {!magicMode && (
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <label className="block text-[11px] font-semibold uppercase tracking-wider text-wk-meta-grey font-inter">
                          Password
                        </label>
                        {mode === "login" && (
                          <button
                            type="button"
                            onClick={enterForgot}
                            className="text-[11px] text-wk-meta-grey hover:text-wk-ink font-inter transition-colors hover-underline"
                          >
                            Forgot password?
                          </button>
                        )}
                      </div>
                      <div className="relative group">
                        <input
                          type={showPassword ? "text" : "password"}
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder={mode === "signup" ? "Min. 6 characters" : "Enter password"}
                          required={!magicMode}
                          className="w-full pl-4 pr-11 py-3 rounded-wkMd border border-wk-soft-grey bg-wk-paper/40 text-sm font-inter text-wk-ink placeholder:text-wk-meta-grey/50 focus:outline-none focus:border-wk-green/60 focus:ring-2 focus:ring-wk-green/10 transition-all"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-3.5 top-1/2 -translate-y-1/2 text-wk-meta-grey/60 hover:text-wk-ink transition-colors p-0.5"
                        >
                          {showPassword ? (
                            <EyeOff className="w-4 h-4" />
                          ) : (
                            <Eye className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                      {mode === "signup" && password.length > 0 && (
                        <div className="mt-2 flex items-center gap-2">
                          <div className="flex-1 h-1 rounded-full bg-wk-soft-grey overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all duration-300 ${
                                password.length >= 10
                                  ? "bg-wk-green w-full"
                                  : password.length >= 6
                                    ? "bg-wk-gold w-2/3"
                                    : "bg-wk-rust w-1/3"
                              }`}
                            />
                          </div>
                          <span className="text-[10px] text-wk-meta-grey font-inter">
                            {password.length >= 10
                              ? "Strong"
                              : password.length >= 6
                                ? "Fair"
                                : "Weak"}
                          </span>
                        </div>
                      )}
                    </div>
                  )}

                  {mode === "signup" && !magicMode && (
                    <div>
                      <label className="block text-[11px] font-semibold uppercase tracking-wider text-wk-meta-grey mb-2 font-inter">
                        Confirm password
                      </label>
                      <div className="relative group">
                        <input
                          type={showConfirm ? "text" : "password"}
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          placeholder="Re-enter password"
                          required
                          className="w-full pl-4 pr-11 py-3 rounded-wkMd border border-wk-soft-grey bg-wk-paper/40 text-sm font-inter text-wk-ink placeholder:text-wk-meta-grey/50 focus:outline-none focus:border-wk-green/60 focus:ring-2 focus:ring-wk-green/10 transition-all"
                        />
                        <button
                          type="button"
                          onClick={() => setShowConfirm(!showConfirm)}
                          className="absolute right-3.5 top-1/2 -translate-y-1/2 text-wk-meta-grey/60 hover:text-wk-ink transition-colors p-0.5"
                        >
                          {showConfirm ? (
                            <EyeOff className="w-4 h-4" />
                          ) : (
                            <Eye className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                      {confirmPassword.length > 0 && password !== confirmPassword && (
                        <p className="mt-1.5 text-[11px] text-red-500 font-inter">
                          Passwords do not match
                        </p>
                      )}
                      {confirmPassword.length > 0 && password === confirmPassword && (
                        <p className="mt-1.5 text-[11px] text-wk-green font-inter flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" />
                          Passwords match
                        </p>
                      )}
                    </div>
                  )}

                  {magicMode && (
                    <p className="text-xs text-wk-meta-grey font-inter leading-relaxed">
                      We'll email you a secure, one-time login link. No password needed.
                    </p>
                  )}

                  {/* Remember this device */}
                  {!forgotMode && (
                    <label className="flex items-center gap-2 cursor-pointer select-none group"
                      onClick={() => {
                        const next = !rememberDevice;
                        setRememberDevice(next);
                        localStorage.setItem("easel_remember_device", next ? "true" : "false");
                      }}
                    >
                      <div className={`w-4 h-4 rounded border transition-all flex items-center justify-center shrink-0 ${
                        rememberDevice
                          ? "bg-wk-green border-wk-green"
                          : "border-wk-soft-grey bg-white group-hover:border-wk-meta-grey"
                      }`}>
                        {rememberDevice && (
                          <svg className="w-2.5 h-2.5 text-white" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <polyline points="1 6 4 9 11 2" />
                          </svg>
                        )}
                      </div>
                      <span className="text-xs text-wk-meta-grey font-inter">Remember this device</span>
                    </label>
                  )}

                  <button
                    type="submit"
                    disabled={loading || cooldown > 0}
                    className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 bg-wk-ink text-white rounded-wkMd text-sm font-inter font-medium hover:bg-wk-soft-black transition-all disabled:opacity-50 whitespace-nowrap hover-scale shadow-wkSm hover:shadow-wkMd"
                  >
                    {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                    {magicMode ? (
                      cooldown > 0 ? (
                        <>
                          Resend in {cooldown}s
                        </>
                      ) : (
                        <>
                          Send magic link
                          <ArrowRight className="w-4 h-4" />
                        </>
                      )
                    ) : mode === "signup" ? (
                      <>
                        Start free trial
                        <ArrowRight className="w-4 h-4" />
                      </>
                    ) : (
                      <>
                        Sign in
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </button>
                </form>

                {mode === "login" && !magicMode && (
                  <div className="mt-4 text-center">
                    <button
                      onClick={() => { setMagicMode(true); setCooldown(0); }}
                      className="text-xs text-wk-meta-grey hover:text-wk-ink font-inter transition-colors hover-underline"
                    >
                      Send magic link instead
                    </button>
                  </div>
                )}

                {magicMode && (
                  <div className="mt-4 text-center">
                    <button
                      onClick={() => { setMagicMode(false); setCooldown(0); }}
                      className="text-xs text-wk-meta-grey hover:text-wk-ink font-inter transition-colors hover-underline"
                    >
                      Sign in with password
                    </button>
                  </div>
                )}

                {!forgotMode && (
                  <p className="text-center text-xs text-wk-meta-grey font-inter mt-6">
                    {mode === "signup" ? (
                      <>
                        Already have an account?{" "}
                        <button
                          onClick={() => switchMode("login")}
                          className="text-wk-ink font-medium hover-underline"
                        >
                          Log in
                        </button>
                      </>
                    ) : (
                      <>
                        Need an account?{" "}
                        <button
                          onClick={() => switchMode("signup")}
                          className="text-wk-ink font-medium hover-underline"
                        >
                          Start free trial
                        </button>
                      </>
                    )}
                  </p>
                )}
              </div>
            </div>

            {/* Footer legal */}
            <div className="mt-10 pt-6 border-t border-wk-soft-grey">
              <p className="text-[11px] text-wk-meta-grey font-inter text-center leading-relaxed">
                By signing up, you agree to our{" "}
                <Link to="/" className="text-wk-ink hover-underline">
                  Terms of Service
                </Link>{" "}
                and{" "}
                <Link to="/" className="text-wk-ink hover-underline">
                  Privacy Policy
                </Link>
                .
              </p>
            </div>

            {/* QA bypass */}
            <div className="mt-4 text-center">
              <button
                type="button"
                onClick={() => {
                  localStorage.setItem("easel_demo_bypass", "true");
                  navigate("/studio", { replace: true });
                }}
                className="text-[10px] text-wk-meta-grey/60 hover:text-wk-meta-grey font-inter transition-colors"
              >
                Skip auth for QA
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}