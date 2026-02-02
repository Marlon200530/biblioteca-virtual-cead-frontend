import { BookOpen, CheckCircle, Clock, TrendingUp } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';

interface ReadingStatsProps {
  completedCount: number;
  inProgressCount: number;
  totalReadingMinutes: number;
  className?: string;
}

export function ReadingStats({ 
  completedCount, 
  inProgressCount, 
  totalReadingMinutes,
  className 
}: ReadingStatsProps) {
  const stats = [
    {
      label: 'Concluídos',
      value: completedCount,
      icon: CheckCircle,
      color: 'text-success',
      bgColor: 'bg-success/10',
    },
    {
      label: 'Em progresso',
      value: inProgressCount,
      icon: BookOpen,
      color: 'text-primary',
      bgColor: 'bg-primary/10',
    },
    {
      label: 'Tempo de leitura',
      value: totalReadingMinutes > 60 
        ? `${Math.round(totalReadingMinutes / 60)}h` 
        : `${totalReadingMinutes}min`,
      icon: Clock,
      color: 'text-warning',
      bgColor: 'bg-warning/10',
    },
  ];

  return (
    <div className={cn("grid grid-cols-1 sm:grid-cols-3 gap-4", className)}>
      {stats.map((stat) => (
        <Card key={stat.label} className="border-border">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className={cn("w-10 h-10 rounded-lg flex items-center justify-center", stat.bgColor)}>
                <stat.icon className={cn("w-5 h-5", stat.color)} />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">{stat.value}</p>
                <p className="text-sm text-muted-foreground">{stat.label}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
