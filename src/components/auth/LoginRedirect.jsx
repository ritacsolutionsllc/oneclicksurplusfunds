import { Navigate, useLocation } from 'react-router-dom';

/** Sends a signed-out visitor to login, then back to the page they asked for. */
export default function LoginRedirect() {
  const { pathname, search } = useLocation();
  return <Navigate to={`/login?returnTo=${encodeURIComponent(pathname + search)}`} replace />;
}
