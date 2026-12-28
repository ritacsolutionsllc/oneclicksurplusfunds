import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/lib/AuthContext';

/** /signup is the public "Start Free" address. Query params (referral codes, returnTo) carry over. */
export default function SignupRedirect() {
  const { isAuthenticated } = useAuth();
  const { search } = useLocation();
  return <Navigate to={isAuthenticated ? '/dashboard' : `/register${search}`} replace />;
}
