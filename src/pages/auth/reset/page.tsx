import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowRight,
  Eye,
  EyeOff,
  AlertCircle,
  Sparkles,
  Loader2,
  Diamond,
  Lock,
  CheckCircle2,
  Zap,
  ShieldCheck,
  Users,
} from "lucide-react";
import { supabase } from "@/lib/supabase";

/* =========================================================
   RESET PASSWORD — Premium recovery flow
   ========================================================= */

export default function ResetPasswordPage() {
  const navigate = useNavigate();
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [sessionReady, setSessionReady] = useState(false);
  const [shake, setShake] = useState(false);
  const [submitCooldown, setSubmitCooldown] = useState(0);
  const [resendEmail, setResendEmail] = useState("");
  const [resendCooldown, setResendCooldown] = useState(0);

  useEffect(() => {
    async function processRecoveryHash() {
      const hash = window.location.hash;
      if (!hash) {
        setError("Invalid or expired reset link. Please request a new one.");
        return;
      }
      const params = new URLSearchParams(hash.replace(/^#/, ""));
      const accessToken = params.get("access_token");
      const refreshToken = params.get("refresh_token");
      const type = params.get("type");

      if (!accessToken || type !== "recovery") {
        setError("Invalid or expired reset link. Please request a new one.");
        return;
      }

      const { error: setSessionError } = await supabase.auth.setSession({
        access_token: accessToken,
        refresh_token: refreshToken || "",
      });

      if (setSessionError) {
        setError("This reset link has expired. Please request a new one.");
        return;
      }
      setSessionReady(true);
    }
    processRecoveryHash();
  }, []);

  /* ---- Cooldown tickers ---- */
  useEffect(() => {
    if (submitCooldown <= 0) return;
    const t = setInterval(() => setSubmitCooldown((c) => c - 1), 1000);
    return () => clearInterval(t);
  }, [submitCooldown]);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const t = setInterval(() => setResendCooldown((c) => c - 1), 1000);
    return () => clearInterval(t);
  }, [resendCooldown]);

  function triggerShake() {
    setShake(true);
    setTimeout(() => setShake(false), 500);
  }

  async function handleUpdatePassword(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!newPassword.trim()) {
      setError("Please enter a new password.");
      triggerShake();
      return;
    }
    if (newPassword.length < 6) {
      setError("Password must be at least 6 characters.");
      triggerShake();
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      triggerShake();
      return;
    }

    setLoading(true);
    const { error: updateError } = await supabase.auth.updateUser({
      password: newPassword,
    });
    setLoading(false);

    if (updateError) {
      setError(updateError.message);
      triggerShake();
      return;
    }

    setSuccess("Password updated! Redirecting to your workspace…");
    setSubmitCooldown(5);
    setTimeout(() => navigate("/studio"), 1200);
  }

  async function handleResendResetLink(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!resendEmail.trim()) {
      setError("Please enter your email address.");
      triggerShake();
      return;
    }

    setLoading(true);
    const basePath = __BASE_PATH__.split("/").filter(Boolean).join("/");
    const pathPrefix = basePath ? `/${basePath}` : "";
    const redirectTo = `${window.location.origin}${pathPrefix}/auth/reset`;

    const { error: resetError } = await supabase.auth.resetPasswordForEmail(
      resendEmail.trim(),
      { redirectTo }
    );
    setLoading(false);

    if (resetError) {
      setError(resetError.message);
      triggerShake();
      return;
    }

    setSuccess("Reset link sent. Check your inbox (and spam folder).");
    setResendCooldown(60);
  }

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
          <div className="absolute inset-0 bg-gradient-to-br from-wk-ink via-[#0f0f0f] to-wk-charcoal" />
          <div
            className="absolute inset-0 opacity-[0.035]"
            style={{
              backgroundImage:
                "radial-gradient(circle at 1px 1px, rgba(255,255,255,0.6) 1px, transparent 0)",
              backgroundSize: "28px 28px",
            }}
          />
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
              {valueProps.map((prop) => (
                <div
                  key={prop.label}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/[0.06] border border-white/[0.08] text-white/50 text-[11px] font-inter"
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
            <div className="mb-8 text-center lg:text-left">
              <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-wk-green/8 border border-wk-green/15 mb-4">
                <Lock className="w-5 h-5 text-wk-green" />
              </div>
              <h1 className="font-garamond text-[28px] font-semibold text-wk-ink leading-tight mb-2">
                Set new password
              </h1>
              <p className="text-sm text-wk-meta-grey font-inter leading-relaxed">
                Choose a strong password for your Easel workspace.
              </p>
            </div>

            {error && !success && (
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

            {sessionReady && !success && (
              <form onSubmit={handleUpdatePassword} className="space-y-5">
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-wk-meta-grey mb-2 font-inter">
                    New password
                  </label>
                  <div className="relative group">
                    <input
                      type={showPassword ? "text" : "password"}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Min. 6 characters"
                      required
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
                  {newPassword.length > 0 && (
                    <div className="mt-2 flex items-center gap-2">
                      <div className="flex-1 h-1 rounded-full bg-wk-soft-grey overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${
                            newPassword.length >= 10
                              ? "bg-wk-green w-full"
                              : newPassword.length >= 6
                                ? "bg-wk-gold w-2/3"
                                : "bg-wk-rust w-1/3"
                          }`}
                        />
                      </div>
                      <span className="text-[10px] text-wk-meta-grey font-inter">
                        {newPassword.length >= 10
                          ? "Strong"
                          : newPassword.length >= 6
                            ? "Fair"
                            : "Weak"}
                      </span>
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-wk-meta-grey mb-2 font-inter">
                    Confirm new password
                  </label>
                  <div className="relative group">
                    <input
                      type={showConfirm ? "text" : "password"}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter new password"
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
                  {confirmPassword.length > 0 && newPassword !== confirmPassword && (
                    <p className="mt-1.5 text-[11px] text-red-500 font-inter">
                      Passwords do not match
                    </p>
                  )}
                  {confirmPassword.length > 0 && newPassword === confirmPassword && (
                    <p className="mt-1.5 text-[11px] text-wk-green font-inter flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" />
                      Passwords match
                    </p>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={loading || submitCooldown > 0}
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 bg-wk-ink text-white rounded-wkMd text-sm font-inter font-medium hover:bg-wk-soft-black transition-all disabled:opacity-50 whitespace-nowrap hover-scale shadow-wkSm hover:shadow-wkMd"
                >
                  {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                  {submitCooldown > 0 ? `Updated • continue in ${submitCooldown}s` : "Update password"}
                  {submitCooldown <= 0 && <ArrowRight className="w-4 h-4" />}
                </button>
              </form>
            )}

            {!sessionReady && !error && (
              <div className="flex items-center justify-center py-10">
                <Loader2 className="w-5 h-5 animate-spin text-wk-meta-grey" />
                <span className="ml-2.5 text-sm text-wk-meta-grey font-inter">
                  Verifying your reset link…
                </span>
              </div>
            )}

            {error && (
              <div className="mt-6 space-y-5">
                {!success && (
                  <form onSubmit={handleResendResetLink} className="space-y-4">
                    <div>
                      <label className="block text-[11px] font-semibold uppercase tracking-wider text-wk-meta-grey mb-2 font-inter">
                        Email address
                      </label>
                      <input
                        type="email"
                        value={resendEmail}
                        onChange={(e) => setResendEmail(e.target.value)}
                        placeholder="you@company.com"
                        required
                        className="w-full px-4 py-3 rounded-wkMd border border-wk-soft-grey bg-wk-paper/40 text-sm font-inter text-wk-ink placeholder:text-wk-meta-grey/50 focus:outline-none focus:border-wk-green/60 focus:ring-2 focus:ring-wk-green/10 transition-all"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={loading || resendCooldown > 0}
                      className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 bg-wk-ink text-white rounded-wkMd text-sm font-inter font-medium hover:bg-wk-soft-black transition-all disabled:opacity-50 whitespace-nowrap hover-scale shadow-wkSm hover:shadow-wkMd"
                    >
                      {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                      {resendCooldown > 0 ? `Resend in ${resendCooldown}s` : "Send new reset link"}
                      {resendCooldown <= 0 && <ArrowRight className="w-4 h-4" />}
                    </button>
                  </form>
                )}

                <div className="text-center">
                  <a
                    href="/auth"
                    onClick={(e) => {
                      e.preventDefault();
                      navigate("/auth");
                    }}
                    className="inline-flex items-center gap-1.5 text-sm text-wk-ink font-medium hover-underline font-inter"
                  >
                    <ArrowRight className="w-4 h-4 rotate-180" />
                    Back to sign in
                  </a>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}