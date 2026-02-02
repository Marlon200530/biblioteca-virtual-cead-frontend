import { useMemo, useState, useRef, useCallback, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { formatMaterialType } from '@/utils/formatters';
import { MaterialType } from '@/types';
import { MaterialCard } from '@/components/library/MaterialCard';
import { MaterialGridSkeleton } from '@/components/library/MaterialCardSkeleton';
import { usePublicMaterials } from '@/hooks/usePublicMaterials';
import { FixedSizeGrid as Grid } from 'react-window';

const fallbackImage =
  'https://images.unsplash.com/photo-1497633762265-9d179a990aa6?w=800&h=450&fit=crop';

export default function PublicMaterials() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | MaterialType>('all');
  const [courseFilter, setCourseFilter] = useState<'all' | string>('all');
  const containerRef = useRef<HTMLDivElement | null>(null);
  const measureRef = useRef<HTMLDivElement | null>(null);
  const [gridColumns, setGridColumns] = useState(3);
  const [rowHeight, setRowHeight] = useState(360);
  const [gridHeight, setGridHeight] = useState(640);

  const { materials: publicMaterials, courses, isLoading, error } = usePublicMaterials();
  const [showSkeleton, setShowSkeleton] = useState(true);

  useEffect(() => {
    if (!isLoading) {
      const timeout = window.setTimeout(() => setShowSkeleton(false), 1200);
      return () => window.clearTimeout(timeout);
    }
    setShowSkeleton(true);
    return undefined;
  }, [isLoading]);

  const filteredMaterials = useMemo(() => {
    const s = search.trim().toLowerCase();
    return publicMaterials.filter((m) => {
      if (typeFilter !== 'all' && m.type !== typeFilter) return false;
      if (courseFilter !== 'all' && m.course !== courseFilter) return false;
      if (s && !String(m.title ?? '').toLowerCase().includes(s)) return false;
      return true;
    });
  }, [publicMaterials, search, typeFilter, courseFilter]);
  const updateLayout = useCallback(() => {
    if (!containerRef.current) return;
    const width = containerRef.current.clientWidth;
    const columns = width >= 1024 ? 3 : width >= 640 ? 2 : 1;
    setGridColumns(columns);

    if (measureRef.current) {
      const measured = measureRef.current.offsetHeight;
      if (measured > 0) setRowHeight(measured);
    }

    const nextHeight = Math.max(520, Math.floor(window.innerHeight * 0.7));
    setGridHeight(nextHeight);
  }, []);

  useEffect(() => {
    updateLayout();
    window.addEventListener('resize', updateLayout);
    return () => window.removeEventListener('resize', updateLayout);
  }, [updateLayout]);

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-background/80 backdrop-blur">
        <div className="page-container h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-3">
            <img src="/cead_logo.png" alt="CEAD" className="w-9 h-9 object-contain" />
            <span className="text-sm font-semibold text-foreground">CEAD/UP</span>
          </Link>
          <div className="flex items-center gap-2">
            <Button asChild variant="ghost" className="hidden sm:inline-flex">
              <Link to="/">Home</Link>
            </Button>
            <Button asChild variant="outline">
              <Link to="/login">Entrar</Link>
            </Button>
          </div>
        </div>
      </header>

      <main className="page-container py-10">
        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6 mb-10">
          <div>
            <p className="text-sm text-emerald-600 font-medium">Acesso público</p>
            <h1 className="text-3xl sm:text-4xl font-semibold text-foreground">
              Materiais públicos
            </h1>
            <p className="text-muted-foreground mt-2 max-w-2xl">
              Livros, manuais, apostilas e artigos disponíveis para a comunidade académica.
            </p>
          </div>
          <Button asChild>
            <Link to="/login">Entrar na plataforma</Link>
          </Button>
        </div>

        <div className="rounded-2xl border border-border bg-card p-4 sm:p-5 mb-8">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr_auto] items-center">
            {isLoading ? (
              <Skeleton className="h-10 w-full" />
            ) : (
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Pesquisar por título..."
                className="h-10"
              />
            )}

            <Select value={typeFilter} onValueChange={(v) => setTypeFilter(v as typeof typeFilter)}>
              <SelectTrigger className="h-10">
                <SelectValue placeholder="Tipo" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos os tipos</SelectItem>
                <SelectItem value="LIVRO">{formatMaterialType('LIVRO')}</SelectItem>
                <SelectItem value="ARTIGO_CIENTIFICO">{formatMaterialType('ARTIGO_CIENTIFICO')}</SelectItem>
                <SelectItem value="ARTIGO_REVISTA">{formatMaterialType('ARTIGO_REVISTA')}</SelectItem>
                <SelectItem value="MANUAL">{formatMaterialType('MANUAL')}</SelectItem>
                <SelectItem value="APOSTILA">{formatMaterialType('APOSTILA')}</SelectItem>
                <SelectItem value="RELATORIO_TECNICO">{formatMaterialType('RELATORIO_TECNICO')}</SelectItem>
                <SelectItem value="TESE">{formatMaterialType('TESE')}</SelectItem>
                <SelectItem value="DISSERTACAO">{formatMaterialType('DISSERTACAO')}</SelectItem>
                <SelectItem value="OUTROS">{formatMaterialType('OUTROS')}</SelectItem>
              </SelectContent>
            </Select>

            <Select value={courseFilter} onValueChange={setCourseFilter}>
              <SelectTrigger className="h-10">
                <SelectValue placeholder="Curso" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos os cursos</SelectItem>
                {courses.map((course) => (
                  <SelectItem key={course} value={course}>
                    {course}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Button
              variant="outline"
              className="h-10"
              onClick={() => {
                setSearch('');
                setTypeFilter('all');
                setCourseFilter('all');
              }}
            >
              Limpar filtros
            </Button>
          </div>
        </div>

        {showSkeleton ? (
          <MaterialGridSkeleton count={9} />
        ) : error ? (
          <div className="rounded-2xl border border-border bg-muted/30 p-10 text-center text-muted-foreground">
            {error}
          </div>
        ) : filteredMaterials.length === 0 ? (
          <div className="rounded-2xl border border-border bg-muted/30 p-10 text-center text-muted-foreground">
            Nenhum material público disponível no momento.
          </div>
        ) : (
          <div ref={containerRef} className="relative">
            <div className="absolute -z-10 invisible pointer-events-none w-full">
              <div ref={measureRef}>
                {filteredMaterials[0] && (
                  <MaterialCard
                    material={{
                      ...filteredMaterials[0],
                      imageUrl: filteredMaterials[0].imageUrl || fallbackImage,
                    }}
                    onRead={() => {}}
                    showYear={false}
                  />
                )}
              </div>
            </div>

            {filteredMaterials.length <= 24 ? (
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {filteredMaterials.map((material) => (
                  <MaterialCard
                    key={material.id}
                    material={{
                      ...material,
                      imageUrl: material.imageUrl || fallbackImage,
                    }}
                    onRead={(id) => navigate(`/materials/${id}/read`)}
                    showYear={false}
                  />
                ))}
              </div>
            ) : (
              <div className="rounded-2xl border border-border overflow-hidden bg-background">
                <Grid
                  columnCount={gridColumns}
                  columnWidth={
                    containerRef.current
                      ? (containerRef.current.clientWidth - 24 * (gridColumns - 1)) / gridColumns
                      : 320
                  }
                  height={gridHeight}
                  rowCount={Math.ceil(filteredMaterials.length / gridColumns)}
                  rowHeight={rowHeight + 24}
                  width={containerRef.current ? containerRef.current.clientWidth : 960}
                >
                  {({ columnIndex, rowIndex, style }) => {
                    const index = rowIndex * gridColumns + columnIndex;
                    if (index >= filteredMaterials.length) return null;
                    const material = filteredMaterials[index];
                    const gapStyle = {
                      ...style,
                      left: (style.left as number) + columnIndex * 24,
                      top: (style.top as number) + rowIndex * 24,
                      width: (style.width as number) - 24,
                      height: (style.height as number) - 24,
                    };
                    return (
                      <div style={gapStyle}>
                        <MaterialCard
                          material={{
                            ...material,
                            imageUrl: material.imageUrl || fallbackImage,
                          }}
                          onRead={(id) => navigate(`/materials/${id}/read`)}
                          showYear={false}
                        />
                      </div>
                    );
                  }}
                </Grid>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
