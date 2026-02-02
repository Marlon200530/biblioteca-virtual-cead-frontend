import { useMemo, useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { SlidersHorizontal } from "lucide-react";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  ChartLegend,
  ChartLegendContent,
} from "@/components/ui/chart";
import { Bar, BarChart, CartesianGrid, Pie, PieChart, XAxis, YAxis, Cell } from "recharts";

import { useAuth } from "@/hooks/useAuth";
import { useFavorites } from "@/hooks/useFavorites";
import { useAppContext } from "@/components/layout/AppShell";
import { FilterState, Material } from "@/types";

import { SectionHeader } from "@/components/library/SectionHeader";
import { MaterialGrid } from "@/components/library/MaterialGrid";
import { ReadingStats } from "@/components/library/ReadingStats";
import { UploadMaterialDialog } from "@/components/admin/UploadMaterialDialog";
import { api } from "@/lib/api";
import { formatMaterialType, normalizeText } from "@/utils/formatters";
import { resolveMaterialCoverUrl, resolveMaterialPdfUrl } from "@/lib/urls";
import { useMeta } from "@/hooks/useMeta";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

const defaultFilters: FilterState = {
  course: "all",
  year: "all",
  semester: "all",
  type: "all",
  sortBy: "recent",
};

type NormalizedMaterial = Partial<Material> & {
  id?: string;
  title?: string;
  titulo?: string;
  description?: string;
  descricao?: string;
  type?: string;
  tipo?: string;
  kind?: string;
  visibility?: string;
  materialType?: string;
  material_type?: string;
  course?: string;
  curso?: string;
  year?: number;
  ano?: number;
  semester?: number;
  semestre?: number;
  author?: string;
  autor?: string;
  publicationYear?: number;
  ano_publicacao?: number;
  createdAt?: string;
  created_at?: string;
  updatedAt?: string;
  updated_at?: string;
  capa_path?: string;
  pdf_path?: string;
  status?: string;
  estado?: string;
};

function normalizeMaterial(item: NormalizedMaterial): Material | null {
  const rawType = (item.type ?? item.tipo ?? "").toString().toUpperCase();
  const kind = (item.kind ?? (rawType === "MODULO" ? "MODULO" : "PUBLICACAO"))
    .toString()
    .toUpperCase() as Material["kind"];
  const materialType = (item.materialType ??
    item.material_type ??
    (kind === "PUBLICACAO" ? rawType : undefined))
    ?.toString()
    .toUpperCase() as Material["materialType"];
  const status = (item.status ?? item.estado ?? "ATIVO").toString().toUpperCase() as Material["status"];
  const visibility = (item.visibility ?? "PRIVADO").toString().toUpperCase() as Material["visibility"];
  const type = (kind === "MODULO" ? "MODULO" : materialType ?? rawType) as Material["type"];

  const title = item.title ?? item.titulo;
  if (!item.id || !title) return null;

  return {
    id: item.id,
    title,
    kind,
    materialType,
    type,
    visibility,
    status,
    course: item.course ?? item.curso ?? "—",
    year: item.year ?? item.ano,
    semester: item.semester ?? item.semestre,
    author: item.author ?? item.autor,
    publicationYear: item.publicationYear ?? item.ano_publicacao,
    imageUrl: item.imageUrl ?? resolveMaterialCoverUrl(item.id),
    pdfUrl: item.pdfUrl ?? resolveMaterialPdfUrl(item.id),
    createdAt: item.createdAt ?? item.created_at ?? new Date().toISOString().split("T")[0],
    isFavorite: item.isFavorite ?? false,
    description: item.description ?? item.descricao,
    pageCount: item.pageCount,
  };
}

