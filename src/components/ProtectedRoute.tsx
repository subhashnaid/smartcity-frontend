// src/components/ProtectedRoute.tsx
import { Navigate, Outlet } from 'react-router-dom';
import { authStorage } from '@/lib/auth';

const ProtectedRoute = () => {
  return authStorage.isLoggedIn()
    ? <Outlet />
    : <Navigate to="/auth" replace />;
};

export default ProtectedRoute;