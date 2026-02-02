import { memo, useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { FileText, Heart, CheckCircle, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Material } from '@/types';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { formatMaterialType, formatYear } from '@/utils/formatters';
import { cn } from '@/lib/utils';
import { ProtectedImage } from '@/components/ui/ProtectedImage';
import { AddToCollectionDialog } from '@/components/library/AddToCollectionDialog';
import { useAuth } from '@/hooks/useAuth';

interface MaterialCardProps {
  material: Material;
  isFavorite?: boolean;
  onToggleFavorite?: (id: string) => void;
  onRemove?: (id: string) => void;
  removeLabel?: string;
  onRead?: (id: string) => void;
  showYear?: boolean;
  readingProgress?: {
    percentage: number;
    completed: boolean;
  };
}

const fallbackImage = 'https://images.unsplash.com/photo-1497633762265-9d179a990aa6?w=400&h=225&fit=crop';

function MaterialCardBase({
  material,
  isFavorite = false,
  onToggleFavorite,
  onRemove,
  removeLabel = "Remover",
  onRead,
  showYear = true,
  readingProgress,
}: MaterialCardProps) {
  const navigate = useNavigate();
  const [imgError, setImgError] = useState(false);
  const { isAuthenticated } = useAuth();

  useEffect(() => {
    setImgError(false);
  }, [material.imageUrl]);

  const handleRead = () => {
    if (material.id.startsWith('material-')) {
      toast.info('O material ainda está a processar. Tenta novamente em alguns segundos.');
      return;
    }
    if (onRead) {
      onRead(material.id);
      return;
    }
    navigate(`/app/reader/${material.id}`);
  };

  return (
    <div className="group bg-card rounded-lg overflow-hidden border border-border card-hover">
      {/* Image */}
      <div className="relative aspect-video bg-muted overflow-hidden">
        <ProtectedImage
          src={imgError || !material.imageUrl ? fallbackImage : material.imageUrl}
          alt={material.title}
          width={400}
          height={225}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
          loading="lazy"
          decoding="async"
          onError={() => setImgError(true)}
        />
        {/* Badge */}
        <Badge 
          variant={material.type === 'MODULO' ? 'default' : 'secondary'}
          className={cn(
            "absolute top-3 left-3 text-xs font-medium",
            material.type === 'MODULO' 
              ? "bg-primary text-primary-foreground" 
              : "bg-accent text-accent-foreground"
          )}
        >
          {formatMaterialType(material.type)}
        </Badge>

        {/* Completed badge */}
        {readingProgress?.completed && (
          <div className="absolute top-3 right-[5.25rem] w-7 h-7 rounded-full bg-success flex items-center justify-center">
            <CheckCircle className="w-4 h-4 text-success-foreground" />
          </div>
        )}

        {isAuthenticated && (
          <AddToCollectionDialog materialId={material.id} materialTitle={material.title} />
        )}

        {onRemove && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onRemove(material.id);
            }}
            className={cn(
              "absolute top-3 w-8 h-8 rounded-full flex items-center justify-center transition-all",
              "bg-card/80 backdrop-blur-sm hover:bg-card text-destructive",
              onToggleFavorite ? "right-12" : "right-3"
            )}
            aria-label={removeLabel}
            title={removeLabel}
          >
            <Trash2 className="w-4 h-4" />
          </button>
        )}

        {/* Favorite button */}
        {onToggleFavorite && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onToggleFavorite(material.id);
            }}
            className={cn(
              "absolute top-3 right-3 w-8 h-8 rounded-full flex items-center justify-center transition-all",
              "bg-card/80 backdrop-blur-sm hover:bg-card",
              isFavorite ? "text-destructive" : "text-muted-foreground hover:text-destructive"
            )}
            aria-label={isFavorite ? 'Remover dos favoritos' : 'Adicionar aos favoritos'}
          >
            <Heart className={cn("w-4 h-4", isFavorite && "fill-current")} />
          </button>
        )}
      </div>

      {/* Content */}
      <div className="p-4 space-y-3">
        <div className="flex items-center gap-2 text-muted-foreground">
          <FileText className="w-4 h-4" />
          <span className="text-xs">PDF</span>
          {readingProgress && readingProgress.percentage > 0 && !readingProgress.completed && (
            <span className="text-xs text-primary ml-auto font-medium">
              {readingProgress.percentage}% lido
            </span>
          )}
        </div>

        <h3 className="font-semibold text-foreground line-clamp-2 leading-snug min-h-[2.5rem]">
          {material.title}
        </h3>

        <p className="text-sm text-muted-foreground">
          {showYear && material.year ? `${formatYear(material.year)} • ` : ""}
          {material.course}
        </p>

        {/* Progress bar */}
        {readingProgress && readingProgress.percentage > 0 && (
          <Progress 
            value={readingProgress.percentage} 
            className="h-1.5"
          />
        )}

        <Button 
          size="sm" 
          className="w-auto"
          onClick={handleRead}
          variant={readingProgress?.completed ? "outline" : "default"}
        >
          {readingProgress?.completed ? 'Reler' : readingProgress?.percentage ? 'Continuar' : 'Ler'}
        </Button>
      </div>
    </div>
  );
}

export const MaterialCard = memo(MaterialCardBase);
