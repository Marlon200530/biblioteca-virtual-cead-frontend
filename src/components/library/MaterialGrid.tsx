import { memo } from 'react';
import { Material } from '@/types';
import { MaterialCard } from './MaterialCard';
import { MaterialGridSkeleton } from './MaterialCardSkeleton';
import { EmptyState } from './EmptyState';
import { ReadingProgress } from '@/hooks/useReadingProgress';

interface MaterialGridProps {
  materials: Material[];
  isLoading: boolean;
  error: string | null;
  emptyType?: 'no-results' | 'no-favorites';
  isFavorite?: (id: string) => boolean;
  onToggleFavorite?: (id: string) => void;
  onRemove?: (id: string) => void;
  removeLabel?: string;
  onRetry?: () => void;
  getProgress?: (id: string) => ReadingProgress | undefined;
}

function MaterialGridBase({
  materials,
  isLoading,
  error,
  emptyType = 'no-results',
  isFavorite,
  onToggleFavorite,
  onRemove,
  removeLabel,
  onRetry,
  getProgress,
}: MaterialGridProps) {
  if (isLoading) {
    return <MaterialGridSkeleton count={8} />;
  }

  if (error) {
    return (
      <EmptyState 
        type="error" 
        description={error}
        action={onRetry ? { label: 'Tentar novamente', onClick: onRetry } : undefined}
      />
    );
  }

  if (materials.length === 0) {
    return <EmptyState type={emptyType} />;
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 animate-fade-in">
      {materials.map(material => {
        const progress = getProgress?.(material.id);
        return (
          <MaterialCard
            key={material.id}
            material={material}
            isFavorite={isFavorite?.(material.id)}
            onToggleFavorite={onToggleFavorite}
            onRemove={onRemove}
            removeLabel={removeLabel}
            readingProgress={progress}
          />
        );
      })}
    </div>
  );
}

export const MaterialGrid = memo(MaterialGridBase);
