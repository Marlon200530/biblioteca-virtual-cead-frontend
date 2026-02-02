import { useMemo, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Material } from "@/types";
import { formatMaterialType } from "@/utils/formatters";
import { Eye, Pencil, Trash2, Archive, ArchiveRestore } from "lucide-react";

export default function AdminMaterialsTable({
  materials,
  onPreview,
  onEdit,
  onToggleStatus,
  onRemove,
  isLoading = false,
}: {
  materials: Array<Material & { curso?: string; ano?: number; estado?: string; tipo?: string }>;
  onPreview: (id: string) => void;
  onEdit?: (id: string) => void;
  onToggleStatus?: (id: string) => void;
  onRemove?: (id: string) => void;
  isLoading?: boolean;
}) {
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // filtro interno por título (opcional — complementa o filtro global)
  const rows = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return materials;
    return materials.filter((m) => String(m.title ?? "").toLowerCase().includes(s));
  }, [materials, q]);

  const total = rows.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  // se mudar pageSize ou pesquisa, garante page válida
  useMemo(() => {
    if (page > totalPages) setPage(totalPages);
    if (page < 1) setPage(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [totalPages]);

  const start = (page - 1) * pageSize;
  const paged = rows.slice(start, start + pageSize);

  const canPrev = page > 1;
  const canNext = page < totalPages;

  if (isLoading) {
    return (
      <div className="rounded-lg border bg-background overflow-hidden" aria-busy="true">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Título</TableHead>
              <TableHead className="hidden md:table-cell">Tipo</TableHead>
              <TableHead className="hidden md:table-cell">Curso</TableHead>
              <TableHead className="hidden lg:table-cell">Ano</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {Array.from({ length: 6 }).map((_, i) => (
              <TableRow key={`skeleton-${i}`}>
                <TableCell colSpan={6} className="py-4">
                  <div className="flex items-center gap-4">
                    <Skeleton className="h-4 w-48" />
                    <Skeleton className="h-4 w-20 hidden md:block" />
                    <Skeleton className="h-4 w-24 hidden md:block" />
                    <Skeleton className="h-4 w-10 hidden lg:block" />
                    <Skeleton className="h-6 w-16" />
                    <Skeleton className="h-8 w-28 ml-auto" />
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    );
  }

  return (
    <div className="rounded-lg border bg-background overflow-hidden">
      {/* Top controls */}
      <div className="p-3 border-b flex flex-col md:flex-row md:items-center gap-3 md:justify-between">
        <div className="flex items-center gap-3">
          <Input
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1);
            }}
            placeholder="Pesquisar nesta tabela..."
            className="w-full md:w-[320px]"
          />
          <div className="hidden md:block text-xs text-muted-foreground">
            {total} resultado(s)
          </div>
        </div>

        <div className="flex items-center gap-2 justify-end">
          <div className="text-xs text-muted-foreground hidden sm:block">
            Linhas por página
          </div>
          <Select
            value={String(pageSize)}
            onValueChange={(v) => {
              setPageSize(Number(v));
              setPage(1);
            }}
          >
            <SelectTrigger className="w-[120px]">
              <SelectValue placeholder="10" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="5">5</SelectItem>
              <SelectItem value="10">10</SelectItem>
              <SelectItem value="20">20</SelectItem>
              <SelectItem value="50">50</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Table */}
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Título</TableHead>
            <TableHead className="hidden md:table-cell">Tipo</TableHead>
            <TableHead className="hidden md:table-cell">Curso</TableHead>
            <TableHead className="hidden lg:table-cell">Ano</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="text-right">Ações</TableHead>
          </TableRow>
        </TableHeader>

      <TableBody>
        {paged.length === 0
          ? (
              <TableRow>
                <TableCell colSpan={6} className="py-10 text-center text-muted-foreground">
                  Nenhum material encontrado.
                </TableCell>
              </TableRow>
            )
          : paged.map((m) => {
              const type = String(m.type ?? m.tipo ?? "").toUpperCase();
              const course = m.course ?? m.curso ?? "—";
              const year = m.year ?? m.ano ?? null;
              const status = String(m.status ?? m.estado ?? "ATIVO").toUpperCase();

              return (
                <TableRow key={m.id}>
                  <TableCell className="font-medium">
                    <div className="max-w-[420px] truncate">{m.title}</div>
                  </TableCell>

                  <TableCell className="hidden md:table-cell">
                    <Badge variant="secondary">{formatMaterialType(type)}</Badge>
                  </TableCell>

                  <TableCell className="hidden md:table-cell">
                    <div className="max-w-[260px] truncate">{course}</div>
                  </TableCell>

                  <TableCell className="hidden lg:table-cell">{year ?? "—"}</TableCell>

                  <TableCell>
                    <Badge variant={status === "ATIVO" ? "default" : "outline"}>
                      {status}
                    </Badge>
                  </TableCell>

                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => onPreview(m.id)}
                        title="Ver"
                      >
                        <Eye className="w-4 h-4" />
                      </Button>

                      {onEdit && (
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => onEdit(m.id)}
                          title="Editar"
                        >
                          <Pencil className="w-4 h-4" />
                        </Button>
                      )}

                      {onToggleStatus && (
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => onToggleStatus(m.id)}
                        title={status === "ATIVO" ? "Inativar" : "Reativar"}
                        >
                          {status === "ATIVO" ? (
                            <Archive className="w-4 h-4" />
                          ) : (
                            <ArchiveRestore className="w-4 h-4" />
                          )}
                        </Button>
                      )}

                      {onRemove && (
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => onRemove(m.id)}
                          title="Eliminar"
                          className="text-destructive hover:text-destructive"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
      </TableBody>
      </Table>

      {/* Pagination */}
      <div className="p-3 border-t flex items-center justify-between">
        <div className="text-xs text-muted-foreground">
          A mostrar <span className="font-medium">{total === 0 ? 0 : start + 1}</span>–{" "}
          <span className="font-medium">{Math.min(start + pageSize, total)}</span> de{" "}
          <span className="font-medium">{total}</span>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" disabled={!canPrev} onClick={() => setPage((p) => p - 1)}>
            Anterior
          </Button>

          <div className="text-xs text-muted-foreground min-w-[80px] text-center">
            {page} / {totalPages}
          </div>

          <Button variant="outline" size="sm" disabled={!canNext} onClick={() => setPage((p) => p + 1)}>
            Seguinte
          </Button>
        </div>
      </div>
    </div>
  );
}
