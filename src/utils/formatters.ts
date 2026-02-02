export function formatDate(dateString: string): string {
  const date = new Date(dateString);
  return new Intl.DateTimeFormat('pt-PT', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function formatYear(year?: number): string {
  if (!year) return '';
  return `${year}º Ano`;
}

export function truncateText(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return text.slice(0, maxLength).trim() + '...';
}

export function getInitials(name: string): string {
  return name
    .split(' ')
    .map(word => word[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

export const PUBLIC_MATERIAL_TYPES = [
  'LIVRO',
  'ARTIGO_CIENTIFICO',
  'ARTIGO_REVISTA',
  'MANUAL',
  'APOSTILA',
  'RELATORIO_TECNICO',
  'TESE',
  'DISSERTACAO',
  'OUTROS',
] as const;

export function isPublicMaterialType(type?: string): boolean {
  if (!type) return false;
  const normalized = type.toUpperCase();
  return PUBLIC_MATERIAL_TYPES.includes(normalized as (typeof PUBLIC_MATERIAL_TYPES)[number]);
}

export function formatMaterialType(type?: string): string {
  const normalized = type?.toUpperCase();
  switch (normalized) {
    case 'MODULO':
      return 'Módulo';
    case 'LIVRO':
      return 'Livro';
    case 'MANUAL':
      return 'Manual';
    case 'TEMA_TRANSVERSAL':
      return 'Tema transversal';
    case 'APOSTILA':
      return 'Apostila';
    case 'ARTIGO_CIENTIFICO':
      return 'Artigo científico';
    case 'ARTIGO_REVISTA':
      return 'Artigo de revista';
    case 'RELATORIO_TECNICO':
      return 'Relatório técnico';
    case 'TESE':
      return 'Tese';
    case 'DISSERTACAO':
      return 'Dissertação';
    case 'OUTROS':
      return 'Outros';
    default:
      return 'Material';
  }
}

export function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}
