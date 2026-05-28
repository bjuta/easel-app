import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/lib/supabase";

export function useAuthGuard(redirectTo = "/auth") {
  const navigate = useNavigate();
  const [authenticated, setAuthenticated] = useState<boolean | null>(null);

  useEffect(() => {
    async function check() {
      const { data } = await supabase.auth.getUser();
      if (!data.user) {
        navigate(redirectTo, { replace: true });
        setAuthenticated(false);
      } else {
        const shouldRemember =
          localStorage.getItem("easel_remember_device") !== "false";
        if (!shouldRemember && !sessionStorage.getItem("easel_session_active")) {
          await supabase.auth.signOut();
          navigate("/auth?reason=session_expired", { replace: true });
          setAuthenticated(false);
          return;
        }
        setAuthenticated(true);
      }
    }
    check();
  }, [navigate, redirectTo]);

  return authenticated;
}
