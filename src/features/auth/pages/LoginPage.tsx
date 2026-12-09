import { useNavigate } from 'react-router';
import { AuthLayout } from '@/shared/layouts/AuthLayout';
import { LoginForm } from '../components/LoginForm';

export function LoginPage() {
  const navigate = useNavigate();

  return (
    <AuthLayout>
      <LoginForm onSuccess={() => void navigate('/', { replace: true })} />
    </AuthLayout>
  );
}
