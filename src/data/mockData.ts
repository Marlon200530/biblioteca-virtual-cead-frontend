import { User, Material, MaterialKind, MaterialVisibility, PublicationType } from '@/types';

// Sample PDF that works with CORS
export const SAMPLE_PDF_URL = 'https://raw.githubusercontent.com/nicorepo/pdfjs-sample/main/helloworld.pdf';

export const mockUser: User = {
  id: '1',
  codigo: 'EI2024-0001',
  nome: 'Marlon',
  role: 'USER',
  curso: 'Engenharia Informática',
  ano: 2,
  semestre: 1,
};

export const mockAdmin: User = {
  id: '2',
  codigo: 'ADM-0001',
  nome: 'Administrador',
  role: 'ADMIN',
  curso: 'Administração',
  ano: 1,
  semestre: 1,
};

export const courses = [
  'Engenharia Informática',
  'Administração Pública',
  'Gestão de Empresas',
  'Direito',
  'Contabilidade',
  'Economia',
];

export const years = [1, 2, 3, 4];

type MockMaterial = Omit<Material, 'kind' | 'visibility' | 'materialType'> & {
  kind?: MaterialKind;
  visibility?: MaterialVisibility;
  materialType?: PublicationType;
};

const rawMaterials: MockMaterial[] = [
  {
    id: '1',
    title: 'Cálculo Integral',
    type: 'MODULO',
    status: 'ATIVO',
    course: 'Engenharia Informática',
    year: 2,
    imageUrl: 'https://images.unsplash.com/photo-1635070041078-e363dbe005cb?w=400&h=225&fit=crop',
    pdfUrl: SAMPLE_PDF_URL,
    createdAt: '2024-01-15',
    isFavorite: true,
    description: 'Módulo completo de Cálculo Integral para estudantes de Engenharia.',
    pageCount: 156,
  },
  {
    id: '2',
    title: 'Programação Web',
    type: 'MODULO',
    status: 'ATIVO',
    course: 'Engenharia Informática',
    year: 2,
    imageUrl: 'https://images.unsplash.com/photo-1627398242454-45a1465c2479?w=400&h=225&fit=crop',
    pdfUrl: SAMPLE_PDF_URL,
    createdAt: '2024-01-20',
    isFavorite: false,
    description: 'Introdução ao desenvolvimento web moderno.',
    pageCount: 210,
  },

  {
    id: '2',
    title: 'Programação Web',
    type: 'MODULO',
    status: 'ATIVO',
    course: 'Engenharia Informática',
    year: 2,
    imageUrl: 'https://images.unsplash.com/photo-1627398242454-45a1465c2479?w=400&h=225&fit=crop',
    pdfUrl: SAMPLE_PDF_URL,
    createdAt: '2024-01-20',
    isFavorite: false,
    description: 'Introdução ao desenvolvimento web moderno.',
    pageCount: 210,
  },
  {
    id: '3',
    title: 'Estrutura de Dados e Algoritmos',
    type: 'MODULO',
    status: 'ATIVO',
    course: 'Engenharia Informática',
    year: 2,
    imageUrl: 'https://images.unsplash.com/photo-1515879218367-8466d910aaa4?w=400&h=225&fit=crop',
    pdfUrl: SAMPLE_PDF_URL,
    createdAt: '2024-02-01',
    isFavorite: true,
    description: 'Fundamentos de estruturas de dados e algoritmos.',
    pageCount: 189,
  },
  {
    id: '4',
    title: 'Redes de Computadores',
    type: 'MODULO',
    status: 'ATIVO',
    course: 'Engenharia Informática',
    year: 3,
    imageUrl: 'https://images.unsplash.com/photo-1558494949-ef010cbdcc31?w=400&h=225&fit=crop',
    pdfUrl: SAMPLE_PDF_URL,
    createdAt: '2024-02-10',
    isFavorite: false,
    description: 'Conceitos fundamentais de redes e comunicações.',
    pageCount: 175,
  },
  {
    id: '3',
    title: 'Programação em C',
    type: 'LIVRO',
    status: 'ATIVO',
    course: 'Engenharia Informática',
    year: 1,
    imageUrl: 'https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=400&h=225&fit=crop',
    pdfUrl: SAMPLE_PDF_URL,
    createdAt: '2024-02-15',
    isFavorite: false,
    description: 'Guia completo de programação em linguagem C.',
    pageCount: 245,
  },
  {
    id: '6',
    title: 'Introdução ao Direito',
    type: 'MODULO',
    status: 'ATIVO',
    course: 'Direito',
    year: 1,
    imageUrl: 'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?w=400&h=225&fit=crop',
    pdfUrl: SAMPLE_PDF_URL,
    createdAt: '2024-02-20',
    isFavorite: false,
    description: 'Fundamentos do sistema jurídico.',
    pageCount: 198,
  },
  {
    id: '7',
    title: 'Gestão Financeira',
    type: 'MODULO',
    status: 'ATIVO',
    course: 'Gestão de Empresas',
    year: 2,
    imageUrl: 'https://images.unsplash.com/photo-1554224155-6726b3ff858f?w=400&h=225&fit=crop',
    pdfUrl: SAMPLE_PDF_URL,
    createdAt: '2024-03-01',
    isFavorite: false,
    description: 'Princípios de gestão financeira empresarial.',
    pageCount: 167,
  },
  {
    id: '8',
    title: 'Base de Dados',
    type: 'MODULO',
    status: 'ATIVO',
    course: 'Engenharia Informática',
    year: 2,
    imageUrl: 'https://images.unsplash.com/photo-1544383835-bda2bc66a55d?w=400&h=225&fit=crop',
    pdfUrl: SAMPLE_PDF_URL,
    createdAt: '2024-03-05',
    isFavorite: true,
    description: 'Modelagem e gestão de bases de dados relacionais.',
    pageCount: 201,
  },
  {
    id: '9',
    title: 'Matemática Discreta',
    type: 'ARTIGO_CIENTIFICO',
    status: 'ATIVO',
    course: 'Engenharia Informática',
    year: 1,
    imageUrl: 'https://images.unsplash.com/photo-1509228468518-180dd4864904?w=400&h=225&fit=crop',
    pdfUrl: SAMPLE_PDF_URL,
    createdAt: '2024-03-10',
    isFavorite: false,
    description: 'Conceitos de matemática discreta para computação.',
    pageCount: 134,
  },
  {
    id: '10',
    title: 'Sistemas Operativos',
    type: 'MODULO',
    status: 'ATIVO',
    course: 'Engenharia Informática',
    year: 3,
    imageUrl: 'https://images.unsplash.com/photo-1518432031352-d6fc5c10da5a?w=400&h=225&fit=crop',
    pdfUrl: SAMPLE_PDF_URL,
    createdAt: '2024-03-15',
    isFavorite: false,
    description: 'Fundamentos de sistemas operativos modernos.',
    pageCount: 223,
  },
  {
    id: '11',
    title: 'Manual de Metodologia Científica',
    type: 'MANUAL',
    status: 'ATIVO',
    course: 'Administração Pública',
    year: 1,
    imageUrl: 'https://images.unsplash.com/photo-1501504905252-473c47e087f8?w=400&h=225&fit=crop',
    pdfUrl: SAMPLE_PDF_URL,
    createdAt: '2024-03-20',
    isFavorite: false,
    description: 'Orientações práticas para pesquisa e escrita académica.',
    pageCount: 98,
  },
  {
    id: '12',
    title: 'Apostila de Contabilidade Básica',
    type: 'APOSTILA',
    status: 'ATIVO',
    course: 'Contabilidade',
    year: 1,
    imageUrl: 'https://images.unsplash.com/photo-1520607162513-77705c0f0d4a?w=400&h=225&fit=crop',
    pdfUrl: SAMPLE_PDF_URL,
    createdAt: '2024-03-22',
    isFavorite: false,
    description: 'Resumo introdutório para apoiar disciplinas de contabilidade.',
    pageCount: 76,
  },
  {
    id: '13',
    title: 'Artigo: Gestão Pública Moderna',
    type: 'ARTIGO_CIENTIFICO',
    status: 'ATIVO',
    course: 'Administração Pública',
    year: 3,
    imageUrl: 'https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?w=400&h=225&fit=crop',
    pdfUrl: SAMPLE_PDF_URL,
    createdAt: '2024-03-24',
    isFavorite: false,
    description: 'Análise de práticas contemporâneas em gestão pública.',
    pageCount: 34,
  },
  {
    id: '14',
    title: 'Livro: Introdução à Economia',
    type: 'LIVRO',
    status: 'ATIVO',
    course: 'Economia',
    year: 1,
    imageUrl: 'https://images.unsplash.com/photo-1519681393784-d120267933ba?w=400&h=225&fit=crop',
    pdfUrl: SAMPLE_PDF_URL,
    createdAt: '2024-03-26',
    isFavorite: false,
    description: 'Conceitos base de micro e macroeconomia.',
    pageCount: 312,
  },
];

function inferKind(type: string): MaterialKind {
  return type === 'MODULO' ? 'MODULO' : 'PUBLICACAO';
}

export const mockMaterials: Material[] = rawMaterials.map((material) => {
  const kind = material.kind ?? inferKind(material.type);
  const materialType =
    material.materialType ?? (kind === 'PUBLICACAO' ? (material.type as PublicationType) : undefined);
  const visibility =
    material.visibility ?? (kind === 'PUBLICACAO' ? 'PUBLICO' : 'PRIVADO');

  return {
    ...material,
    kind,
    materialType,
    visibility,
  };
});