export default function Dashboard() {
  const navigate = useNavigate();
  const { user, isAdmin, isContentManager } = useAuth();
  const isStaff = isAdmin || isContentManager;
  const { isFavorite, toggleFavorite } = useFavorites();
  const { years, semesters, academic } = useMeta();

  const {
    getProgress,
    getCompletedCount,
    getInProgressCount,
    getTotalReadingTime,
    getActiveMaterials,
    getRecentlyRead,
    addMaterial,
  } = useAppContext();

  const [filters, setFilters] = useState<FilterState>(defaultFilters);
  const [search, setSearch] = useState("");
  const [isAdminLoading, setIsAdminLoading] = useState(true);
  const [isUserLoading, setIsUserLoading] = useState(true);
  const [userStats, setUserStats] = useState<{
    total: number;
    active: number;
    inactive: number;
    admins: number;
    managers: number;
    users: number;
  } | null>(null);
  const [courseModules, setCourseModules] = useState<Material[]>([]);
  const [isCourseModulesLoading, setIsCourseModulesLoading] = useState(true);
  const [adminCoursesCount, setAdminCoursesCount] = useState(0);

  useEffect(() => {
    if (isStaff) {
      const timeout = window.setTimeout(() => setIsAdminLoading(false), 1200);
      return () => window.clearTimeout(timeout);
    }
    setIsAdminLoading(false);
    return undefined;
  }, [isStaff]);

  useEffect(() => {
    if (!isStaff) {
      const timeout = window.setTimeout(() => setIsUserLoading(false), 1200);
      return () => window.clearTimeout(timeout);
    }
    setIsUserLoading(false);
    return undefined;
  }, [isStaff]);

  useEffect(() => {
    if (!isStaff) return;
    let cancelled = false;
    api.users
      .stats()
      .then((data) => {
        if (!cancelled) setUserStats(data);
      })
      .catch(() => {
        if (!cancelled) setUserStats(null);
      });
    return () => {
      cancelled = true;
    };
  }, [isStaff]);

  useEffect(() => {
    if (!isStaff) return;
    let cancelled = false;
    api.courses
      .list()
      .then((list) => {
        if (!cancelled) setAdminCoursesCount(list.length);
      })
      .catch(() => {
        if (!cancelled) setAdminCoursesCount(0);
      });
    return () => {
      cancelled = true;
    };
  }, [isStaff]);

  useEffect(() => {
    let cancelled = false;
    async function loadCourseModules() {
      if (!user?.curso || !user?.ano) {
        setCourseModules([]);
        setIsCourseModulesLoading(false);
        return;
      }
      try {
        const response = await api.materials.myCourseModules();
        const list = Array.isArray(response)
          ? response
          : response.materials ?? response.data ?? [];
        const normalized = list
          .map((item) => normalizeMaterial(item as NormalizedMaterial))
          .filter((item): item is Material => Boolean(item));

        if (!cancelled) setCourseModules(normalized);
      } catch {
        if (!cancelled) setCourseModules([]);
      } finally {
        if (!cancelled) setIsCourseModulesLoading(false);
      }
    }

    loadCourseModules();
    return () => {
      cancelled = true;
    };
  }, [user?.curso, user?.ano]);

  const allMaterialsRaw = getActiveMaterials();
  const allMaterials = useMemo(
    () =>
      allMaterialsRaw
        .map((item) => normalizeMaterial(item as NormalizedMaterial))
        .filter((item): item is Material => Boolean(item)),
    [allMaterialsRaw]
  );

  // Loading flags will be wired to real async data when available.

  const filteredMaterials = useMemo(() => {
    const s = normalizeText(search.trim());

    return allMaterials
      .filter((m) => {
        if (filters.course !== "all" && m.course !== filters.course) return false;
        if (filters.year !== "all" && String(m.year ?? "") !== filters.year) return false;
        if (filters.semester !== "all" && String(m.semester ?? "") !== filters.semester) return false;
        if (filters.type !== "all" && m.type !== filters.type) return false;
        if (
          s &&
          !(
            normalizeText(String(m.title ?? "")).includes(s) ||
            normalizeText(String(m.course ?? "")).includes(s) ||
            (m.description ? normalizeText(m.description).includes(s) : false)
          )
        )
          return false;
        return true;
      })
      .sort((a, b) => {
        switch (filters.sortBy) {
          case "az":
            return a.title.localeCompare(b.title);
          case "za":
            return b.title.localeCompare(a.title);
          case "oldest":
            return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
          default:
            return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        }
      });
  }, [allMaterials, filters, search]);

  const handleFilterChange = (key: keyof FilterState, value: string) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };
  const handleClearFilters = () =>
    setFilters(
      isStaff
        ? defaultFilters
        : {
            ...defaultFilters,
            course: user?.curso ?? "all",
            year: user?.ano ? String(user.ano) : "all",
            semester: academic.data.currentSemester
              ? String(academic.data.currentSemester)
              : user?.semestre
                ? String(user.semestre)
                : "all",
          }
    );

  // USER view
  const courseMaterials = useMemo(() => courseModules, [courseModules]);

  const filteredCourseMaterials = useMemo(() => {
    const s = normalizeText(search.trim());

    return courseMaterials
      .filter((m) => {
        if (filters.year !== "all" && String(m.year ?? "") !== filters.year) return false;
        if (filters.semester !== "all" && String(m.semester ?? "") !== filters.semester) return false;
        if (filters.type !== "all" && m.type !== filters.type) return false;
        if (
          s &&
          !(
            normalizeText(String(m.title ?? "")).includes(s) ||
            normalizeText(String(m.course ?? "")).includes(s) ||
            (m.description ? normalizeText(m.description).includes(s) : false)
          )
        )
          return false;
        return true;
      })
      .sort((a, b) => {
        switch (filters.sortBy) {
          case "az":
            return a.title.localeCompare(b.title);
          case "za":
            return b.title.localeCompare(a.title);
          case "oldest":
            return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
          default:
            return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        }
      });
  }, [courseMaterials, filters.year, filters.semester, filters.type, filters.sortBy, search]);

  const recentMaterials = useMemo(() => {
    const recentProgress = getRecentlyRead(8);
    return recentProgress
      .map((p) => allMaterials.find((m) => m.id === p.materialId))
      .filter((m): m is Material => Boolean(m));
  }, [allMaterials, getRecentlyRead]);
  const [courseVisibleCount, setCourseVisibleCount] = useState(8);
  const hasCourseFilters =
    search.trim().length > 0 ||
    filters.year !== "all" ||
    filters.semester !== "all" ||
    filters.type !== "all";

  const hasActiveFilters =
    filters.year !== "all" ||
    filters.semester !== "all" ||
    filters.type !== "all" ||
    filters.sortBy !== "recent";

  const filtersPanel = (
    <div className="space-y-5">
      <div className="lg:hidden">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Ordenar</p>
        <Select value={filters.sortBy} onValueChange={(v) => handleFilterChange("sortBy", v)}>
          <SelectTrigger className="mt-2 w-full bg-card">
            <SelectValue placeholder="Ordenar" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="recent">Mais recentes</SelectItem>
            <SelectItem value="oldest">Mais antigos</SelectItem>
            <SelectItem value="az">A–Z</SelectItem>
            <SelectItem value="za">Z–A</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Curso</p>
        <Input
          value={user?.curso ?? "—"}
          disabled
          className="mt-2 w-full bg-card"
        />
      </div>
      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Ano</p>
        <Select value={filters.year} onValueChange={(v) => handleFilterChange("year", v)}>
          <SelectTrigger className="mt-2 w-full bg-card">
            <SelectValue placeholder="Ano" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos os anos</SelectItem>
            {years.data.map((year) => (
              <SelectItem key={year} value={String(year)}>
                {year}º Ano
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Semestre</p>
        <Select value={filters.semester} onValueChange={(v) => handleFilterChange("semester", v)}>
          <SelectTrigger className="mt-2 w-full bg-card">
            <SelectValue placeholder="Semestre" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos os semestres</SelectItem>
            {semesters.data.map((semester) => (
              <SelectItem key={semester} value={String(semester)}>
                {semester}º Semestre
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Tipo</p>
        <Select value={filters.type} onValueChange={(v) => handleFilterChange("type", v)}>
          <SelectTrigger className="mt-2 w-full bg-card">
            <SelectValue placeholder="Tipo" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos</SelectItem>
            <SelectItem value="MODULO">Módulos</SelectItem>
            <SelectItem value="LIVRO">{formatMaterialType("LIVRO")}</SelectItem>
            <SelectItem value="ARTIGO_CIENTIFICO">{formatMaterialType("ARTIGO_CIENTIFICO")}</SelectItem>
            <SelectItem value="ARTIGO_REVISTA">{formatMaterialType("ARTIGO_REVISTA")}</SelectItem>
            <SelectItem value="MANUAL">{formatMaterialType("MANUAL")}</SelectItem>
            <SelectItem value="TEMA_TRANSVERSAL">{formatMaterialType("TEMA_TRANSVERSAL")}</SelectItem>
            <SelectItem value="APOSTILA">{formatMaterialType("APOSTILA")}</SelectItem>
            <SelectItem value="RELATORIO_TECNICO">{formatMaterialType("RELATORIO_TECNICO")}</SelectItem>
            <SelectItem value="TESE">{formatMaterialType("TESE")}</SelectItem>
            <SelectItem value="DISSERTACAO">{formatMaterialType("DISSERTACAO")}</SelectItem>
            <SelectItem value="OUTROS">{formatMaterialType("OUTROS")}</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="pt-2">
        <Button
          variant="ghost"
          size="sm"
          onClick={handleClearFilters}
          disabled={!hasActiveFilters}
          className="w-full justify-start text-muted-foreground hover:text-foreground"
        >
          Limpar filtros
        </Button>
      </div>
    </div>
  );

  useEffect(() => {
    if (isStaff) return;
    if (!user?.curso) return;
    setFilters((prev) => {
      const next = { ...prev };
      if (prev.course === "all" && user.curso) next.course = user.curso;
      if (prev.year === "all" && user.ano) next.year = String(user.ano);
      if (prev.semester === "all") {
        if (academic.data.currentSemester) {
          next.semester = String(academic.data.currentSemester);
        } else if (user.semestre) {
          next.semester = String(user.semestre);
        }
      }
      return next;
    });
  }, [isStaff, user?.curso, user?.ano, user?.semestre, academic.data.currentSemester]);

  // ADMIN KPIs (sem "pendentes")
  const adminKpis = useMemo(() => {
    const statusUpper = (s?: string) => String(s ?? "ATIVO").toUpperCase();
    const typeUpper = (t?: string) => String(t ?? "").toUpperCase();

    const publicCount = allMaterials.filter((m) => typeUpper(m.type) !== "MODULO").length;

    return {
      total: allMaterials.length,
      active: allMaterials.filter((m) => statusUpper(m.status) === "ATIVO").length,
      inactive: allMaterials.filter((m) => statusUpper(m.status) !== "ATIVO").length,
      modules: allMaterials.filter((m) => typeUpper(m.type) === "MODULO").length,
      publicResources: publicCount,
      courses: adminCoursesCount,
      users: userStats?.total ?? 0,
    };
  }, [allMaterials, userStats?.total, adminCoursesCount]);

  const statusData = useMemo(
    () => [
      { key: "active", label: "Ativos", value: adminKpis.active },
      { key: "archived", label: "Inativos", value: adminKpis.inactive },
    ],
    [adminKpis.active, adminKpis.inactive]
  );

  const typeData = useMemo(
    () => [
      { key: "modules", label: "Módulos", value: adminKpis.modules },
      { key: "livro", label: "Livros", value: allMaterials.filter((m) => String(m.type).toUpperCase() === "LIVRO").length },
      { key: "manual", label: "Manuais", value: allMaterials.filter((m) => String(m.type).toUpperCase() === "MANUAL").length },
      { key: "apostila", label: "Apostilas", value: allMaterials.filter((m) => String(m.type).toUpperCase() === "APOSTILA").length },
      { key: "artigo", label: "Artigos", value: allMaterials.filter((m) => ["ARTIGO_CIENTIFICO", "ARTIGO_REVISTA"].includes(String(m.type).toUpperCase())).length },
    ],
    [adminKpis.modules, allMaterials]
  );

  const statusConfig = {
    active: { label: "Ativos", color: "hsl(var(--primary))" },
    archived: { label: "Inativos", color: "hsl(var(--muted-foreground))" },
  };

  const typeConfig = {
    modules: { label: "Módulos", color: "hsl(var(--primary))" },
    livro: { label: "Livros", color: "hsl(var(--chart-1, var(--primary)))" },
    manual: { label: "Manuais", color: "hsl(var(--chart-2, var(--accent-foreground)))" },
    apostila: { label: "Apostilas", color: "hsl(var(--chart-3, var(--muted-foreground)))" },
    artigo: { label: "Artigos", color: "hsl(var(--chart-4, var(--secondary-foreground)))" },
  };

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-foreground">
            {isStaff ? "Painel de Administração" : `Olá, ${user?.nome}!`}
          </h1>

          <p className="text-sm sm:text-base text-muted-foreground mt-1">
            {isStaff ? "Gere materiais e publicações." : `${user?.curso ?? "—"} • ${user?.ano ?? "—"}º Ano`}
          </p>
        </div>

        {isStaff && (
          <div className="w-full md:w-auto">
            <UploadMaterialDialog onUpload={addMaterial} />
          </div>
        )}
      </div>

      {/* USER DASHBOARD */}
      {!isStaff && (
        <>
          {isUserLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={`stat-skeleton-${i}`} className="rounded-lg border bg-background p-5">
                  <Skeleton className="h-3 w-24 mb-3" />
                  <Skeleton className="h-8 w-20" />
                </div>
              ))}
            </div>
          ) : (
            <ReadingStats
              completedCount={getCompletedCount()}
              inProgressCount={getInProgressCount()}
              totalReadingMinutes={getTotalReadingTime()}
            />
          )}

          <section className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <SectionHeader title="Módulos do Seu Curso" />
              <Button
                variant="outline"
                size="sm"
                className="w-full sm:w-auto"
                onClick={() => navigate("/app/modules")}
              >
                Ver todos os módulos
              </Button>
            </div>
            <div className="grid gap-6 lg:grid-cols-[260px_minmax(0,1fr)]">
              <aside className="hidden lg:block">
                <div className="rounded-xl border bg-card/60 p-5 shadow-sm">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-semibold text-foreground">Filtros</h2>
                    {hasActiveFilters && (
                      <span className="text-xs text-muted-foreground">Ativos</span>
                    )}
                  </div>
                  <div className="mt-5">
                    {isUserLoading ? (
                      <div className="space-y-3">
                        <Skeleton className="h-9 w-full" />
                        <Skeleton className="h-9 w-full" />
                        <Skeleton className="h-9 w-full" />
                        <Skeleton className="h-9 w-full" />
                      </div>
                    ) : (
                      filtersPanel
                    )}
                  </div>
                </div>
              </aside>

              <div className="space-y-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  {isUserLoading ? (
                    <Skeleton className="h-10 w-full sm:max-w-md" />
                  ) : (
                    <Input
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Pesquisar no acervo..."
                      className="w-full sm:max-w-md"
                    />
                  )}
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="hidden sm:block">
                      <Select
                        value={filters.sortBy}
                        onValueChange={(v) => handleFilterChange("sortBy", v)}
                        disabled={isUserLoading}
                      >
                        <SelectTrigger className="w-[170px] bg-card">
                          <SelectValue placeholder="Ordenar" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="recent">Mais recentes</SelectItem>
                          <SelectItem value="oldest">Mais antigos</SelectItem>
                          <SelectItem value="az">A–Z</SelectItem>
                          <SelectItem value="za">Z–A</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <Sheet>
                      <SheetTrigger asChild>
                        <Button variant="outline" className="lg:hidden" disabled={isUserLoading}>
                          <SlidersHorizontal className="mr-2 h-4 w-4" />
                          Filtros
                        </Button>
                      </SheetTrigger>
                      <SheetContent side="left" className="w-[85vw] max-w-sm">
                        <SheetHeader>
                          <SheetTitle>Filtros</SheetTitle>
                        </SheetHeader>
                        <div className="mt-6">{filtersPanel}</div>
                      </SheetContent>
                    </Sheet>
                  </div>
                </div>

                <MaterialGrid
                  materials={filteredCourseMaterials.slice(
                    0,
                    hasCourseFilters ? filteredCourseMaterials.length : courseVisibleCount
                  )}
                  isLoading={isUserLoading || isCourseModulesLoading}
                  error={null}
                  isFavorite={isFavorite}
                  onToggleFavorite={toggleFavorite}
                  onRetry={() => {}}
                  getProgress={getProgress}
                />
                {!hasCourseFilters && filteredCourseMaterials.length > courseVisibleCount && (
                  <div className="flex justify-center">
                    <Button
                      variant="outline"
                      onClick={() => setCourseVisibleCount((c) => c + 8)}
                    >
                      Carregar mais
                    </Button>
                  </div>
                )}
              </div>
            </div>
          </section>

          <section>
            <SectionHeader title="Recentes" linkTo="/app/search?recent=1" linkLabel="Ver todos" />
            <MaterialGrid
              materials={recentMaterials}
              isLoading={isUserLoading}
              error={null}
              isFavorite={isFavorite}
              onToggleFavorite={toggleFavorite}
              onRetry={() => {}}
              getProgress={getProgress}
            />
          </section>
        </>
      )}

      {/* ADMIN DASHBOARD */}
      {isStaff && (
        <>
          {/* KPI cards */}
          <div className="grid grid-cols-2 md:grid-cols-7 gap-3">
            {isAdminLoading ? (
              Array.from({ length: 7 }).map((_, i) => (
                <div key={`kpi-skeleton-${i}`} className="rounded-lg border bg-background p-4">
                  <Skeleton className="h-3 w-20 mb-3" />
                  <Skeleton className="h-7 w-16" />
                </div>
              ))
            ) : (
              <>
                <div className="rounded-lg border bg-background p-4">
                  <p className="text-xs text-muted-foreground">Materiais</p>
                  <p className="text-2xl font-semibold">{adminKpis.total}</p>
                </div>
                <div className="rounded-lg border bg-background p-4">
                  <p className="text-xs text-muted-foreground">Ativos</p>
                  <p className="text-2xl font-semibold">{adminKpis.active}</p>
                </div>
                <div className="rounded-lg border bg-background p-4">
                  <p className="text-xs text-muted-foreground">Inativos</p>
                  <p className="text-2xl font-semibold">{adminKpis.inactive}</p>
                </div>
                <div className="rounded-lg border bg-background p-4">
                  <p className="text-xs text-muted-foreground">Módulos</p>
                  <p className="text-2xl font-semibold">{adminKpis.modules}</p>
                </div>
                <div className="rounded-lg border bg-background p-4">
                  <p className="text-xs text-muted-foreground">Recursos públicos</p>
                  <p className="text-2xl font-semibold">{adminKpis.publicResources}</p>
                </div>
                <div className="rounded-lg border bg-background p-4">
                  <p className="text-xs text-muted-foreground">Cursos</p>
                  <p className="text-2xl font-semibold">{adminKpis.courses}</p>
                </div>
                <div className="rounded-lg border bg-background p-4">
                  <p className="text-xs text-muted-foreground">Utilizadores</p>
                  <p className="text-2xl font-semibold">{adminKpis.users}</p>
                </div>
              </>
            )}
          </div>

          {/* Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="rounded-lg border bg-background p-4">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <p className="text-sm font-semibold text-foreground">Estado dos materiais</p>
                  <p className="text-xs text-muted-foreground">Ativos vs. arquivados</p>
                </div>
              </div>
              {isAdminLoading ? (
                <Skeleton className="h-56 sm:h-64 w-full" />
              ) : (
                <ChartContainer config={statusConfig} className="h-56 sm:h-64 w-full">
                  <PieChart>
                    <ChartTooltip content={<ChartTooltipContent nameKey="label" />} />
                    <Pie data={statusData} dataKey="value" nameKey="label">
                      {statusData.map((entry) => (
                        <Cell key={entry.key} fill={`var(--color-${entry.key})`} />
                      ))}
                    </Pie>
                    <ChartLegend content={<ChartLegendContent nameKey="label" />} />
                  </PieChart>
                </ChartContainer>
              )}
            </div>

            <div className="rounded-lg border bg-background p-4">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <p className="text-sm font-semibold text-foreground">Tipos de materiais</p>
                  <p className="text-xs text-muted-foreground">Distribuição por tipo</p>
                </div>
              </div>
              {isAdminLoading ? (
                <Skeleton className="h-56 sm:h-64 w-full" />
              ) : (
                <ChartContainer config={typeConfig} className="h-56 sm:h-64 w-full">
                  <BarChart data={typeData}>
                    <CartesianGrid vertical={false} />
                    <XAxis dataKey="label" tickLine={false} axisLine={false} />
                    <YAxis tickLine={false} axisLine={false} />
                    <ChartTooltip content={<ChartTooltipContent nameKey="label" />} />
                    <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                      {typeData.map((entry) => (
                        <Cell key={entry.key} fill={`var(--color-${entry.key})`} />
                      ))}
                    </Bar>
                    <ChartLegend content={<ChartLegendContent nameKey="label" />} />
                  </BarChart>
                </ChartContainer>
              )}
            </div>
          </div>

          <section className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <SectionHeader title="Gestão de Materiais" />
              <Button variant="outline" className="w-full sm:w-auto" onClick={() => navigate("/app/admin/users")}>
                Ir para Gestão
              </Button>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
