import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useMeta } from '@/hooks/useMeta';
import { Material, MaterialType, MaterialStatus } from '@/types';
import { formatMaterialType } from '@/utils/formatters';

interface EditMaterialDialogProps {
  material: Material;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (data: {
    title?: string;
    type?: MaterialType;
    course?: string;
    year?: number;
    semester?: number;
    visibility?: 'PUBLICO' | 'PRIVADO';
    description?: string;
    author?: string;
    publicationYear?: number;
    status?: MaterialStatus;
  }) => void;
}

export function EditMaterialDialog({ material, open, onOpenChange, onSave }: EditMaterialDialogProps) {
  const { courses, years } = useMeta();
  const [isLoading, setIsLoading] = useState(false);
  const [title, setTitle] = useState(material.title);
  const [type, setType] = useState<MaterialType>(material.type);
  const [course, setCourse] = useState(material.course ?? '');
  const [year, setYear] = useState<string>(material.year?.toString() || '');
  const [semester, setSemester] = useState<string>(material.semester?.toString() || '');
  const [visibility, setVisibility] = useState<'PUBLICO' | 'PRIVADO'>(material.visibility);
  const [description, setDescription] = useState(material.description || '');
  const [author, setAuthor] = useState(material.author ?? '');
  const [publicationYear, setPublicationYear] = useState<string>(material.publicationYear?.toString() || '');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    
    await new Promise(resolve => setTimeout(resolve, 500));

    onSave({
      title: title.trim(),
      type,
      course,
      year: year ? parseInt(year) : undefined,
      semester: semester ? parseInt(semester) : undefined,
      visibility,
      description: description.trim() || undefined,
      author: author.trim() || undefined,
      publicationYear: publicationYear ? parseInt(publicationYear) : undefined,
    });

    setIsLoading(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px] max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Editar Material</DialogTitle>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-4 mt-4">
          <div className="space-y-2">
            <Label htmlFor="edit-title">Título</Label>
            <Input
              id="edit-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={100}
              className="truncate"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Tipo de material</Label>
              <Select value={type} onValueChange={(v) => setType(v as MaterialType)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="MODULO">Módulo</SelectItem>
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
            </div>

            <div className="space-y-2">
              <Label>Curso</Label>
              <Select value={course} onValueChange={setCourse}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {courses.data.map(c => (
                    <SelectItem key={c} value={c}>{c}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {type === 'MODULO' && (
            <>
              <div className="space-y-2">
                <Label>Ano</Label>
                <Select value={year} onValueChange={setYear}>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecionar ano" />
                  </SelectTrigger>
                  <SelectContent>
                    {years.data.map(y => (
                      <SelectItem key={y} value={y.toString()}>{y}º Ano</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Semestre</Label>
                <Select value={semester} onValueChange={setSemester}>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecionar semestre" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="1">1º Semestre</SelectItem>
                    <SelectItem value="2">2º Semestre</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </>
          )}

          {type !== 'MODULO' && (
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="edit-author">Autor</Label>
                <Input
                  id="edit-author"
                  value={author}
                  onChange={(e) => setAuthor(e.target.value)}
                  maxLength={120}
                  className="truncate"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-publication-year">Ano publicação</Label>
                <Input
                  id="edit-publication-year"
                  value={publicationYear}
                  onChange={(e) => setPublicationYear(e.target.value)}
                  inputMode="numeric"
                  maxLength={4}
                  className="truncate"
                />
              </div>
            </div>
          )}

          <div className="space-y-2">
            <Label>Visibilidade</Label>
            <Select value={visibility} onValueChange={(v) => setVisibility(v as 'PUBLICO' | 'PRIVADO')}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="PUBLICO">Público</SelectItem>
                <SelectItem value="PRIVADO">Privado</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="edit-description">Descrição</Label>
            <Textarea
              id="edit-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              maxLength={500}
              className="truncate"
            />
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isLoading}
            >
              Cancelar
            </Button>
            <Button type="submit" disabled={isLoading}>
              {isLoading ? 'A guardar...' : 'Guardar'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
