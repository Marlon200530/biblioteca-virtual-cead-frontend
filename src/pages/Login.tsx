import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Loader2, Eye, EyeOff } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useAuth } from '@/hooks/useAuth';

export default function Login() {
  const navigate = useNavigate();
  const { login, isAuthenticated, isLoading, error, clearError, needsProfile, needsPasswordChange } = useAuth();
  
  const [codigo, setCodigo] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) return;
    const target = needsPasswordChange ? '/app/change-password' : (needsProfile ? '/app/profile' : '/app');
    navigate(target, { replace: true });
  }, [isAuthenticated, needsPasswordChange, needsProfile, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearError();
    const success = await login(codigo, password);
    if (success) {
      const target = needsPasswordChange ? '/app/change-password' : (needsProfile ? '/app/profile' : '/app');
      navigate(target, { replace: true });
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50/60 p-6">
      <div className="w-full max-w-md space-y-8">
        <div className="flex items-center justify-center gap-3">
          <img
            src="/cead_logo.png"
            alt="CEAD"
            className="w-12 h-12 object-contain"
          />
          <div>
            <h1 className="text-xl font-bold text-foreground">CEAD/UP</h1>
            <p className="text-sm text-muted-foreground">Biblioteca Virtual</p>
          </div>
        </div>

        <div className="text-center">
          <h2 className="text-2xl font-bold text-foreground">Bem-vindo de volta</h2>
          <p className="text-muted-foreground mt-2">
            Introduza as suas credenciais para aceder à biblioteca.
          </p>
        </div>

          {error && (
            <Alert variant="destructive" className="animate-fade-in">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="codigo">Código</Label>
              <Input
                id="codigo"
                type="text"
                placeholder="EI2024..."
                value={codigo}
                onChange={(e) => setCodigo(e.target.value)}
                required
                disabled={isLoading}
                className="h-12"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">Palavra-passe</Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  disabled={isLoading}
                  className="h-12 pr-12"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                  tabIndex={-1}
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>

            <Button type="submit" className="w-full h-12 text-base" disabled={isLoading}>
              {isLoading ? (
                <>
                  <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                  A entrar...
                </>
              ) : (
                'Entrar'
              )}
            </Button>
          </form>

          <p className="text-center text-sm text-muted-foreground">
            Problemas com o acesso?{' '}
            <a href="#" className="text-primary hover:underline">
              Contacte o suporte
            </a>
          </p>
      </div>
    </div>
  );
}
