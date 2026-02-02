import { useState, useEffect } from 'react';
import { Search } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { useAppContext } from '@/components/layout/AppShell';
import { useAuth } from '@/hooks/useAuth';
import { Navigate, useNavigate } from 'react-router-dom';
import { Material, MaterialStatus, MaterialType } from '@/types';
import { UploadMaterialDialog } from '@/components/admin/UploadMaterialDialog';
import { EditMaterialDialog } from '@/components/admin/EditMaterialDialog';
import AdminMaterialsTable from '@/components/admin/AdminTable';
import { formatMaterialType } from '@/utils/formatters';
import { toast } from 'sonner';

export default function AdminMaterials() {
  const navigate = useNavigate();
  const { isAdmin, isContentManager } = useAuth();
  const { materials, updateMaterial, updateMaterialStatus, deleteMaterial, addMaterial } = useAppContext();
  
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | MaterialStatus>('all');
  const [typeFilter, setTypeFilter] = useState<'all' | MaterialType>('all');
  const [editingMaterial, setEditingMaterial] = useState<Material | null>(null);
  const [deletingMaterial, setDeletingMaterial] = useState<Material | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const timeout = window.setTimeout(() => setIsLoading(false), 1200);
    return () => window.clearTimeout(timeout);
  }, []);

  // Redirect non-admins
  if (!isAdmin && !isContentManager) {
    return <Navigate to="/app" replace />;
  }


  // Filter materials
  const filteredMaterials = materials.filter(m => {
    if (searchQuery && !m.title.toLowerCase().includes(searchQuery.toLowerCase())) {
      return false;
    }
    if (statusFilter !== 'all' && m.status !== statusFilter) {
      return false;
    }
    if (typeFilter !== 'all' && m.type !== typeFilter) {
      return false;
    }
    return true;
  });

  const handleToggleStatus = (material: Material) => {
    const newStatus: MaterialStatus = material.status === 'ATIVO' ? 'INATIVO' : 'ATIVO';
    updateMaterialStatus(material.id, newStatus);
    toast.success(
      newStatus === 'INATIVO' 
        ? `"${material.title}" foi inativado.`
        : `"${material.title}" foi reativado.`
    );
  };

  const handleDelete = () => {
    if (deletingMaterial) {
      deleteMaterial(deletingMaterial.id);
      toast.success(`"${deletingMaterial.title}" foi eliminado.`);
      setDeletingMaterial(null);
    }
  };

  const activeCount = materials.filter(m => m.status === 'ATIVO').length;
  const archivedCount = materials.filter(m => m.status !== 'ATIVO').length;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-semibold text-foreground">Gestão de Materiais</h1>
          <p className="text-xs sm:text-sm text-muted-foreground mt-1">
            {materials.length} materiais • {activeCount} ativos • {archivedCount} inativos
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-2 sm:items-center">
          <Tabs value="materials" className="w-full sm:w-auto">
            <TabsList className="w-full sm:w-auto">
              <TabsTrigger value="materials">Gestão de Materiais</TabsTrigger>
              <TabsTrigger value="users" onClick={() => navigate("/app/admin/users")}>
                Gestão de Utilizadores
              </TabsTrigger>
              <TabsTrigger value="courses" onClick={() => navigate("/app/admin/courses")}>
                Cursos
              </TabsTrigger>
            </TabsList>
          </Tabs>
          <UploadMaterialDialog onUpload={addMaterial} />
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          {isLoading ? (
            <Skeleton className="h-10 w-full" />
          ) : (
            <>
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Pesquisar por título..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 h-9 text-sm"
              />
            </>
          )}
        </div>
        
        {isLoading ? (
          <Skeleton className="h-10 w-[140px]" />
        ) : (
          <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v as typeof statusFilter)}>
            <SelectTrigger className="w-[140px] h-9 text-sm">
              <SelectValue placeholder="Estado" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos</SelectItem>
              <SelectItem value="ATIVO">Ativos</SelectItem>
              <SelectItem value="INATIVO">Inativos</SelectItem>
            </SelectContent>
          </Select>
        )}

        {isLoading ? (
          <Skeleton className="h-10 w-[140px]" />
        ) : (
          <Select value={typeFilter} onValueChange={(v) => setTypeFilter(v as typeof typeFilter)}>
            <SelectTrigger className="w-[140px] h-9 text-sm">
              <SelectValue placeholder="Tipo" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos</SelectItem>
              <SelectItem value="MODULO">Módulos</SelectItem>
              <SelectItem value="LIVRO">{formatMaterialType('LIVRO')}</SelectItem>
              <SelectItem value="ARTIGO_CIENTIFICO">{formatMaterialType('ARTIGO_CIENTIFICO')}</SelectItem>
              <SelectItem value="ARTIGO_REVISTA">{formatMaterialType('ARTIGO_REVISTA')}</SelectItem>
              <SelectItem value="MANUAL">{formatMaterialType('MANUAL')}</SelectItem>
              <SelectItem value="TEMA_TRANSVERSAL">{formatMaterialType('TEMA_TRANSVERSAL')}</SelectItem>
              <SelectItem value="APOSTILA">{formatMaterialType('APOSTILA')}</SelectItem>
              <SelectItem value="RELATORIO_TECNICO">{formatMaterialType('RELATORIO_TECNICO')}</SelectItem>
              <SelectItem value="TESE">{formatMaterialType('TESE')}</SelectItem>
              <SelectItem value="DISSERTACAO">{formatMaterialType('DISSERTACAO')}</SelectItem>
              <SelectItem value="OUTROS">{formatMaterialType('OUTROS')}</SelectItem>
            </SelectContent>
          </Select>
        )}
      </div>

      <div className="hidden md:block">
      <AdminMaterialsTable
        materials={filteredMaterials}
          onPreview={(id) => {
            const material = materials.find((m) => m.id === id);
            if (material) {
              navigate(`/app/reader/${id}`);
            }
          }}
          onEdit={(id) => {
            const material = materials.find((m) => m.id === id);
            if (material) setEditingMaterial(material);
          }}
          onToggleStatus={(id) => {
            const material = materials.find((m) => m.id === id);
            if (material) handleToggleStatus(material);
          }}
          onRemove={(id) => {
            const material = materials.find((m) => m.id === id);
            if (material) setDeletingMaterial(material);
          }}
          isLoading={isLoading}
        />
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
        ) : filteredMaterials.length === 0 ? (
          <div className="text-center text-muted-foreground">Nenhum material encontrado.</div>
        ) : (
          filteredMaterials.map((m) => (
            <div key={m.id} className="rounded-md border border-border p-4 space-y-3">
              <div>
                <p className="text-sm text-muted-foreground">Título</p>
                <p className="font-medium">{m.title}</p>
              </div>
              <div className="grid grid-cols-2 gap-2 text-sm">
                <div>
                  <p className="text-muted-foreground">Tipo</p>
                  <p>{formatMaterialType(m.type)}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Estado</p>
                  <p>{m.status}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Curso</p>
                  <p>{m.course}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Ano</p>
                  <p>{m.year ?? "—"}</p>
                </div>
              </div>
              <div className="flex flex-col gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => navigate(`/app/reader/${m.id}`)}
                >
                  Pré‑visualizar
                </Button>
                <Button size="sm" onClick={() => setEditingMaterial(m)}>
                  Editar
                </Button>
                <Button size="sm" variant="secondary" onClick={() => handleToggleStatus(m)}>
                  {m.status === "ATIVO" ? "Inativar" : "Reativar"}
                </Button>
                <Button size="sm" variant="destructive" onClick={() => setDeletingMaterial(m)}>
                  Eliminar
                </Button>
              </div>
            </div>
          ))
        )}
      </div>

      {filteredMaterials.length > 0 && (
        <div className="md:hidden flex items-center justify-between">
          <div className="text-xs text-muted-foreground">
            Página {Math.max(1, Math.ceil(filteredMaterials.length / 10))}
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" disabled>
              Anterior
            </Button>
            <Button variant="outline" size="sm" disabled>
              Próxima
            </Button>
          </div>
        </div>
      )}

      {/* Edit Dialog */}
      {editingMaterial && (
        <EditMaterialDialog
          material={editingMaterial}
          open={!!editingMaterial}
          onOpenChange={(open) => !open && setEditingMaterial(null)}
          onSave={(data) => {
            updateMaterial(editingMaterial.id, data);
            toast.success('Material atualizado com sucesso!');
            setEditingMaterial(null);
          }}
        />
      )}

      {/* Delete Confirmation */}
      <AlertDialog open={!!deletingMaterial} onOpenChange={(open) => !open && setDeletingMaterial(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Eliminar material?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta ação não pode ser revertida. O material "{deletingMaterial?.title}" será eliminado permanentemente.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Eliminar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
