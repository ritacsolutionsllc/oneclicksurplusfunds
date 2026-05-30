import { useEffect } from "react";
import { useAuth } from "@/lib/AuthContext";

/**
 * AuthGuard — wraps a page to require authentication.
 * Unauthenticated users are redirected to /signup.
 * If adminOnly=true, non-admin users are redirected to /.
 */
export default function AuthGuard({ children, adminOnly = false }) {
  const { user, isLoadingAuth, isLoadingPublicSettings, isAuthenticated } = useAuth();

  const loading = isLoadingAuth || isLoadingPublicSettings;

  useEffect(() => {
    if (loading) return;
    if (!isAuthenticated) {
      window.location.href = "/signup";
      return;
    }
    if (adminOnly && user?.role !== "admin") {
      window.location.href = "/";
    }
  }, [loading, isAuthenticated, adminOnly, user]);

  if (loading) {
    return (
      <div className="fixed inset-0 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-muted border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  if (!isAuthenticated) return null;
  if (adminOnly && user?.role !== "admin") return null;

  return children;
}