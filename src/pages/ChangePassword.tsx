import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/hooks/useAuth";
import { api } from "@/lib/api";
import { toast } from "sonner";

export default function ChangePassword() {
  const navigate = useNavigate();
  const { isAuthenticated, needsPasswordChange, setNeedsPasswordChange } = useAuth();
  const [newPassword, setNewPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  if (!isAuthenticated) return <Navigate to="/login" replace />;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPassword.trim()) {
      toast.error("Informe a nova senha.");
      return;
    }
    if (newPassword !== confirm) {
      toast.error("As senhas não coincidem.");
      return;
    }
    setIsLoading(true);
    try {
      await api.profile.changePassword({ newPassword });
      toast.success("Senha atualizada com sucesso.");
      setNeedsPasswordChange(false);
      navigate("/app", { replace: true });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao atualizar senha.");
    } finally {
      setIsLoading(false);
    }
  };

  if (!needsPasswordChange) {
    return <Navigate to="/app" replace />;
  }

  return (
    <div className="max-w-md mx-auto space-y-4 animate-fade-in">
      <div>
        <h1 className="text-2xl font-semibold text-foreground">Atualizar senha</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Para continuar, defina uma nova senha.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3">
        <div className="space-y-2">
          <Input
            type="password"
            placeholder="Nova senha"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
          />
        </div>
        <div className="space-y-2">
          <Input
            type="password"
            placeholder="Confirmar senha"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
          />
        </div>
        <Button type="submit" disabled={isLoading} className="w-full">
          {isLoading ? "A atualizar..." : "Atualizar senha"}
        </Button>
      </form>
    </div>
  );
}
