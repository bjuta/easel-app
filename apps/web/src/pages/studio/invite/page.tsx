import { useState, useEffect } from "react";
import { useSearchParams, Link, useNavigate } from "react-router-dom";
import {
  Building2,
  Loader2,
  AlertCircle,
  CheckCircle2,
  ArrowRight,
  Mail,
  Users,
  Shield,
  XCircle,
} from "lucide-react";
import { supabase } from "@/lib/supabase";

interface InviteData {
  inviteId: number;
  organizationId: number;
  orgName: string;
  orgDescription: string | null;
  email: string;
  role: string;
  invitedBy: string;
  status: string;
}

type ViewState = "loading" | "invalid" | "expired" | "already_member" | "ready" | "accepting" | "accepted" | "needs_auth";

function getInitials(name: string) {
  return name
    .split(" ")
    .map((w) => w[0])
    .join("")
    .toUpperCase()
    .substring(0, 2);
}

export default function InviteAcceptancePage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const token = searchParams.get("token");

  const [view, setView] = useState<ViewState>("loading");
  const [invite, setInvite] = useState<InviteData | null>(null);
  const [user, setUser] = useState<{ id: string; email?: string } | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Resolve invite and auth state
  useEffect(() => {
    async function resolve() {
      if (!token) {
        setView("invalid");
        return;
      }

      // Check auth
      const { data: authData } = await supabase.auth.getUser();
      const currentUser = authData.user;
      setUser(currentUser ? { id: currentUser.id, email: currentUser.email || undefined } : null);

      // Fetch invite via secure RPC (bypasses RLS — token is the secret)
      const { data: inviteJson } = await supabase.rpc("get_invite_by_token", {
        invite_token: token,
      });

      if (!inviteJson) {
        setView("invalid");
        return;
      }

      const row = inviteJson as Record<string, unknown>;
      const status = String(row.status || "");

      if (status === "cancelled" || status === "accepted") {
        setView("expired");
        return;
      }

      const org = row.organization as { name: string; description: string | null } | undefined;

      const data: InviteData = {
        inviteId: Number(row.id),
        organizationId: Number(row.organization_id),
        orgName: org?.name || "Unknown Organization",
        orgDescription: org?.description || null,
        email: String(row.email || ""),
        role: String(row.role || "designer"),
        invitedBy: String(row.invited_by || ""),
        status,
      };

      setInvite(data);

      // If user is logged in, check if already a member
      if (currentUser) {
        const { data: membership } = await supabase
          .from("studio_organization_members")
          .select("id")
          .eq("organization_id", data.organizationId)
          .eq("user_id", currentUser.id)
          .eq("status", "active")
          .maybeSingle();

        if (membership) {
          setView("already_member");
          return;
        }

        setView("ready");
      } else {
        setView("needs_auth");
      }
    }

    resolve();
  }, [token]);

  async function handleAccept() {
    if (!invite || !user) return;
    setView("accepting");
    setErrorMsg(null);

    const { data: resultJson } = await supabase.rpc("accept_invite_token", {
      invite_token: token || "",
      member_user_id: user.id,
      member_email: user.email || invite.email,
      member_display_name: user.email?.split("@")[0] || "User",
    });

    const result = resultJson as Record<string, unknown>;

    if (!result || result.success !== true) {
      setErrorMsg(String(result?.error || "Failed to accept invitation"));
      setView("ready");
      return;
    }

    setView("accepted");

    // Redirect to studio after a short pause
    setTimeout(() => {
      navigate("/studio");
    }, 1500);
  }

  function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
    return (
      <div className={`bg-white rounded-xl border border-soft-grey shadow-sm p-6 md:p-8 ${className}`}>
        {children}
      </div>
    );
  }

  // Loading state
  if (view === "loading") {
    return (
      <div className="min-h-screen bg-paper font-inter flex items-center justify-center p-4">
        <div className="text-center">
          <Loader2 className="w-6 h-6 text-easel-green animate-spin mx-auto mb-3" />
          <p className="text-sm text-metadata-grey">Checking your invite...</p>
        </div>
      </div>
    );
  }

  // Invalid / no token
  if (view === "invalid") {
    return (
      <div className="min-h-screen bg-paper font-inter flex items-center justify-center p-4">
        <Card className="max-w-md w-full text-center">
          <XCircle className="w-10 h-10 text-red-400 mx-auto mb-4" />
          <h1 className="font-garamond text-xl font-semibold text-ink-black mb-2">
            Invalid Invite Link
          </h1>
          <p className="text-sm text-metadata-grey mb-6">
            This invitation link is invalid or has been removed. Please ask the team admin to send a new invite.
          </p>
          <Link
            to="/studio"
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-ink-black text-white rounded-lg text-xs font-inter font-medium hover:bg-soft-black transition-colors"
          >
            Go to Studio <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </Card>
      </div>
    );
  }

  // Expired / already used
  if (view === "expired") {
    return (
      <div className="min-h-screen bg-paper font-inter flex items-center justify-center p-4">
        <Card className="max-w-md w-full text-center">
          <AlertCircle className="w-10 h-10 text-amber-400 mx-auto mb-4" />
          <h1 className="font-garamond text-xl font-semibold text-ink-black mb-2">
            Invite Already Used
          </h1>
          <p className="text-sm text-metadata-grey mb-6">
            This invitation has already been accepted or was cancelled. If you believe this is an error, contact your team admin.
          </p>
          <Link
            to="/studio"
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-ink-black text-white rounded-lg text-xs font-inter font-medium hover:bg-soft-black transition-colors"
          >
            Go to Studio <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </Card>
      </div>
    );
  }

  // Already a member
  if (view === "already_member") {
    return (
      <div className="min-h-screen bg-paper font-inter flex items-center justify-center p-4">
        <Card className="max-w-md w-full text-center">
          <CheckCircle2 className="w-10 h-10 text-easel-green mx-auto mb-4" />
          <h1 className="font-garamond text-xl font-semibold text-ink-black mb-2">
            Already a Member
          </h1>
          <p className="text-sm text-metadata-grey mb-6">
            You are already a member of <strong className="text-ink-black">{invite?.orgName}</strong>. Redirecting to your studio...
          </p>
          <Link
            to="/studio"
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-ink-black text-white rounded-lg text-xs font-inter font-medium hover:bg-soft-black transition-colors"
          >
            Go to Studio <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </Card>
      </div>
    );
  }

  // Needs auth
  if (view === "needs_auth") {
    return (
      <div className="min-h-screen bg-paper font-inter flex items-center justify-center p-4">
        <Card className="max-w-md w-full text-center">
          <div className="w-14 h-14 rounded-xl bg-paper border border-soft-grey flex items-center justify-center mx-auto mb-5">
            <Mail className="w-6 h-6 text-ink-black" />
          </div>
          <h1 className="font-garamond text-xl font-semibold text-ink-black mb-1">
            You have been invited
          </h1>
          {invite && (
            <>
              <p className="text-sm text-metadata-grey mb-5">
                to join <strong className="text-ink-black">{invite.orgName}</strong>
              </p>
              <div className="bg-paper rounded-lg border border-soft-grey p-4 mb-6 text-left">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-10 h-10 rounded-lg bg-white border border-soft-grey flex items-center justify-center shrink-0">
                    <Building2 className="w-5 h-5 text-ink-black" />
                  </div>
                  <div>
                    <p className="text-sm font-inter font-medium text-ink-black">{invite.orgName}</p>
                    {invite.orgDescription && (
                      <p className="text-[11px] text-metadata-grey font-inter line-clamp-2">{invite.orgDescription}</p>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-3 text-[11px] text-metadata-grey font-inter">
                  <span className="inline-flex items-center gap-1">
                    <Shield className="w-3 h-3" />
                    {invite.role}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Mail className="w-3 h-3" />
                    {invite.email}
                  </span>
                </div>
              </div>
            </>
          )}
          <p className="text-xs text-metadata-grey mb-4">
            Sign in or create an account to accept this invitation.
          </p>
          <div className="flex flex-col sm:flex-row gap-2">
            <Link
              to={`/auth?redirect=/studio/invite?token=${encodeURIComponent(token || "")}`}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 bg-ink-black text-white rounded-lg text-xs font-inter font-medium hover:bg-soft-black transition-colors"
            >
              Sign In to Accept <ArrowRight className="w-3.5 h-3.5" />
            </Link>
            <Link
              to={`/auth?mode=signup&redirect=/studio/invite?token=${encodeURIComponent(token || "")}`}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 border border-soft-grey text-ink-black rounded-lg text-xs font-inter font-medium hover:bg-soft-grey/30 transition-colors"
            >
              Create Account
            </Link>
          </div>
        </Card>
      </div>
    );
  }

  // Ready or accepting
  const isAccepting = view === "accepting";
  const isAccepted = view === "accepted";

  return (
    <div className="min-h-screen bg-paper font-inter flex items-center justify-center p-4">
      <Card className="max-w-md w-full">
        <div className="text-center mb-6">
          <div className="w-14 h-14 rounded-xl bg-paper border border-soft-grey flex items-center justify-center mx-auto mb-4">
            <Mail className="w-6 h-6 text-ink-black" />
          </div>
          <h1 className="font-garamond text-xl font-semibold text-ink-black mb-1">
            {isAccepted ? "Welcome aboard!" : "You have been invited"}
          </h1>
          {invite && (
            <p className="text-sm text-metadata-grey">
              {isAccepted ? (
                <>
                  You are now a member of <strong className="text-ink-black">{invite.orgName}</strong>.
                </>
              ) : (
                <>
                  to join <strong className="text-ink-black">{invite.orgName}</strong>
                </>
              )}
            </p>
          )}
        </div>

        {invite && !isAccepted && (
          <div className="bg-paper rounded-lg border border-soft-grey p-4 mb-6">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-lg bg-white border border-soft-grey flex items-center justify-center shrink-0">
                <Building2 className="w-5 h-5 text-ink-black" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-inter font-medium text-ink-black truncate">{invite.orgName}</p>
                {invite.orgDescription && (
                  <p className="text-[11px] text-metadata-grey font-inter line-clamp-2">{invite.orgDescription}</p>
                )}
              </div>
            </div>
            <div className="flex items-center gap-4 text-[11px] text-metadata-grey font-inter">
              <span className="inline-flex items-center gap-1 capitalize">
                <Shield className="w-3 h-3" />
                {invite.role}
              </span>
              <span className="inline-flex items-center gap-1">
                <Mail className="w-3 h-3" />
                {invite.email}
              </span>
            </div>
          </div>
        )}

        {errorMsg && (
          <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
            <p className="text-xs text-red-700 font-inter">{errorMsg}</p>
          </div>
        )}

        {isAccepted ? (
          <div className="text-center">
            <CheckCircle2 className="w-8 h-8 text-easel-green mx-auto mb-3" />
            <p className="text-xs text-metadata-grey font-inter">Redirecting to your studio...</p>
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            <button
              onClick={handleAccept}
              disabled={isAccepting}
              className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 bg-ink-black text-white rounded-lg text-xs font-inter font-medium hover:bg-soft-black transition-colors disabled:opacity-50"
            >
              {isAccepting ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <CheckCircle2 className="w-3.5 h-3.5" />
              )}
              {isAccepting ? "Joining..." : "Accept Invitation"}
            </button>
            <Link
              to="/studio"
              className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 border border-soft-grey text-metadata-grey rounded-lg text-xs font-inter font-medium hover:bg-soft-grey/30 transition-colors"
            >
              Decline and Go to Studio
            </Link>
          </div>
        )}
      </Card>
    </div>
  );
}