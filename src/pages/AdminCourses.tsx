import { useEffect, useMemo, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { Check, Edit3, Plus, Save, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import { useAuth } from "@/hooks/useAuth";
import { api } from "@/lib/api";
import { toast } from "sonner";

type Course = {
  id: string;
  name: string;
  active: boolean;
  duration_years: number;
  created_at: string;
  updated_at: string;
};

export default function AdminCourses() {
  const navigate = useNavigate();
  const { isAdmin } = useAuth();
  const [courses, setCourses] = useState<Course[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [newCourse, setNewCourse] = useState("");
  const [newDuration, setNewDuration] = useState(4);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState("");
  const [currentSemester, setCurrentSemester] = useState<number>(1);
  const [isSavingSemester, setIsSavingSemester] = useState(false);

  useEffect(() => {
    if (!isAdmin) return;
    let cancelled = false;
    async function load() {
      try {
        const [list, academic] = await Promise.all([
          api.courses.list(),
          api.academic.get(),
        ]);
        if (cancelled) return;
        setCourses(list);
        setCurrentSemester(academic.currentSemester ?? 1);
      } catch {
        if (!cancelled) setCourses([]);
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [isAdmin]);

  const sortedCourses = useMemo(
    () => [...courses].sort((a, b) => a.name.localeCompare(b.name)),
    [courses]
  );

  const handleCreate = async () => {
    const name = newCourse.trim();
    if (!name) return;
    try {
      const created = await api.courses.create({ name, durationYears: newDuration });
      setCourses((prev) => [created, ...prev]);
      setNewCourse("");
      setNewDuration(4);
      toast.success("Curso criado.");
    } catch {
      toast.error("Não foi possível criar o curso.");
    }
  };

  const handleRename = async (course: Course) => {
    const name = editingName.trim();
    if (!name) return;
    try {
      const updated = await api.courses.update(course.id, { name });
      setCourses((prev) => prev.map((c) => (c.id === course.id ? updated : c)));
      setEditingId(null);
      setEditingName("");
      toast.success("Curso atualizado.");
    } catch {
      toast.error("Não foi possível atualizar o curso.");
    }
  };

  const handleToggleActive = async (course: Course, next: boolean) => {
    try {
      const updated = await api.courses.update(course.id, { active: next });
      setCourses((prev) => prev.map((c) => (c.id === course.id ? updated : c)));
    } catch {
      toast.error("Não foi possível atualizar o curso.");
    }
  };

  const handleRemove = async (course: Course) => {
    try {
      await api.courses.remove(course.id);
      setCourses((prev) => prev.filter((c) => c.id !== course.id));
      toast.success("Curso removido.");
    } catch {
      toast.error("Não foi possível remover o curso.");
    }
  };

  const handleSaveSemester = async () => {
    setIsSavingSemester(true);
    try {
      const res = await api.academic.update({ currentSemester });
      setCurrentSemester(res.currentSemester);
      toast.success("Semestre atual atualizado.");
    } catch {
      toast.error("Não foi possível atualizar o semestre.");
    } finally {
      setIsSavingSemester(false);
    }
  };

  if (!isAdmin) return <Navigate to="/app" replace />;

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-semibold text-foreground">Gestão de Cursos</h1>
          <p className="text-xs sm:text-sm text-muted-foreground mt-1">
            {courses.length} curso(s) registado(s)
          </p>
        </div>
        <Tabs value="courses" className="w-full sm:w-auto">
          <TabsList className="w-full sm:w-auto">
            <TabsTrigger value="materials" onClick={() => navigate("/app/admin")}>
              Gestão de Materiais
            </TabsTrigger>
            <TabsTrigger value="users" onClick={() => navigate("/app/admin/users")}>
              Gestão de Utilizadores
            </TabsTrigger>
            <TabsTrigger value="courses">Cursos</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      <div className="grid gap-6 lg:grid-cols-[320px_minmax(0,1fr)]">
        <Card className="p-4 space-y-4">
          <div>
            <h2 className="text-sm font-semibold">Semestre atual</h2>
            <p className="text-xs text-muted-foreground mt-1">
              Define o semestre ativo para toda a plataforma.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant={currentSemester === 1 ? "default" : "outline"}
              size="sm"
              onClick={() => setCurrentSemester(1)}
            >
              1º Semestre
            </Button>
            <Button
              variant={currentSemester === 2 ? "default" : "outline"}
              size="sm"
              onClick={() => setCurrentSemester(2)}
            >
              2º Semestre
            </Button>
          </div>
          <Button onClick={handleSaveSemester} disabled={isSavingSemester}>
            <Save className="w-4 h-4 mr-2" />
            Guardar semestre
          </Button>
        </Card>

        <Card className="p-4 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold">Cursos</h2>
              <p className="text-xs text-muted-foreground">Adicionar, ativar ou remover cursos.</p>
            </div>
            <div className="flex items-center gap-2">
              <Input
                value={newCourse}
                onChange={(e) => setNewCourse(e.target.value)}
                placeholder="Novo curso"
                className="w-full sm:w-56"
              />
              <Input
                type="number"
                min={1}
                max={6}
                value={newDuration}
                onChange={(e) => setNewDuration(Number(e.target.value) || 1)}
                className="w-20"
              />
              <Button size="sm" onClick={handleCreate} disabled={!newCourse.trim()}>
                <Plus className="w-4 h-4 mr-2" />
                Adicionar
              </Button>
            </div>
          </div>

          {isLoading ? (
            <div className="text-sm text-muted-foreground">A carregar...</div>
          ) : sortedCourses.length === 0 ? (
            <div className="text-sm text-muted-foreground">Sem cursos registados.</div>
          ) : (
            <div className="space-y-2">
              {sortedCourses.map((course) => {
                const isEditing = editingId === course.id;
                return (
                  <div
                    key={course.id}
                    className="flex items-center justify-between gap-3 rounded-lg border border-border/60 bg-card/80 px-3 py-2"
                  >
                    <div className="flex-1 min-w-0">
                      {isEditing ? (
                        <Input
                          value={editingName}
                          onChange={(e) => setEditingName(e.target.value)}
                          className="h-8"
                        />
                      ) : (
                        <div className="font-medium text-foreground truncate">{course.name}</div>
                      )}
                    <div className="text-xs text-muted-foreground">
                      {course.active ? "Ativo" : "Inativo"} · {course.duration_years} ano(s)
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Input
                      type="number"
                      min={1}
                      max={6}
                      value={course.duration_years ?? 4}
                      onChange={(e) => handleDurationChange(course, Number(e.target.value) || 1)}
                      className="w-20 h-8"
                    />
                    <Switch
                      checked={course.active}
                      onCheckedChange={(next) => handleToggleActive(course, next)}
                    />
                      {isEditing ? (
                        <>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleRename(course)}
                            title="Guardar"
                          >
                            <Check className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => {
                              setEditingId(null);
                              setEditingName("");
                            }}
                            title="Cancelar"
                          >
                            <X className="w-4 h-4" />
                          </Button>
                        </>
                      ) : (
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => {
                            setEditingId(course.id);
                            setEditingName(course.name);
                          }}
                          title="Editar"
                        >
                          <Edit3 className="w-4 h-4" />
                        </Button>
                      )}
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleRemove(course)}
                        className="text-destructive"
                        title="Eliminar"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
  const handleDurationChange = async (course: Course, duration: number) => {
    try {
      const updated = await api.courses.update(course.id, { durationYears: duration });
      setCourses((prev) => prev.map((c) => (c.id === course.id ? updated : c)));
      toast.success("Duração atualizada.");
    } catch {
      toast.error("Não foi possível atualizar a duração.");
    }
  };
