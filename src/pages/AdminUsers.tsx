import { useEffect, useMemo, useState } from "react";
import { Navigate, Link } from "react-router-dom";
import { Search, UserPlus, RefreshCw, Download } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useMeta } from "@/hooks/useMeta";
import { api } from "@/lib/api";
import { AdminUser, AuditLogEntry, UserRole, UserStatus } from "@/types";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";

type ListMeta = { page: number; limit: number; total: number };

const defaultForm = {
  codigo: "",
  nome: "",
  role: "USER" as UserRole,
  status: "ATIVO" as UserStatus,
  curso: "",
  ano: "",
};

export default function AdminUsers() {
  const { isAdmin } = useAuth();
  const { courses, years } = useMeta();
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<"all" | UserRole>("all");
  const [statusFilter, setStatusFilter] = useState<"all" | UserStatus>("all");
  const [courseFilter, setCourseFilter] = useState("all");
  const [yearFilter, setYearFilter] = useState("all");
  const [coursesAdmin, setCoursesAdmin] = useState<Array<{ id: string; name: string; duration_years: number; active: boolean }>>([]);
  const [meta, setMeta] = useState<ListMeta>({ page: 1, limit: 20, total: 0 });
  const [refreshTick, setRefreshTick] = useState(0);

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState(defaultForm);
  const [editingUser, setEditingUser] = useState<AdminUser | null>(null);
  const [deletingUser, setDeletingUser] = useState<AdminUser | null>(null);
  const [resettingUser, setResettingUser] = useState<AdminUser | null>(null);
  const [resetPasswordValue, setResetPasswordValue] = useState("");
  const [auditOpen, setAuditOpen] = useState(false);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [auditMeta, setAuditMeta] = useState<ListMeta>({ page: 1, limit: 20, total: 0 });
  const [auditLoading, setAuditLoading] = useState(false);

  useEffect(() => {
    if (!isAdmin) return;
    api.courses
      .list()
      .then((list) => setCoursesAdmin(list))
      .catch(() => setCoursesAdmin([]));
  }, [isAdmin]);

  useEffect(() => {
    if (!isAdmin) return;
    let cancelled = false;
    setIsLoading(true);
    api.users
      .list({
        q: search || undefined,
        role: roleFilter !== "all" ? roleFilter : undefined,
        status: statusFilter !== "all" ? statusFilter : undefined,
        curso: courseFilter !== "all" ? courseFilter : undefined,
        ano: yearFilter !== "all" ? Number(yearFilter) : undefined,
        page: meta.page,
        limit: meta.limit,
      })
      .then((data) => {
        if (cancelled) return;
        const list = (data as { data?: AdminUser[] })?.data ?? [];
        const newMeta = (data as { meta?: ListMeta })?.meta;
        setUsers(list);
        if (newMeta) setMeta(newMeta);
      })
      .catch((err) => {
        if (cancelled) return;
        toast.error(err instanceof Error ? err.message : "Erro ao carregar utilizadores.");
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isAdmin, search, roleFilter, statusFilter, courseFilter, yearFilter, meta.page, meta.limit, refreshTick]);

  if (!isAdmin) return <Navigate to="/app" replace />;

  const totalPages = Math.max(1, Math.ceil(meta.total / meta.limit));
  const maxYears = useMemo(() => {
    const fromCourses = coursesAdmin.map((c) => c.duration_years || 0);
    const fromMeta = years.data;
    return Math.max(1, ...fromCourses, ...fromMeta);
  }, [coursesAdmin, years.data]);

  const getYearOptions = (courseName?: string | null) => {
    const course = coursesAdmin.find((c) => c.name === courseName);
    const max = course?.duration_years ?? maxYears;
    return Array.from({ length: Math.max(1, max) }, (_, i) => i + 1);
  };

  const handleCreate = async () => {
    try {
      const payload = {
        codigo: createForm.codigo.trim(),
        nome: createForm.nome.trim(),
        role: createForm.role,
        status: createForm.status,
        curso: createForm.curso.trim() || undefined,
        ano: createForm.ano ? Number(createForm.ano) : undefined,
      };
      await api.users.create(payload);
      toast.success("Utilizador criado com sucesso.");
      setIsCreateOpen(false);
      setCreateForm(defaultForm);
      setMeta((m) => ({ ...m, page: 1 }));
      setRefreshTick((t) => t + 1);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao criar utilizador.");
    }
  };

  const handleUpdate = async () => {
    if (!editingUser) return;
    try {
      const payload = {
        codigo: editingUser.codigo.trim(),
        nome: editingUser.nome.trim(),
        role: editingUser.role,
        status: editingUser.status,
        curso: editingUser.curso || undefined,
        ano: editingUser.ano || undefined,
      };
      await api.users.update(editingUser.id, payload);
      toast.success("Utilizador atualizado.");
      setEditingUser(null);
      setRefreshTick((t) => t + 1);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao atualizar utilizador.");
    }
  };

  const handleResetPassword = async () => {
    if (!resettingUser) return;
    try {
      if (!resetPasswordValue.trim()) {
        toast.error("Informe a nova senha.");
        return;
      }
      await api.users.resetPassword(resettingUser.id, { password: resetPasswordValue.trim() });
      toast.success("Senha redefinida com sucesso.");
      setResetPasswordValue("");
      setResettingUser(null);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao redefinir senha.");
    }
  };

  const handleDelete = async () => {
    if (!deletingUser) return;
    try {
      await api.users.remove(deletingUser.id);
      toast.success("Utilizador eliminado.");
      setDeletingUser(null);
      setMeta((m) => ({ ...m, page: 1 }));
      setRefreshTick((t) => t + 1);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao eliminar utilizador.");
    }
  };

  const handleExport = async () => {
    try {
      const data = await api.users.exportCsv({
        q: search || undefined,
        role: roleFilter !== "all" ? roleFilter : undefined,
        status: statusFilter !== "all" ? statusFilter : undefined,
        curso: courseFilter !== "all" ? courseFilter : undefined,
        ano: yearFilter !== "all" ? Number(yearFilter) : undefined,
      });
      const csv = typeof data === "string" ? data : "";
      if (!csv) throw new Error("CSV vazio.");
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "users.csv";
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao exportar.");
    }
  };

  const loadAudit = async () => {
    setAuditLoading(true);
    try {
      const data = await api.users.audit({
        page: auditMeta.page,
        limit: auditMeta.limit,
      });
      const list = (data as { data?: AuditLogEntry[] })?.data ?? [];
      const meta = (data as { meta?: ListMeta })?.meta;
      setAuditLogs(list);
      if (meta) setAuditMeta(meta);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao carregar auditoria.");
    } finally {
      setAuditLoading(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-semibold text-foreground">Gestão de Utilizadores</h1>
          <p className="text-xs sm:text-sm text-muted-foreground mt-1">
            {meta.total} utilizador(es) registados
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-2 sm:items-center">
          <Tabs value="users" className="w-full sm:w-auto">
            <TabsList className="w-full sm:w-auto">
              <TabsTrigger value="materials" asChild>
                <Link to="/app/admin">Gestão de Materiais</Link>
              </TabsTrigger>
              <TabsTrigger value="users">Gestão de Utilizadores</TabsTrigger>
              <TabsTrigger value="courses" asChild>
                <Link to="/app/admin/courses">Cursos</Link>
              </TabsTrigger>
            </TabsList>
          </Tabs>
          <Button variant="outline" size="sm" className="gap-2" onClick={handleExport}>
            <Download className="w-4 h-4" />
            Exportar CSV
          </Button>
          <Button variant="outline" size="sm" className="gap-2" onClick={() => { setAuditOpen(true); loadAudit(); }}>
            Auditoria
          </Button>
          <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
            <DialogTrigger asChild>
              <Button size="sm" className="gap-2">
                <UserPlus className="w-4 h-4" />
                Novo utilizador
              </Button>
            </DialogTrigger>
          <DialogContent className="sm:max-w-[520px]">
            <DialogHeader>
              <DialogTitle>Criar utilizador</DialogTitle>
              <DialogDescription>Preencha os dados do novo utilizador.</DialogDescription>
            </DialogHeader>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>Código</Label>
                <Input
                  value={createForm.codigo}
                  onChange={(e) => setCreateForm((s) => ({ ...s, codigo: e.target.value }))}
                />
              </div>
              <div className="space-y-2">
                <Label>Nome</Label>
                <Input
                  value={createForm.nome}
                  onChange={(e) => setCreateForm((s) => ({ ...s, nome: e.target.value }))}
                />
              </div>
              <div className="space-y-2">
                <Label>Role</Label>
                <Select
                  value={createForm.role}
                  onValueChange={(v) => setCreateForm((s) => ({ ...s, role: v as UserRole }))}
                >
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="USER">USER</SelectItem>
                    <SelectItem value="GESTOR_CONTEUDO">GESTOR_CONTEUDO</SelectItem>
                    <SelectItem value="ADMIN">ADMIN</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Estado</Label>
                <Select
                  value={createForm.status}
                  onValueChange={(v) => setCreateForm((s) => ({ ...s, status: v as UserStatus }))}
                >
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ATIVO">ATIVO</SelectItem>
                    <SelectItem value="INATIVO">INATIVO</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Curso</Label>
                <Select
                  value={createForm.curso || "none"}
                  onValueChange={(v) => setCreateForm((s) => ({ ...s, curso: v === "none" ? "" : v }))}
                >
                  <SelectTrigger><SelectValue placeholder="Curso" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">—</SelectItem>
                    {courses.data.map((course) => (
                      <SelectItem key={course} value={course}>{course}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Ano</Label>
                <Select
                  value={createForm.ano || "none"}
                  onValueChange={(v) => setCreateForm((s) => ({ ...s, ano: v === "none" ? "" : v }))}
                >
                  <SelectTrigger><SelectValue placeholder="Ano" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">—</SelectItem>
                    {getYearOptions(createForm.curso).map((year) => (
                      <SelectItem key={year} value={String(year)}>{year}º Ano</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="flex justify-end gap-2 mt-4">
              <Button variant="outline" onClick={() => setIsCreateOpen(false)}>Cancelar</Button>
              <Button onClick={handleCreate}>Criar</Button>
            </div>
          </DialogContent>
          </Dialog>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          {isLoading ? (
            <Skeleton className="h-10 w-full" />
          ) : (
            <>
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Pesquisar por nome ou código..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10 h-9 text-sm"
              />
            </>
          )}
        </div>

        <Select value={roleFilter} onValueChange={(v) => setRoleFilter(v as typeof roleFilter)}>
          <SelectTrigger className="w-[170px] h-9 text-sm">
            <SelectValue placeholder="Role" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todas as roles</SelectItem>
            <SelectItem value="USER">USER</SelectItem>
            <SelectItem value="GESTOR_CONTEUDO">GESTOR_CONTEUDO</SelectItem>
            <SelectItem value="ADMIN">ADMIN</SelectItem>
          </SelectContent>
        </Select>

        <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v as typeof statusFilter)}>
          <SelectTrigger className="w-[160px] h-9 text-sm">
            <SelectValue placeholder="Estado" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos</SelectItem>
            <SelectItem value="ATIVO">Ativo</SelectItem>
            <SelectItem value="INATIVO">Inativo</SelectItem>
          </SelectContent>
        </Select>

        <Select value={courseFilter} onValueChange={(v) => setCourseFilter(v)}>
          <SelectTrigger className="w-[180px] h-9 text-sm">
            <SelectValue placeholder="Curso" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos os cursos</SelectItem>
            {courses.data.map((course) => (
              <SelectItem key={course} value={course}>{course}</SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={yearFilter} onValueChange={(v) => setYearFilter(v)}>
          <SelectTrigger className="w-[140px] h-9 text-sm">
            <SelectValue placeholder="Ano" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos os anos</SelectItem>
            {years.data.map((year) => (
              <SelectItem key={year} value={String(year)}>{year}º Ano</SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Button variant="outline" size="sm" className="gap-2" onClick={() => setMeta((m) => ({ ...m }))}>
          <RefreshCw className="w-4 h-4" />
          Atualizar
        </Button>
      </div>

      <div className="rounded-md border border-border hidden md:block">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Código</TableHead>
              <TableHead>Nome</TableHead>
              <TableHead>Role</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead>Curso</TableHead>
              <TableHead>Ano</TableHead>
              <TableHead className="text-right">Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              Array.from({ length: 6 }).map((_, i) => (
                <TableRow key={`sk-${i}`}>
                  {Array.from({ length: 7 }).map((__, j) => (
                    <TableCell key={`sk-${i}-${j}`}>
                      <Skeleton className="h-4 w-full" />
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : users.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center text-muted-foreground">
                  Nenhum utilizador encontrado.
                </TableCell>
              </TableRow>
            ) : (
              users.map((u) => (
                <TableRow key={u.id}>
                  <TableCell className="font-medium">{u.codigo}</TableCell>
                  <TableCell>{u.nome}</TableCell>
                  <TableCell>{u.role}</TableCell>
                  <TableCell>{u.status}</TableCell>
                  <TableCell>{u.curso ?? "—"}</TableCell>
                  <TableCell>{u.ano ?? "—"}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setEditingUser({ ...u })}
                      >
                        Editar
                      </Button>
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => setResettingUser(u)}
                      >
                        Actualizar senha
                      </Button>
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => setDeletingUser(u)}
                      >
                        Eliminar
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <div className="md:hidden space-y-3">
        {isLoading ? (
          Array.from({ length: 4 }).map((_, i) => (
            <div key={`card-sk-${i}`} className="rounded-md border border-border p-4 space-y-3">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-8 w-full" />
            </div>
          ))
        ) : users.length === 0 ? (
          <div className="text-center text-muted-foreground">Nenhum utilizador encontrado.</div>
        ) : (
          users.map((u) => (
            <div key={u.id} className="rounded-md border border-border p-4 space-y-3">
              <div>
                <p className="text-sm text-muted-foreground">Código</p>
                <p className="font-medium">{u.codigo}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Nome</p>
                <p>{u.nome}</p>
              </div>
              <div className="grid grid-cols-2 gap-2 text-sm">
                <div>
                  <p className="text-muted-foreground">Role</p>
                  <p>{u.role}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Estado</p>
                  <p>{u.status}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Curso</p>
                  <p>{u.curso ?? "—"}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Ano/Sem</p>
                  <p>{u.ano ?? "—"}</p>
                </div>
              </div>
              <div className="flex flex-col gap-2">
                <Button size="sm" variant="outline" onClick={() => setEditingUser({ ...u })}>
                  Editar
                </Button>
                <Button size="sm" variant="secondary" onClick={() => setResettingUser(u)}>
                  Actualizar senha
                </Button>
                <Button size="sm" variant="destructive" onClick={() => setDeletingUser(u)}>
                  Eliminar
                </Button>
              </div>
            </div>
          ))
        )}
      </div>

      <div className="hidden md:flex items-center justify-between">
        <div className="text-sm text-muted-foreground">
          Página {meta.page} de {totalPages}
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={meta.page <= 1}
            onClick={() => setMeta((m) => ({ ...m, page: m.page - 1 }))}
          >
            Anterior
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={meta.page >= totalPages}
            onClick={() => setMeta((m) => ({ ...m, page: m.page + 1 }))}
          >
            Próxima
          </Button>
        </div>
      </div>

      <div className="md:hidden flex items-center justify-between">
        <div className="text-xs text-muted-foreground">
          Página {meta.page} de {totalPages}
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={meta.page <= 1}
            onClick={() => setMeta((m) => ({ ...m, page: m.page - 1 }))}
          >
            Anterior
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={meta.page >= totalPages}
            onClick={() => setMeta((m) => ({ ...m, page: m.page + 1 }))}
          >
            Próxima
          </Button>
        </div>
      </div>

      <Dialog open={!!editingUser} onOpenChange={(open) => !open && setEditingUser(null)}>
        <DialogContent className="sm:max-w-[520px]">
          <DialogHeader>
            <DialogTitle>Editar utilizador</DialogTitle>
            <DialogDescription>Atualize os dados do utilizador selecionado.</DialogDescription>
          </DialogHeader>
          {editingUser && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>Código</Label>
                <Input
                  value={editingUser.codigo}
                  onChange={(e) => setEditingUser({ ...editingUser, codigo: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label>Nome</Label>
                <Input
                  value={editingUser.nome}
                  onChange={(e) => setEditingUser({ ...editingUser, nome: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label>Role</Label>
                <Select
                  value={editingUser.role}
                  onValueChange={(v) => setEditingUser({ ...editingUser, role: v as UserRole })}
                >
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="USER">USER</SelectItem>
                    <SelectItem value="GESTOR_CONTEUDO">GESTOR_CONTEUDO</SelectItem>
                    <SelectItem value="ADMIN">ADMIN</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Estado</Label>
                <Select
                  value={editingUser.status}
                  onValueChange={(v) => setEditingUser({ ...editingUser, status: v as UserStatus })}
                >
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ATIVO">ATIVO</SelectItem>
                    <SelectItem value="INATIVO">INATIVO</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Curso</Label>
                <Select
                  value={editingUser.curso ?? "none"}
                  onValueChange={(v) => setEditingUser({ ...editingUser, curso: v === "none" ? null : v })}
                >
                  <SelectTrigger><SelectValue placeholder="Curso" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">—</SelectItem>
                    {courses.data.map((course) => (
                      <SelectItem key={course} value={course}>{course}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Ano</Label>
                <Select
                  value={editingUser.ano ? String(editingUser.ano) : "none"}
                  onValueChange={(v) =>
                    setEditingUser({ ...editingUser, ano: v === "none" ? null : Number(v) })
                  }
                >
                  <SelectTrigger><SelectValue placeholder="Ano" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">—</SelectItem>
                    {getYearOptions(editingUser.curso).map((year) => (
                      <SelectItem key={year} value={String(year)}>{year}º Ano</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}
          <div className="flex justify-end gap-2 mt-4">
            <Button variant="outline" onClick={() => setEditingUser(null)}>Cancelar</Button>
            <Button onClick={handleUpdate}>Guardar</Button>
          </div>
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={!!resettingUser}
        onOpenChange={(open) => {
          if (!open) {
            setResettingUser(null);
            setResetPasswordValue("");
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Actualizar senha</AlertDialogTitle>
            <AlertDialogDescription>
              Defina a nova senha do utilizador.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="space-y-2">
            <Label>Nova senha</Label>
            <Input
              type="password"
              value={resetPasswordValue}
              onChange={(e) => setResetPasswordValue(e.target.value)}
            />
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleResetPassword}>Confirmar</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={!!deletingUser} onOpenChange={(open) => !open && setDeletingUser(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Eliminar utilizador</AlertDialogTitle>
            <AlertDialogDescription>
              Esta ação remove o utilizador e o perfil associado. Continuar?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete}>Eliminar</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Dialog open={auditOpen} onOpenChange={setAuditOpen}>
        <DialogContent className="sm:max-w-[820px]">
          <DialogHeader>
            <DialogTitle>Auditoria de Utilizadores</DialogTitle>
            <DialogDescription>Histórico de ações administrativas.</DialogDescription>
          </DialogHeader>
          <div className="rounded-md border border-border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Data</TableHead>
                  <TableHead>Ação</TableHead>
                  <TableHead>Executor</TableHead>
                  <TableHead>Alvo</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {auditLoading ? (
                  Array.from({ length: 6 }).map((_, i) => (
                    <TableRow key={`audit-sk-${i}`}>
                      {Array.from({ length: 4 }).map((__, j) => (
                        <TableCell key={`audit-sk-${i}-${j}`}>
                          <Skeleton className="h-4 w-full" />
                        </TableCell>
                      ))}
                    </TableRow>
                  ))
                ) : auditLogs.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={4} className="text-center text-muted-foreground">
                      Nenhum log encontrado.
                    </TableCell>
                  </TableRow>
                ) : (
                  auditLogs.map((log) => (
                    <TableRow key={log.id}>
                      <TableCell>{new Date(log.created_at).toLocaleString("pt-PT")}</TableCell>
                      <TableCell>{log.action}</TableCell>
                      <TableCell>{log.user_nome ?? "—"} ({log.user_codigo ?? "—"})</TableCell>
                      <TableCell>{log.target_id ?? "—"}</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>

          <div className="flex items-center justify-between mt-3">
            <div className="text-sm text-muted-foreground">
              Página {auditMeta.page} de {Math.max(1, Math.ceil(auditMeta.total / auditMeta.limit))}
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={auditMeta.page <= 1}
                onClick={() => {
                  setAuditMeta((m) => ({ ...m, page: m.page - 1 }));
                  loadAudit();
                }}
              >
                Anterior
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={auditMeta.page >= Math.ceil(auditMeta.total / auditMeta.limit)}
                onClick={() => {
                  setAuditMeta((m) => ({ ...m, page: m.page + 1 }));
                  loadAudit();
                }}
              >
                Próxima
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
