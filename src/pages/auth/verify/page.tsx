import { useState, useEffect } from "react";
import { useSearchParams, useNavigate, Link } from "react-router-dom";
import {
  Mail,
  ArrowLeft,
  ArrowRight,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Diamond,
  Sparkles,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useSiteLogo } from "@/hooks/useCMS";

/* =========================================================
   EMAIL VERIFICATION PAGE — Full-screen "check your inbox"
   ========================================================= */

export default function VerifyEmailPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { logoUrl, brandName } = useSiteLogo();
  const email = searchParams.get("email") || "";

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(60);
  const [shake, setShake] = useState(false);

  useEffect(() => {
    if (!email.trim()) {
      navigate("/auth?mode=signup", { replace: true });
    }
  }, [email, navigate]);

  /* Cooldown ticker */
  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setInterval(() => setCooldown((c) => c - 1), 1000);
    return () => clearInterval(t);
  }, [cooldown]);

  function triggerShake() {
    setShake(true);
    setTimeout(() => setShake(false), 500);
  }

  async function handleResend() {
    setError(null);
    setSuccess(null);

    if (!email.trim()) {
      setError("Email address is missing.");
      triggerShake();
      return;
    }

    setLoading(true);
    const { error: resendError } = await supabase.auth.resend({
      type: "signup",
      email: email.trim(),
    });
    setLoading(false);

    if (resendError) {
      setError(resendError.message);
      triggerShake();
      return;
    }

    setSuccess("Verification email resent. Check your inbox (and spam folder).");
    setCooldown(60);
  }

  if (!email.trim()) return null;

  return (
    <div className="min-h-screen bg-wk-paper flex items-center justify-center px-4 py-6 md:py-10 animate-page-enter">
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="flex items-center justify-center gap-2.5 mb-10">
          {logoUrl ? (
            <img src={logoUrl} alt={brandName} className="h-6 w-auto" />
          ) : (
            <>
              <div className="w-8 h-8 rounded-lg bg-wk-green/15 border border-wk-green/25 flex items-center justify-center">
                <Diamond className="w-4 h-4 text-wk-green" />
              </div>
              <span className="font-garamond text-lg font-semibold text-wk-ink tracking-tight">
                {brandName}
              </span>
            </>
          )}
        </div>

        {/* Card */}
        <div className="bg-white rounded-wkXl border border-wk-soft-grey shadow-wkXl p-8 md:p-10 text-center">
          {/* Icon */}
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-xl bg-wk-green/8 border border-wk-green/15 mb-5">
            <Mail className="w-6 h-6 text-wk-green" />
          </div>

          <h1 className="font-garamond text-[26px] font-semibold text-wk-ink leading-tight mb-2">
            Check your inbox
          </h1>
          <p className="text-sm text-wk-meta-grey font-inter leading-relaxed mb-6">
            We sent a confirmation link to{" "}
            <span className="text-wk-ink font-medium">{email}</span>. Click it to
            activate your account and start creating.
          </p>

          {/* Alerts */}
          {error && (
            <div
              className={`mb-5 p-3.5 rounded-wkLg bg-red-50 border border-red-100 flex items-start gap-2.5 text-left ${shake ? "auth-shake" : ""}`}
            >
              <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
              <p className="text-xs text-red-700 font-inter leading-relaxed">{error}</p>
            </div>
          )}

          {success && (
            <div className="mb-5 p-3.5 rounded-wkLg bg-green-50 border border-green-100 flex items-start gap-2.5 text-left auth-success-in">
              <CheckCircle2 className="w-4 h-4 text-wk-green shrink-0 mt-0.5" />
              <p className="text-xs text-green-700 font-inter leading-relaxed">{success}</p>
            </div>
          )}

          <button
            onClick={handleResend}
            disabled={loading || cooldown > 0}
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 bg-wk-ink text-white rounded-wkMd text-sm font-inter font-medium hover:bg-wk-soft-black transition-all disabled:opacity-50 whitespace-nowrap hover-scale shadow-wkSm hover:shadow-wkMd"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            {cooldown > 0 ? (
              <>Resend in {cooldown}s</>
            ) : (
              <>
                Resend verification email
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>

          <div className="mt-5 flex flex-col gap-2">
            <button
              onClick={() => navigate("/auth?mode=login")}
              className="inline-flex items-center justify-center gap-1.5 text-xs text-wk-meta-grey hover:text-wk-ink font-inter transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to sign in
            </button>

            <p className="text-[11px] text-wk-meta-grey font-inter">
              Wrong email?{" "}
              <button
                onClick={() => navigate("/auth?mode=signup")}
                className="text-wk-ink font-medium hover-underline"
              >
                Sign up again
              </button>
            </p>
          </div>
        </div>

        {/* Help hint */}
        <div className="mt-6 text-center">
          <p className="text-[11px] text-wk-meta-grey font-inter leading-relaxed">
            Can’t find the email? Check your spam or promotions folder.
            <br />
            Still no luck?{" "}
            <Link to="/support" className="text-wk-ink hover-underline">
              Contact support
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}