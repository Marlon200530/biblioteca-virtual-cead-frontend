import { ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';

interface SectionHeaderProps {
  title: string;
  linkTo?: string;
  linkLabel?: string;
}

export function SectionHeader({ title, linkTo, linkLabel = 'Ver todos' }: SectionHeaderProps) {
  return (
    <div className="flex items-center justify-between mb-6">
      <h2 className="section-title">{title}</h2>
      {linkTo && (
        <Link 
          to={linkTo}
          className="flex items-center gap-1 text-sm text-primary hover:text-primary/80 transition-colors font-medium"
        >
          {linkLabel}
          <ChevronRight className="w-4 h-4" />
        </Link>
      )}
    </div>
  );
}
