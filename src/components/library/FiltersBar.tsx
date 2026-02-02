import { X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { FilterState } from '@/types';
import { formatMaterialType } from '@/utils/formatters';
import { useMeta } from '@/hooks/useMeta';
import { cn } from '@/lib/utils';

interface FiltersBarProps {
  filters: FilterState;
  onFilterChange: (key: keyof FilterState, value: string) => void;
  onClearFilters: () => void;
  showClear?: boolean;
  disableCourse?: boolean;
  hideCourse?: boolean;
  disableSemester?: boolean;
  hideSemester?: boolean;
  className?: string;
}

export function FiltersBar({
  filters,
  onFilterChange,
  onClearFilters,
  showClear = true,
  disableCourse = false,
  hideCourse = false,
  disableSemester = false,
  hideSemester = false,
  className,
}: FiltersBarProps) {
  const { courses, years, semesters } = useMeta();
  const hasActiveFilters = 
    filters.course !== 'all' || 
    filters.year !== 'all' || 
    filters.semester !== 'all' ||
    filters.type !== 'all' ||
    filters.sortBy !== 'recent';

  return (
    <div className={cn("flex flex-wrap items-center gap-3 py-4", className)}>
      {!hideCourse && (
        <Select value={filters.course} onValueChange={(v) => onFilterChange('course', v)} disabled={disableCourse}>
          <SelectTrigger className="w-[180px] bg-card">
            <SelectValue placeholder="Curso" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos os cursos</SelectItem>
            {courses.data.map(course => (
              <SelectItem key={course} value={course}>{course}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}

      <Select value={filters.year} onValueChange={(v) => onFilterChange('year', v)}>
        <SelectTrigger className="w-[120px] bg-card">
          <SelectValue placeholder="Ano" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">Todos os anos</SelectItem>
          {years.data.map(year => (
            <SelectItem key={year} value={String(year)}>{year}º Ano</SelectItem>
          ))}
        </SelectContent>
      </Select>

      {!hideSemester && (
        <Select
          value={filters.semester}
          onValueChange={(v) => onFilterChange('semester', v)}
          disabled={disableSemester}
        >
          <SelectTrigger className="w-[140px] bg-card">
            <SelectValue placeholder="Semestre" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos os semestres</SelectItem>
            {semesters.data.map(semester => (
              <SelectItem key={semester} value={String(semester)}>{semester}º Semestre</SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}

      <Select value={filters.type} onValueChange={(v) => onFilterChange('type', v)}>
        <SelectTrigger className="w-[140px] bg-card">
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

      <Select value={filters.sortBy} onValueChange={(v) => onFilterChange('sortBy', v)}>
        <SelectTrigger className="w-[150px] bg-card">
          <SelectValue placeholder="Ordenar" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="recent">Mais recentes</SelectItem>
          <SelectItem value="oldest">Mais antigos</SelectItem>
          <SelectItem value="az">A–Z</SelectItem>
          <SelectItem value="za">Z–A</SelectItem>
        </SelectContent>
      </Select>

      {showClear && hasActiveFilters && (
        <Button 
          variant="ghost" 
          size="sm" 
          onClick={onClearFilters}
          className="text-muted-foreground hover:text-foreground"
        >
          <X className="w-4 h-4 mr-1" />
          Limpar filtros
        </Button>
      )}
    </div>
  );
}
