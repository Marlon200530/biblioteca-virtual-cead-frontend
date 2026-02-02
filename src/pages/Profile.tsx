import { useNavigate } from 'react-router-dom';
import { LogOut, BookOpen, Calendar, BadgeCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Separator } from '@/components/ui/separator';
import { useAuth } from '@/hooks/useAuth';
import { getInitials } from '@/utils/formatters';
import { useMeta } from '@/hooks/useMeta';
import { useState } from 'react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Alert, AlertDescription } from '@/components/ui/alert';

export default function Profile() {
  const navigate = useNavigate();
  const { user, logout, completeProfile, needsProfile, isLoading, error } = useAuth();
  const { academic, courses, years } = useMeta();
  const [curso, setCurso] = useState(user?.curso ?? '');
  const [ano, setAno] = useState(user?.ano ? String(user.ano) : '');

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  if (!user) return null;

  const profileIncomplete = !user.curso || !user.ano;
  const currentSemester = academic.data.currentSemester ?? user.semestre ?? null;
  const showOnboarding = needsProfile || profileIncomplete;

  const handleProfileSubmit = async () => {
    if (!curso || !ano) return;
    const payload = { curso, ano: Number(ano) };
    const ok = await completeProfile(payload);
    if (ok) {
      setCurso(payload.curso);
      setAno(String(payload.ano));
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-8 animate-fade-in">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-foreground">Perfil</h1>
        <p className="text-muted-foreground mt-1">
          Gerir a sua conta e informações pessoais.
        </p>
      </div>

      {showOnboarding && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-lg">Complete o seu perfil</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {error && (
              <Alert variant="destructive">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}
            <div className="grid gap-3 sm:grid-cols-2">
              <Select value={curso} onValueChange={setCurso}>
                <SelectTrigger>
                  <SelectValue placeholder="Curso" />
                </SelectTrigger>
                <SelectContent>
                  {courses.data.map((course) => (
                    <SelectItem key={course} value={course}>
                      {course}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={ano} onValueChange={setAno}>
                <SelectTrigger>
                  <SelectValue placeholder="Ano" />
                </SelectTrigger>
                <SelectContent>
                  {years.data.map((year) => (
                    <SelectItem key={year} value={String(year)}>
                      {year}º
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Button onClick={handleProfileSubmit} disabled={isLoading || !curso || !ano}>
              <BadgeCheck className="w-4 h-4 mr-2" />
              Guardar perfil
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Profile card */}
      <Card>
        <CardHeader className="pb-4">
          <div className="flex items-center gap-4">
            <Avatar className="h-20 w-20">
              <AvatarFallback className="bg-primary text-primary-foreground text-2xl">
                {getInitials(user.nome)}
              </AvatarFallback>
            </Avatar>
            <div>
              <CardTitle className="text-2xl">{user.nome}</CardTitle>
              <p className="text-muted-foreground">{user.role}</p>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          <Separator />
          
          <div className="grid gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-secondary flex items-center justify-center">
                <BadgeCheck className="w-5 h-5 text-muted-foreground" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Código</p>
                <p className="font-medium">{user.codigo}</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-secondary flex items-center justify-center">
                <BookOpen className="w-5 h-5 text-muted-foreground" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Curso</p>
                <p className="font-medium">{user.curso ?? '—'}</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-secondary flex items-center justify-center">
                <Calendar className="w-5 h-5 text-muted-foreground" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Ano</p>
                <p className="font-medium">{user.ano ? `${user.ano}º Ano` : '—'}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-secondary flex items-center justify-center">
                <Calendar className="w-5 h-5 text-muted-foreground" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Semestre</p>
                <p className="font-medium">
                  {currentSemester ? `${currentSemester}º Semestre` : '—'}
                </p>
              </div>
            </div>
          </div>

          <Separator />

          <Button 
            variant="destructive" 
            className="w-full sm:w-auto"
            onClick={handleLogout}
          >
            <LogOut className="w-4 h-4 mr-2" />
            Terminar sessão
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
