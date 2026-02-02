import { Link, useParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { formatMaterialType, isPublicMaterialType } from '@/utils/formatters';
import { usePublicMaterials } from '@/hooks/usePublicMaterials';
import { ProtectedImage } from '@/components/ui/ProtectedImage';
import { Skeleton } from '@/components/ui/skeleton';
import { useEffect, useState } from 'react';

const fallbackImage =
  'https://images.unsplash.com/photo-1497633762265-9d179a990aa6?w=800&h=450&fit=crop';

export default function PublicMaterial() {
  const { materialId } = useParams<{ materialId: string }>();
  const { materials, isLoading, error } = usePublicMaterials();
  const [showSkeleton, setShowSkeleton] = useState(true);

  useEffect(() => {
    if (!isLoading) {
      const timeout = window.setTimeout(() => setShowSkeleton(false), 1200);
      return () => window.clearTimeout(timeout);
    }
    setShowSkeleton(true);
    return undefined;
  }, [isLoading]);
  const material = materials.find((m) => m.id === materialId);
  const isPublic = material ? isPublicMaterialType(material.type) : false;

  if (showSkeleton) {
    return (
      <div className="min-h-screen bg-background">
        <header className="border-b border-border bg-background/80 backdrop-blur">
          <div className="page-container h-16 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Skeleton className="h-9 w-9 rounded-md" />
              <Skeleton className="h-4 w-24" />
            </div>
            <Skeleton className="h-9 w-20" />
          </div>
        </header>
        <main className="page-container py-10">
          <div className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr] items-start">
            <div className="space-y-4">
              <Skeleton className="h-6 w-28" />
              <Skeleton className="h-10 w-3/4" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-5/6" />
            </div>
            <Skeleton className="aspect-[4/3] w-full rounded-2xl" />
          </div>
        </main>
      </div>
    );
  }

  if (error || !material || !isPublic) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center px-6">
        <div className="max-w-lg text-center space-y-4">
          <h1 className="text-2xl font-semibold text-foreground">
            Material indisponível publicamente
          </h1>
          <p className="text-muted-foreground">
            Este conteúdo é exclusivo da instituição ou não foi encontrado.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Button asChild variant="outline">
              <Link to="/">Voltar à home</Link>
            </Button>
            <Button asChild>
              <Link to="/login">Entrar na plataforma</Link>
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-background/80 backdrop-blur">
        <div className="page-container h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-3">
            <img src="/cead_logo.png" alt="CEAD" className="w-9 h-9 object-contain" />
            <span className="text-sm font-semibold text-foreground">CEAD/UP</span>
          </Link>
          <Button asChild variant="outline">
            <Link to="/login">Entrar</Link>
          </Button>
        </div>
      </header>

      <main className="page-container py-10">
        <div className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr] items-start">
          <div className="space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700">
              {formatMaterialType(material.type)}
            </div>
            <h1 className="text-3xl sm:text-4xl font-semibold text-foreground">
              {material.title}
            </h1>
            <p className="text-muted-foreground">
              {material.description ?? 'Descrição não disponível.'}
            </p>

            <div className="grid gap-4 sm:grid-cols-3 text-sm text-muted-foreground">
              <div>
                <p className="font-medium text-foreground">Curso</p>
                <p>{material.course}</p>
              </div>
              <div>
                <p className="font-medium text-foreground">Ano</p>
                <p>{material.year ?? '—'}</p>
              </div>
              <div>
                <p className="font-medium text-foreground">Páginas</p>
                <p>{material.pageCount ?? '—'}</p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <Button asChild>
                <Link to={`/materials/${material.id}/read`}>Ler material</Link>
              </Button>
              <Button asChild variant="outline">
                <Link to="/">Voltar à home</Link>
              </Button>
            </div>
          </div>

          <div className="rounded-2xl border border-border bg-muted overflow-hidden shadow-lg">
            <ProtectedImage
              src={material.imageUrl || fallbackImage}
              alt={material.title}
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </main>
    </div>
  );
}
