import { FileText, Search, Heart, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface EmptyStateProps {
  type: 'no-results' | 'no-favorites' | 'error';
  title?: string;
  description?: string;
  action?: {
    label: string;
    onClick: () => void;
  };
}

const configs = {
  'no-results': {
    icon: Search,
    title: 'Nenhum resultado encontrado',
    description: 'Tente ajustar os filtros ou usar outros termos de pesquisa.',
  },
  'no-favorites': {
    icon: Heart,
    title: 'Sem favoritos ainda',
    description: 'Adicione materiais aos favoritos para aceder rapidamente.',
  },
  'error': {
    icon: AlertCircle,
    title: 'Ocorreu um erro',
    description: 'Não foi possível carregar os materiais. Por favor, tente novamente.',
  },
};

export function EmptyState({ type, title, description, action }: EmptyStateProps) {
  const config = configs[type];
  const Icon = config.icon;

  return (
    <div className="flex flex-col items-center justify-center py-16 px-4 text-center animate-fade-in">
      <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-4">
        <Icon className="w-8 h-8 text-muted-foreground" />
      </div>
      <h3 className="text-lg font-semibold text-foreground mb-2">
        {title || config.title}
      </h3>
      <p className="text-muted-foreground max-w-sm mb-6">
        {description || config.description}
      </p>
      {action && (
        <Button onClick={action.onClick} variant="outline">
          {action.label}
        </Button>
      )}
    </div>
  );
}
