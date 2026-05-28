import { useEffect } from "react";
import { useNavigate } from "react-router-dom";

/* =========================================================
   LEGACY RESET ROUTE — redirects to /auth/reset-password
   ========================================================= */

export default function LegacyResetRedirect() {
  const navigate = useNavigate();

  useEffect(() => {
    // Preserve any hash tokens when redirecting
    const hash = window.location.hash;
    navigate(`/auth/reset-password${hash}`, { replace: true });
  }, [navigate]);

  return null;
}