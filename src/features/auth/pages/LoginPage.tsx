import { useNavigate } from 'react-router';
import { AuthLayout } from '@/shared/layouts/AuthLayout';
import { LoginForm } from '../components/LoginForm';

export interface LoginPageProps {
  pendingCountsByUserId?: Readonly<Record<string, number>> | undefined;
}

export function LoginPage({ pendingCountsByUserId }: LoginPageProps) {
  const navigate = useNavigate();

  return (
    <AuthLayout>
      <LoginForm
        pendingCountsByUserId={pendingCountsByUserId}
        onSuccess={() => void navigate('/', { replace: true })}
      />
    </AuthLayout>
  );
}
