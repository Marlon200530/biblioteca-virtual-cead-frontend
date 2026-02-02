import { useState } from 'react';
import { Upload, X, FileText } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useMeta } from '@/hooks/useMeta';
import { MaterialType } from '@/types';
import { formatMaterialType } from '@/utils/formatters';
import { toast } from 'sonner';

interface UploadMaterialDialogProps {
  onUpload: (data: {
    title: string;
    type: MaterialType;
    course: string;
    year?: number;
    semester?: number;
    visibility: 'PUBLICO' | 'PRIVADO';
    description?: string;
    author?: string;
    publicationYear?: number;
    pdfFile?: File;
    coverFile?: File;
  }) => void;
}

export function UploadMaterialDialog({ onUpload }: UploadMaterialDialogProps) {
  const { courses, years } = useMeta();
  const [open, setOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [title, setTitle] = useState('');
  const [type, setType] = useState<MaterialType>('MODULO');
  const [course, setCourse] = useState('');
  const [year, setYear] = useState<string>('');
  const [semester, setSemester] = useState<string>('');
  const [visibility, setVisibility] = useState<'PUBLICO' | 'PRIVADO'>('PRIVADO');
  const [description, setDescription] = useState('');
  const [author, setAuthor] = useState('');
  const [publicationYear, setPublicationYear] = useState<string>('');
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [isPdfDragging, setIsPdfDragging] = useState(false);
  const [isCoverDragging, setIsCoverDragging] = useState(false);

  const truncateFileName = (name: string, max = 40) => {
    if (name.length <= max) return name;
    const dot = name.lastIndexOf(".");
    if (dot > 0 && dot < name.length - 1) {
      const ext = name.slice(dot);
      const base = name.slice(0, max - ext.length - 1);
      return `${base}…${ext}`;
    }
    return `${name.slice(0, max - 1)}…`;
  };

  const resetForm = () => {
    setTitle('');
    setType('MODULO');
    setCourse('');
    setYear('');
    setSemester('');
    setVisibility('PRIVADO');
    setDescription('');
    setAuthor('');
    setPublicationYear('');
    setPdfFile(null);
    setCoverFile(null);
    setIsPdfDragging(false);
    setIsCoverDragging(false);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) validatePdf(file);
  };

  const handleCoverChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    validateCover(file);
  };

  const validatePdf = (file: File) => {
    if (file.type !== 'application/pdf') {
      toast.error('Por favor, selecione um ficheiro PDF.');
      return;
    }
    if (file.size > 50 * 1024 * 1024) {
      toast.error('O ficheiro não pode exceder 50MB.');
      return;
    }
    setPdfFile(file);
  };

  const validateCover = (file: File) => {
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      toast.error('A capa deve ser uma imagem JPG, PNG ou WEBP.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error('A capa não pode exceder 5MB.');
      return;
    }
    setCoverFile(file);
  };

  const handlePdfDrop = (event: React.DragEvent<HTMLLabelElement>) => {
    event.preventDefault();
    setIsPdfDragging(false);
    const file = event.dataTransfer.files?.[0];
    if (file) validatePdf(file);
  };

  const handleCoverDrop = (event: React.DragEvent<HTMLLabelElement>) => {
    event.preventDefault();
    setIsCoverDragging(false);
    const file = event.dataTransfer.files?.[0];
    if (file) validateCover(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!title.trim()) {
      toast.error('O título é obrigatório.');
      return;
    }
    if (!course) {
      toast.error('O curso é obrigatório.');
      return;
    }
    if (type === 'MODULO' && !year) {
      toast.error('O ano é obrigatório para módulos.');
      return;
    }
    if (type === 'MODULO' && !coverFile) {
      toast.error('A capa é obrigatória para módulos.');
      return;
    }
    if (!pdfFile) {
      toast.error('O ficheiro PDF é obrigatório.');
      return;
    }

    setIsLoading(true);
    
    // Simulate upload delay
    await new Promise(resolve => setTimeout(resolve, 1500));

    onUpload({
      title: title.trim(),
      type,
      course,
      year: year ? parseInt(year) : undefined,
      semester: semester ? parseInt(semester) : undefined,
      visibility,
      description: description.trim() || undefined,
      author: author.trim() || undefined,
      publicationYear: publicationYear ? parseInt(publicationYear) : undefined,
      pdfFile,
      coverFile: coverFile ?? undefined,
    });

    toast.success('Material publicado com sucesso!');
    resetForm();
    setOpen(false);
    setIsLoading(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="gap-2">
          <Upload className="w-4 h-4" />
          Publicar Material
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[500px] max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Publicar Novo Material</DialogTitle>
          <DialogDescription>
            Preencha os campos abaixo para enviar um novo material para a biblioteca.
          </DialogDescription>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-4 mt-4">
          <div className="space-y-2">
            <Label htmlFor="title">Título *</Label>
            <Input
              id="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex: Cálculo Integral"
              maxLength={100}
              className="truncate"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Tipo de material *</Label>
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
              <Label>Curso *</Label>
              <Select value={course} onValueChange={setCourse}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecionar" />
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
                <Label>Ano *</Label>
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
                <Label htmlFor="author">Autor</Label>
                <Input
                  id="author"
                  value={author}
                  onChange={(e) => setAuthor(e.target.value)}
                  placeholder="Nome do autor"
                  maxLength={120}
                  className="truncate"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="publicationYear">Ano publicação</Label>
                <Input
                  id="publicationYear"
                  value={publicationYear}
                  onChange={(e) => setPublicationYear(e.target.value)}
                  placeholder="Ex: 2022"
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
            <Label htmlFor="description">Descrição</Label>
            <Textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Breve descrição do material..."
              rows={3}
              maxLength={500}
              className="truncate"
            />
          </div>

          <div className="space-y-2">
            <Label>Ficheiro PDF *</Label>
            {pdfFile ? (
              <div className="flex items-center gap-3 p-3 bg-muted rounded-lg min-w-0">
                <FileText className="w-5 h-5 text-primary" />
                <span className="text-sm flex-1 truncate min-w-0">
                  {truncateFileName(pdfFile.name)}
                </span>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => setPdfFile(null)}
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
            ) : (
              <label
                className={`flex flex-col items-center justify-center w-full h-28 border-2 border-dashed rounded-lg cursor-pointer transition-colors ${
                  isPdfDragging ? "border-primary bg-primary/5" : "border-border hover:bg-muted/50"
                }`}
                onDragOver={(event) => {
                  event.preventDefault();
                  setIsPdfDragging(true);
                }}
                onDragLeave={() => setIsPdfDragging(false)}
                onDrop={handlePdfDrop}
              >
                <Upload className="w-6 h-6 text-muted-foreground mb-2" />
                <span className="text-sm text-muted-foreground">
                  Clique ou arraste o PDF
                </span>
                <span className="text-xs text-muted-foreground mt-1">
                  Máximo 50MB
                </span>
                <input
                  type="file"
                  accept=".pdf,application/pdf"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>
            )}
          </div>

          <div className="space-y-2">
            <Label>{type === 'MODULO' ? 'Capa *' : 'Capa (opcional)'}</Label>
            {coverFile ? (
              <div className="flex items-center gap-3 p-3 bg-muted rounded-lg min-w-0">
                <FileText className="w-5 h-5 text-primary" />
                <span className="text-sm flex-1 truncate min-w-0">
                  {truncateFileName(coverFile.name)}
                </span>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => setCoverFile(null)}
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
            ) : (
              <label
                className={`flex flex-col items-center justify-center w-full h-24 border-2 border-dashed rounded-lg cursor-pointer transition-colors ${
                  isCoverDragging ? "border-primary bg-primary/5" : "border-border hover:bg-muted/50"
                }`}
                onDragOver={(event) => {
                  event.preventDefault();
                  setIsCoverDragging(true);
                }}
                onDragLeave={() => setIsCoverDragging(false)}
                onDrop={handleCoverDrop}
              >
                <Upload className="w-6 h-6 text-muted-foreground mb-2" />
                <span className="text-sm text-muted-foreground">
                  Clique ou arraste a imagem
                </span>
                <span className="text-xs text-muted-foreground mt-1">
                  JPG, PNG ou WEBP • máximo 5MB
                </span>
                <input
                  type="file"
                  accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                  onChange={handleCoverChange}
                  className="hidden"
                />
              </label>
            )}
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
              disabled={isLoading}
            >
              Cancelar
            </Button>
            <Button type="submit" disabled={isLoading}>
              {isLoading ? 'A publicar...' : 'Publicar'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
