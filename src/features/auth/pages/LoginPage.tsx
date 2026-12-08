import { useNavigate } from 'react-router';
import { useThemeMode } from '@/app/providers/ThemeContext';
import { AuthLayout } from '@/shared/layouts/AuthLayout';
import { LoginForm } from '../components/LoginForm';

export function LoginPage() {
  const navigate = useNavigate();
  const { mode, toggleTheme } = useThemeMode();

  return (
    <AuthLayout themeMode={mode} onToggleTheme={toggleTheme}>
      <LoginForm onSuccess={() => void navigate('/', { replace: true })} />
    </AuthLayout>
  );
}
