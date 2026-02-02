import { useState } from 'react';
import { useMaterials } from '@/hooks/useMaterials';
import { useFavorites } from '@/hooks/useFavorites';
import { useAppContext } from '@/components/layout/AppShell';
import { FilterState } from '@/types';
import { FiltersBar } from '@/components/library/FiltersBar';
import { MaterialGrid } from '@/components/library/MaterialGrid';

const defaultFilters: FilterState = {
  course: 'all',
  year: 'all',
  semester: 'all',
  type: 'all',
  sortBy: 'recent',
};

export default function Favorites() {
  const [filters, setFilters] = useState<FilterState>(defaultFilters);
  const { favorites, isFavorite, toggleFavorite } = useFavorites();
  const { getProgress } = useAppContext();
  
  const { materials, isLoading, error, refetch } = useMaterials({ 
    filters,
    favoritesOnly: true,
  });

  // Additional filter for local favorites
  const favoriteMaterials = materials.filter(m => favorites.has(m.id));

  const handleFilterChange = (key: keyof FilterState, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  };

  const handleClearFilters = () => {
    setFilters(defaultFilters);
  };

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-foreground">Favoritos</h1>
        <p className="text-muted-foreground mt-1">
          Explore os seus materiais favoritos.
        </p>
      </div>

      {/* Filters */}
      <FiltersBar
        filters={filters}
        onFilterChange={handleFilterChange}
        onClearFilters={handleClearFilters}
      />

      {/* Favorites grid */}
      <MaterialGrid
        materials={favoriteMaterials}
        isLoading={isLoading}
        error={error}
        emptyType="no-favorites"
        isFavorite={isFavorite}
        onToggleFavorite={toggleFavorite}
        onRetry={refetch}
        getProgress={getProgress}
      />
    </div>
  );
}
