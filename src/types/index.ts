export type UserRole = 'USER' | 'GESTOR_CONTEUDO' | 'ADMIN';
export type UserStatus = 'ATIVO' | 'INATIVO';
export type MaterialKind = 'MODULO' | 'PUBLICACAO';
export type PublicationType =
  | 'LIVRO'
  | 'ARTIGO_CIENTIFICO'
  | 'ARTIGO_REVISTA'
  | 'MANUAL'
  | 'TEMA_TRANSVERSAL'
  | 'APOSTILA'
  | 'RELATORIO_TECNICO'
  | 'TESE'
  | 'DISSERTACAO'
  | 'OUTROS';
export type MaterialType = 'MODULO' | PublicationType;
export type MaterialStatus = 'ATIVO' | 'INATIVO' | 'ARQUIVADO';
export type MaterialVisibility = 'PUBLICO' | 'PRIVADO';

export interface User {
  id: string;
  codigo: string;
  nome: string;
  role: UserRole;
  status?: UserStatus;
  must_change_password?: boolean;
  curso?: string | null;
  ano?: number | null;
  semestre?: number | null;
  avatarUrl?: string;
}

export interface AdminUser {
  id: string;
  codigo: string;
  nome: string;
  role: UserRole;
  status: UserStatus;
  curso?: string | null;
  ano?: number | null;
  semestre?: number | null;
  completed_profile?: boolean | null;
  created_at?: string;
  updated_at?: string;
}

export interface AuditLogEntry {
  id: string;
  user_id?: string | null;
  action: string;
  target_id?: string | null;
  metadata?: Record<string, unknown> | null;
  created_at: string;
  user_codigo?: string | null;
  user_nome?: string | null;
}

export interface Material {
  id: string;
  title: string;
  kind: MaterialKind;
  materialType?: PublicationType;
  type: MaterialType;
  visibility: MaterialVisibility;
  status: MaterialStatus;
  course: string;
  year?: number;
  semester?: number;
  author?: string;
  publicationYear?: number;
  imageUrl?: string;
  pdfUrl?: string;
  createdAt: string;
  isFavorite: boolean;
  description?: string;
  pageCount?: number;
}

export interface Collection {
  id: string;
  name: string;
  description?: string | null;
  materialIds: string[];
  createdAt: string;
  updatedAt: string;
}

export interface ReaderNote {
  id: string;
  materialId: string;
  page: number;
  text: string;
  createdAt: string;
  updatedAt?: string;
}

export interface FilterState {
  course: string;
  year: string;
  semester: string;
  type: string;
  sortBy: string;
}

export type MaterialTypeFilter = 'all' | MaterialType;
export type SortOption = 'az' | 'za' | 'recent' | 'oldest';
