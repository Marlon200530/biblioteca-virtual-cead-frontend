import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ZoomIn,
  ZoomOut,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Menu,
  X,
  List,
  LayoutGrid,
  StickyNote,
  Trash2,
} from "lucide-react";
import { Document, Page, pdfjs } from "react-pdf";
import type { PDFDocumentProxy } from "pdfjs-dist";

import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useAppContext } from "@/components/layout/AppShell";
import { formatMaterialType } from "@/utils/formatters";
import { api } from "@/lib/api";
import { ReaderNote } from "@/types";

import "react-pdf/dist/Page/AnnotationLayer.css";
import "react-pdf/dist/Page/TextLayer.css";

pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

const logError = (error: unknown, context: string) => {
  console.error(`❌ [${context}]`, error);
};

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "";

const getAuthToken = () => localStorage.getItem("auth_token");

class ErrorBoundary extends React.Component<
  React.PropsWithChildren<{}>,
  { hasError: boolean }
> {
  constructor(props: React.PropsWithChildren<{}>) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  componentDidCatch(error: Error, info: React.ErrorInfo) {
    logError(error, "ErrorBoundary");
    console.error("Error info:", info);
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="fixed inset-0 bg-white flex items-center justify-center">
          <div className="text-center max-w-md px-6">
            <h2 className="text-lg font-semibold mb-2 text-gray-900">Algo correu mal</h2>
            <p className="text-gray-600 mb-4">Tenta recarregar a página.</p>
            <Button onClick={() => window.location.reload()}>Recarregar</Button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

async function fetchReaderUrl(materialId: string): Promise<string> {
  const token = getAuthToken();
  const path = token ? `/api/materials/${materialId}/reader-url` : `/api/public/materials/${materialId}/reader-url`;
  const res = await fetch(`${API_BASE_URL}${path}`, {
    credentials: "include",
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });

  if (res.status === 401) throw new Error("Não autenticado.");
  if (res.status === 403) throw new Error("Sem permissões para aceder a este material.");

  if (!res.ok) {
    const msg = (await res.json().catch(() => null))?.message;
    throw new Error(msg ?? "Não foi possível obter o PDF.");
  }

  const data = await res.json();
  const url = (data?.url ?? data?.data?.url) as string | undefined;
  if (!url) {
    throw new Error("URL do PDF não disponível.");
  }
  return url.startsWith("http") ? url : `${API_BASE_URL}${url}`;
}

type OutlineItem = {
  title: string;
  pageNumber: number;
  items?: OutlineItem[];
};

export default function Reader() {
  const { materialId } = useParams<{ materialId: string }>();
  const navigate = useNavigate();

  const {
    updateProgress,
    getProgress,
    notifyReadingStart,
    notifyReadingComplete,
    notifyProgress,
    getActiveMaterials,
  } = useAppContext();

  const materials = getActiveMaterials();
  const material = useMemo(
    () => materials.find((m) => m.id === materialId),
    [materials, materialId]
  );

  const [isPageLoading, setIsPageLoading] = useState(true);
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const authToken = getAuthToken();
  const [isPdfLoading, setIsPdfLoading] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [pdfError, setPdfError] = useState(false);
  const [pdfErrorMessage, setPdfErrorMessage] = useState<string | null>(null);

  const [numPages, setNumPages] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [scale, setScale] = useState(1);
  const [pageInput, setPageInput] = useState("");
  const [sliderPage, setSliderPage] = useState(1);
  const [isScrubbing, setIsScrubbing] = useState(false);

  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [sidebarTab, setSidebarTab] = useState<"outline" | "thumbnails" | "notes">("thumbnails");
  const [outline, setOutline] = useState<OutlineItem[]>([]);
  const [thumbPage, setThumbPage] = useState(1);
  const [notes, setNotes] = useState<ReaderNote[]>([]);
  const [noteText, setNoteText] = useState("");
  const [notePage, setNotePage] = useState(1);

  const [isLowMemoryMode, setIsLowMemoryMode] = useState(false);
  const documentOptions = useMemo(
    () =>
      authToken
        ? { httpHeaders: { Authorization: `Bearer ${authToken}` } }
        : undefined,
    [authToken]
  );
  const thumbsOptions = useMemo(
    () => ({
      ...(authToken ? { httpHeaders: { Authorization: `Bearer ${authToken}` } } : {}),
      ...(isLowMemoryMode ? { disableAutoFetch: true, disableStream: true } : {}),
    }),
    [authToken, isLowMemoryMode]
  );
  const thumbsPerPage = isLowMemoryMode ? 6 : 12;
  const totalThumbPages = Math.max(1, Math.ceil(numPages / thumbsPerPage));
  const hideThumbnails = typeof window !== "undefined" ? window.innerWidth < 768 : true;

  const hasNotifiedStart = useRef(false);
  const lastNotifiedPercentage = useRef(0);
  const pdfDocumentRef = useRef<PDFDocumentProxy | null>(null);
  const viewerRef = useRef<HTMLDivElement>(null);
  const [pageWidth, setPageWidth] = useState<number | null>(null);

  useEffect(() => {
    if (!materialId) {
      setError("ID do material não fornecido.");
      setIsPageLoading(false);
      return;
    }
    if (!material) {
      setError("Material não encontrado.");
      setIsPageLoading(false);
      return;
    }

    const saved = getProgress(materialId);
    if (saved?.currentPage && saved.currentPage > 1) {
      setCurrentPage(saved.currentPage);
      setPageInput(String(saved.currentPage));
      lastNotifiedPercentage.current = saved.percentage ?? 0;
    }

    setNotePage(saved?.currentPage || 1);

    setIsPageLoading(false);
  }, [materialId, material, getProgress]);

  useEffect(() => {
    let cancelled = false;

    async function loadAnnotations() {
      if (!materialId) return;
      try {
        const [notesRes] = await Promise.all([
          api.readerNotes.list(materialId),
        ]);
        if (cancelled) return;
        const mappedNotes = notesRes.map((item) => ({
          id: item.id,
          materialId: item.material_id,
          page: item.page,
          text: item.text,
          createdAt: item.created_at,
          updatedAt: item.updated_at,
        }));
        setNotes(mappedNotes);
      } catch {
        if (!cancelled) {
          setNotes([]);
        }
      }
    }

    loadAnnotations();
    return () => {
      cancelled = true;
    };
  }, [materialId]);

  useEffect(() => {
    let cancelled = false;

    async function run() {
      if (!materialId || !material) return;

      setIsPdfLoading(true);
      setPdfError(false);
      setError(null);

      try {
        const url = await fetchReaderUrl(materialId);
        if (!cancelled) setPdfUrl(url);
      } catch (e: unknown) {
        if (!cancelled) {
          logError(e, "fetchReaderUrl");
          const message = e instanceof Error ? e.message : "Erro ao carregar PDF.";
          setError(message);
        }
      } finally {
        if (!cancelled) setIsPdfLoading(false);
      }
    }

    run();
    return () => {
      cancelled = true;
    };
  }, [materialId, material]);

  useEffect(() => {
    setOutline([]);
  }, [pdfUrl]);

  useEffect(() => {
    if (!material || hasNotifiedStart.current) return;

    const saved = getProgress(material.id);
    if (!saved || saved.percentage === 0) notifyReadingStart(material.title);

    hasNotifiedStart.current = true;
  }, [material, getProgress, notifyReadingStart]);

  useEffect(() => {
    if (!materialId || !material || numPages <= 0) return;
    updateProgress(materialId, currentPage, numPages);
  }, [currentPage, material, materialId, numPages, updateProgress]);

  useEffect(() => {
    if (!materialId || !material || numPages <= 0 || isScrubbing) return;

    const timeout = window.setTimeout(() => {
      const percentage = Math.round((currentPage / numPages) * 100);

      const milestones = [25, 50, 75];
      for (const milestone of milestones) {
        if (
          percentage >= milestone &&
          lastNotifiedPercentage.current < milestone
        ) {
          notifyProgress(material.title, milestone);
          lastNotifiedPercentage.current = milestone;
        }
      }

      if (currentPage >= numPages && lastNotifiedPercentage.current < 100) {
        notifyReadingComplete(material.title);
        lastNotifiedPercentage.current = 100;
      }
    }, 350);

    return () => window.clearTimeout(timeout);
  }, [
    currentPage,
    material,
    materialId,
    numPages,
    isScrubbing,
    notifyProgress,
    notifyReadingComplete,
  ]);

  const onDocumentLoadSuccess = useCallback(
    async (pdf: PDFDocumentProxy) => {
      setNumPages(pdf.numPages);
      setPdfError(false);
      setCurrentPage((p) => Math.min(p, pdf.numPages));
      pdfDocumentRef.current = pdf;

      try {
        const outlineData = await pdf.getOutline();
        if (outlineData) {
          type PdfOutlineRawItem = { title?: string; dest?: unknown; items?: PdfOutlineRawItem[] };
          const parseOutline = async (items: PdfOutlineRawItem[]): Promise<OutlineItem[]> => {
            const result: OutlineItem[] = [];
            for (const item of items) {
              try {
                let dest: any = null;
                const rawDest = (item as any).dest ?? (item as any).action?.dest ?? (item as any).a?.dest;
                if (Array.isArray(rawDest)) {
                  dest = rawDest;
                } else if (rawDest) {
                  dest = await pdf.getDestination(rawDest);
                }
                let pageNumber = 1;
                if (dest && dest[0] !== undefined) {
                  const pageRef = dest[0];
                  if (typeof pageRef === "number") {
                    pageNumber = pageRef + 1;
                  } else {
                    try {
                      pageNumber = (await pdf.getPageIndex(pageRef)) + 1;
                    } catch {
                      pageNumber = 1;
                    }
                  }
                }
                if (!Number.isFinite(pageNumber)) pageNumber = 1;
                pageNumber = Math.min(Math.max(1, pageNumber), pdf.numPages);
                result.push({
                  title: item.title || "Untitled",
                  pageNumber,
                  items: item.items ? await parseOutline(item.items) : undefined,
                });
              } catch {
                // ignore invalid outline items
              }
            }
            return result;
          };
          const parsed = await parseOutline(outlineData);
          setOutline(parsed);
          if (parsed.length > 0) {
            setSidebarTab("outline");
          }
        } else {
          setOutline([]);
        }
      } catch {
        setOutline([]);
      }
    },
    []
  );

  const onDocumentLoadError = useCallback((err: unknown) => {
    logError(err, "Document onLoadError");
    setPdfError(true);
    const message = err instanceof Error ? err.message : String(err);
    setPdfErrorMessage(message);
    setError("Não foi possível carregar o PDF.");
  }, []);

  const handlePrevPage = useCallback(() => {
    setCurrentPage((p) => {
      const newPage = Math.max(1, p - 1);
      setPageInput(String(newPage));
      return newPage;
    });
  }, []);

  const handleNextPage = useCallback(() => {
    setCurrentPage((p) => {
      const newPage = numPages > 0 ? Math.min(numPages, p + 1) : p;
      setPageInput(String(newPage));
      return newPage;
    });
  }, [numPages]);

  const handleZoomIn = useCallback(() => {
    setScale((s) => Math.min(3, Number((s + 0.2).toFixed(2))));
  }, []);

  const handleZoomOut = useCallback(() => {
    setScale((s) => Math.max(0.5, Number((s - 0.2).toFixed(2))));
  }, []);

  const handlePageInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setPageInput(e.target.value);
  };

  const handlePageInputSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const page = parseInt(pageInput, 10);
    if (!isNaN(page) && page >= 1 && page <= numPages) {
      setCurrentPage(page);
    } else {
      setPageInput(String(currentPage));
    }
  };

  const handlePageInputBlur = () => {
    const page = parseInt(pageInput, 10);
    if (isNaN(page) || page < 1 || page > numPages) {
      setPageInput(String(currentPage));
    }
  };

  const jumpToPage = (page: number | string) => {
    const raw = typeof page === "number" ? page : Number(page);
    if (!Number.isFinite(raw)) return;
    const normalized = Math.round(raw);
    const bounded = numPages > 0 ? Math.min(Math.max(1, normalized), numPages) : Math.max(1, normalized);
    setCurrentPage(bounded);
    setPageInput(String(bounded));
    requestAnimationFrame(() => {
      if (viewerRef.current) {
        viewerRef.current.scrollTop = 0;
      }
    });
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      const isTyping =
        t &&
        (t.tagName === "INPUT" ||
          t.tagName === "TEXTAREA" ||
          t.isContentEditable);

      if (isTyping) return;

      if (e.key === "ArrowLeft") handlePrevPage();
      if (e.key === "ArrowRight") handleNextPage();
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handlePrevPage, handleNextPage]);

  useEffect(() => {
    setPageInput(String(currentPage));
    if (!isScrubbing) setSliderPage(currentPage);
    setNotePage(currentPage);
  }, [currentPage]);

  useEffect(() => {
    if (viewerRef.current) {
      viewerRef.current.scrollTop = 0;
    }
  }, [currentPage]);

  // highlight overlays removed

  useEffect(() => {
    if (numPages <= 0) return;
    const nextPage = Math.floor((currentPage - 1) / thumbsPerPage) + 1;
    setThumbPage(Math.min(nextPage, totalThumbPages));
  }, [currentPage, numPages, thumbsPerPage, totalThumbPages]);

  useEffect(() => {
    if (!viewerRef.current) return;

    const element = viewerRef.current;
    const updateWidth = () => {
      const next = Math.max(320, Math.floor(element.clientWidth - 32));
      setPageWidth(Math.min(next, 1100));
    };

    updateWidth();

    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", updateWidth);
      return () => window.removeEventListener("resize", updateWidth);
    }

    const observer = new ResizeObserver(() => updateWidth());
    observer.observe(element);

    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const memory = (navigator as any)?.deviceMemory;
    const isSmallScreen = window.innerWidth < 640;
    const lowMemory = typeof memory === "number" && memory <= 4;
    setIsLowMemoryMode(Boolean(lowMemory || isSmallScreen));
  }, []);

  const progressPercentage =
    numPages > 0 ? Math.round((currentPage / numPages) * 100) : 0;

  const handleAddNote = async () => {
    if (!materialId) return;
    const text = noteText.trim().slice(0, 2000);
    if (!text) return;
    const safePage = Number.isFinite(notePage)
      ? Math.min(Math.max(1, notePage), numPages || notePage || currentPage)
      : currentPage;
    try {
      const created = await api.readerNotes.create({ materialId, page: safePage, text });
      setNotes((prev) => [
        {
          id: created.id,
          materialId: created.material_id,
          page: created.page,
          text: created.text,
          createdAt: created.created_at,
          updatedAt: created.updated_at,
        },
        ...prev,
      ]);
      setNoteText("");
      setSidebarTab("notes");
    } catch {
      // keep silent for now
    }
  };

  const handleRemoveNote = async (id: string) => {
    if (!materialId) return;
    try {
      await api.readerNotes.remove(id);
      setNotes((prev) => prev.filter((note) => note.id !== id));
    } catch {
      // ignore remove errors
    }
  };


  if (isPageLoading) {
    return (
      <div className="fixed inset-0 bg-white flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-gray-400" />
      </div>
    );
  }

  if (error || !material) {
    return (
      <div className="fixed inset-0 bg-white flex items-center justify-center">
        <div className="text-center max-w-md px-6">
          <p className="text-gray-600 mb-4">{error ?? "Erro desconhecido."}</p>
          <Button
            variant="ghost"
            onClick={() => navigate(-1)}
            className="text-gray-700 hover:text-gray-900"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Voltar
          </Button>
        </div>
      </div>
    );
  }

  const OutlineTree = ({ items, level = 0 }: { items: OutlineItem[]; level?: number }) => (
    <div className={level > 0 ? "ml-4" : ""}>
      {items.map((item, idx) => (
        <div key={idx}>
          <button
            type="button"
            onMouseDown={(event) => {
              event.preventDefault();
              event.stopPropagation();
              jumpToPage(item.pageNumber);
            }}
            onClick={(event) => {
              event.preventDefault();
              event.stopPropagation();
              jumpToPage(item.pageNumber);
            }}
            className={`w-full text-left px-3 py-1.5 text-sm hover:bg-gray-100 transition-colors flex items-center justify-between group rounded ${
              currentPage === item.pageNumber ? "bg-blue-50 text-blue-700 font-medium" : "text-gray-700"
            }`}
          >
            <span className="flex-1 truncate pr-2">{item.title}</span>
            <span className={`text-xs tabular-nums shrink-0 ${
              currentPage === item.pageNumber ? "text-blue-600" : "text-gray-400"
            }`}>
              {item.pageNumber}
            </span>
          </button>
          {item.items && <OutlineTree items={item.items} level={level + 1} />}
        </div>
      ))}
    </div>
  );

  return (
    <ErrorBoundary>
      <div className="fixed inset-0 bg-gray-50 flex flex-col overflow-hidden">
        {/* Header */}
        <header className="h-16 border-b border-gray-200 bg-white flex items-center justify-between px-6 shrink-0 shadow-sm z-20">
          <div className="flex items-center gap-4 min-w-0 flex-1">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => navigate(-1)}
              className="text-gray-600 hover:text-gray-900 hover:bg-gray-100"
            >
              <ArrowLeft className="w-5 h-5" />
            </Button>

            <div className="h-8 w-px bg-gray-200" />

            <div className="min-w-0 flex-1">
              <h1 className="text-base font-semibold text-gray-900 truncate max-w-[280px] sm:max-w-[600px]">
                {material.title}
              </h1>
              <div className="text-xs text-gray-500 truncate max-w-[280px] sm:max-w-[600px] mt-0.5">
                {formatMaterialType(material.type)} • {material.course}
                {material.year ? ` • ${material.year}` : ""}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Page navigation */}
            <div className="hidden sm:flex items-center gap-1 bg-gray-50 rounded-lg px-1 py-1">
              <Button
                variant="ghost"
                size="icon"
                onClick={handlePrevPage}
                disabled={currentPage <= 1}
                className="h-8 w-8 text-gray-600 hover:text-gray-900 hover:bg-white disabled:opacity-40"
              >
                <ChevronLeft className="w-4 h-4" />
              </Button>

              <form onSubmit={handlePageInputSubmit} className="flex items-center gap-1.5 px-2">
                <Input
                  type="text"
                  value={pageInput}
                  onChange={handlePageInputChange}
                  onBlur={handlePageInputBlur}
                  className="w-14 h-8 text-sm text-center bg-white border-gray-200 text-gray-900 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 tabular-nums"
                />
                <span className="text-sm text-gray-400">/</span>
                <span className="text-sm text-gray-600 tabular-nums min-w-[2rem]">
                  {numPages || "—"}
                </span>
              </form>

              <Button
                variant="ghost"
                size="icon"
                onClick={handleNextPage}
                disabled={numPages <= 0 || currentPage >= numPages}
                className="h-8 w-8 text-gray-600 hover:text-gray-900 hover:bg-white disabled:opacity-40"
              >
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>

            <div className="block h-8 w-px bg-gray-200" />

            {/* Notes */}
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setSidebarTab("notes")}
              className="hidden sm:flex h-8 w-8 text-gray-600 hover:text-gray-900 hover:bg-gray-100"
            >
              <StickyNote className="w-4 h-4" />
            </Button>

            {/* Sidebar toggle */}
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="hidden sm:flex h-8 w-8 text-gray-600 hover:text-gray-900 hover:bg-gray-100"
            >
              {sidebarOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </Button>

          </div>
        </header>

        {/* Progress bar */}
        <div className="h-1 bg-gray-100 shrink-0">
          <div
            className="h-full bg-blue-600 transition-all duration-300"
            style={{ width: `${progressPercentage}%` }}
          />
        </div>

        {/* Main content */}
        <div className="flex-1 flex overflow-hidden relative">
          {/* PDF Viewer */}
          <div
            ref={viewerRef}
            className="flex-1 overflow-auto bg-gray-100 flex justify-center items-start min-h-[60vh]"
          >
            {isPdfLoading ? (
              <div className="flex items-center justify-center py-20">
                <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
              </div>
            ) : pdfError ? (
              <div className="flex flex-col items-center justify-center text-gray-500 py-20 px-6 text-center">
                <p className="text-sm">Não foi possível carregar o PDF.</p>
                {pdfErrorMessage && (
                  <p className="text-xs text-gray-400 mt-2 break-words">
                    {pdfErrorMessage}
                  </p>
                )}
              </div>
            ) : pdfUrl ? (
              <div className="py-8 px-4 max-w-full">
                <Document
                  file={pdfUrl}
                  options={documentOptions}
                  onLoadSuccess={onDocumentLoadSuccess}
                  onLoadError={onDocumentLoadError}
                  loading={
                    <div className="flex items-center justify-center py-20">
                      <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
                    </div>
                  }
                >
                  <div className="relative bg-white shadow-lg">
                    <Page
                      key={`${materialId}-${currentPage}-${scale}`}
                      pageNumber={currentPage}
                      width={pageWidth ?? undefined}
                      scale={scale}
                      renderTextLayer
                      renderAnnotationLayer={false}
                      devicePixelRatio={
                        typeof window !== "undefined"
                          ? Math.min(window.devicePixelRatio || 1, isLowMemoryMode ? 1.5 : 2)
                          : 1
                      }
                    />
                  </div>
                </Document>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center text-gray-500 py-20">
                <p className="text-sm">PDF indisponível.</p>
              </div>
            )}
          </div>

          {/* Sidebar */}
          {sidebarOpen && (
            <aside className="w-80 border-l border-gray-200 bg-white flex flex-col shrink-0 hidden sm:flex shadow-lg">
              <div className="flex border-b border-gray-200">
                <button
                  onClick={() => setSidebarTab("thumbnails")}
                  className={`flex-1 px-4 py-3 text-sm font-medium transition-all flex items-center justify-center gap-2 ${
                    sidebarTab === "thumbnails"
                      ? "text-blue-600 border-b-2 border-blue-600 bg-blue-50/50"
                      : "text-gray-600 hover:text-gray-900 hover:bg-gray-50"
                  } ${hideThumbnails ? "opacity-50 cursor-not-allowed" : ""}`}
                  disabled={hideThumbnails}
                >
                  <LayoutGrid className="w-4 h-4" />
                  Páginas
                </button>
                <button
                  onClick={() => setSidebarTab("outline")}
                  className={`flex-1 px-4 py-3 text-sm font-medium transition-all flex items-center justify-center gap-2 ${
                    sidebarTab === "outline"
                      ? "text-blue-600 border-b-2 border-blue-600 bg-blue-50/50"
                      : "text-gray-600 hover:text-gray-900 hover:bg-gray-50"
                  }`}
                >
                  <List className="w-4 h-4" />
                  Índice
                </button>
                <button
                  onClick={() => setSidebarTab("notes")}
                  className={`flex-1 px-4 py-3 text-sm font-medium transition-all flex items-center justify-center gap-2 ${
                    sidebarTab === "notes"
                      ? "text-blue-600 border-b-2 border-blue-600 bg-blue-50/50"
                      : "text-gray-600 hover:text-gray-900 hover:bg-gray-50"
                  }`}
                >
                  <StickyNote className="w-4 h-4" />
                  Notas
                </button>
              </div>

              <div className="flex-1 overflow-auto">
                {sidebarTab === "thumbnails" && !hideThumbnails ? (
                  pdfUrl ? (
                    <Document
                      file={pdfUrl}
                      options={thumbsOptions}
                    >
                      <div className="px-4 pt-4">
                        <div className="flex items-center justify-between text-xs text-gray-500">
                          <span>
                            {numPages === 0 ? "—" : `${(thumbPage - 1) * thumbsPerPage + 1}–${Math.min(thumbPage * thumbsPerPage, numPages)} de ${numPages}`}
                          </span>
                          <div className="flex items-center gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setThumbPage((p) => Math.max(1, p - 1))}
                              disabled={thumbPage <= 1}
                            >
                              Anterior
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setThumbPage((p) => Math.min(totalThumbPages, p + 1))}
                              disabled={thumbPage >= totalThumbPages}
                            >
                              Seguinte
                            </Button>
                          </div>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-3 p-4">
                        {Array.from(
                          {
                            length: Math.max(
                              0,
                              Math.min(numPages, thumbPage * thumbsPerPage) -
                                (thumbPage - 1) * thumbsPerPage
                            ),
                          },
                          (_, i) => (thumbPage - 1) * thumbsPerPage + i + 1
                        ).map((pageNum) => (
                          <button
                            key={pageNum}
                            onClick={() => jumpToPage(pageNum)}
                            className={`relative group rounded-lg overflow-hidden border-2 transition-all hover:scale-105 ${
                              pageNum === currentPage
                                ? "border-blue-500 ring-4 ring-blue-100 shadow-lg"
                                : "border-gray-200 hover:border-blue-300 shadow-sm hover:shadow-md"
                            }`}
                          >
                            <div className="bg-white">
                              <Page
                                pageNumber={pageNum}
                                width={140}
                                renderTextLayer={false}
                                renderAnnotationLayer={false}
                              />
                            </div>
                            <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/60 to-transparent py-2">
                              <span className={`block text-xs font-semibold text-white text-center tabular-nums ${
                                pageNum === currentPage ? "text-sm" : ""
                              }`}>
                                {pageNum}
                              </span>
                            </div>
                          </button>
                        ))}
                      </div>
                    </Document>
                  ) : (
                    <div className="p-4 text-center text-sm text-gray-400">
                      PDF indisponível.
                    </div>
                  )
                ) : sidebarTab === "notes" ? (
                  <div className="p-4 space-y-4">
                    <div className="space-y-2">
                      <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                        Nova nota
                      </p>
                      <div className="flex items-center gap-2">
                        <Input
                          value={notePage}
                          onChange={(e) => {
                            const next = Number(e.target.value);
                            setNotePage(Number.isNaN(next) ? 1 : next);
                          }}
                          className="w-20 h-9 text-sm text-center"
                          type="number"
                          min={1}
                          max={numPages || undefined}
                        />
                        <span className="text-xs text-gray-400">/ {numPages || "—"}</span>
                        <Button variant="outline" size="sm" onClick={() => setNotePage(currentPage)}>
                          Página atual
                        </Button>
                      </div>
                      <Textarea
                        value={noteText}
                        onChange={(e) => setNoteText(e.target.value)}
                        placeholder="Escreva uma nota rápida..."
                        className="min-h-[96px]"
                      />
                      <div className="flex items-center gap-2">
                        <Button size="sm" onClick={handleAddNote} disabled={!noteText.trim()}>
                          Guardar nota
                        </Button>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                        Notas guardadas
                      </p>
                      {notes.length === 0 ? (
                        <p className="text-sm text-gray-400">Sem notas ainda.</p>
                      ) : (
                        <div className="space-y-2">
                          {notes.map((note) => (
                            <div
                              key={note.id}
                              className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm"
                            >
                              <div className="flex items-center justify-between mb-1">
                                <button
                                  onClick={() => jumpToPage(note.page)}
                                  className="text-xs font-semibold text-blue-600 hover:text-blue-700"
                                >
                                  Página {note.page}
                                </button>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => handleRemoveNote(note.id)}
                                  className="h-7 w-7 text-gray-400 hover:text-red-600"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </div>
                              <p className="text-gray-700 whitespace-pre-wrap">{note.text}</p>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="p-3">
                    {hideThumbnails && sidebarTab === "thumbnails" && (
                      <div className="mb-4 rounded-md border border-gray-200 bg-gray-50 p-3 text-xs text-gray-500">
                        Miniaturas desativadas no mobile para melhor desempenho.
                      </div>
                    )}
                    {outline.length > 0 ? (
                      <OutlineTree items={outline} />
                    ) : (
                      <div className="flex flex-col items-center justify-center h-64 text-gray-400 text-sm px-4 text-center">
                        <List className="w-8 h-8 mb-2 opacity-50" />
                        <p>Este PDF não contém um índice navegável</p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </aside>
          )}
        </div>

        {/* Desktop zoom controls */}
        <div className="hidden sm:flex fixed bottom-4 right-4 z-30 bg-white/95 border border-gray-200 shadow-lg rounded-full px-2 py-1 items-center gap-1 backdrop-blur">
          <Button
            variant="ghost"
            size="icon"
            onClick={handleZoomOut}
            disabled={scale <= 0.5}
            className="h-9 w-9 text-gray-600 hover:text-gray-900 hover:bg-gray-50 disabled:opacity-40"
          >
            <ZoomOut className="w-4 h-4" />
          </Button>
          <span className="text-sm text-gray-600 w-14 text-center tabular-nums">
            {Math.round(scale * 100)}%
          </span>
          <Button
            variant="ghost"
            size="icon"
            onClick={handleZoomIn}
            disabled={scale >= 3}
            className="h-9 w-9 text-gray-600 hover:text-gray-900 hover:bg-gray-50 disabled:opacity-40"
          >
            <ZoomIn className="w-4 h-4" />
          </Button>
        </div>

        {/* Mobile bottom controls */}
        <div className="sm:hidden h-32 bg-white border-t border-gray-200 px-4 flex flex-col gap-3 justify-center shrink-0 shadow-lg">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => navigate(-1)}
              className="text-gray-600 hover:text-gray-900 h-10 w-10 flex-shrink-0"
            >
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={handlePrevPage}
              disabled={currentPage <= 1}
              className="text-gray-600 hover:text-gray-900 disabled:opacity-40 h-10 w-10 flex-shrink-0"
            >
              <ChevronLeft className="w-5 h-5" />
            </Button>
            <Slider
              value={[sliderPage]}
              min={1}
              max={numPages || 1}
              step={1}
              onValueChange={([v]) => {
                setIsScrubbing(true);
                setSliderPage(v);
                setPageInput(String(v));
              }}
              onValueCommit={([v]) => {
                setIsScrubbing(false);
                setCurrentPage(v);
                setPageInput(String(v));
              }}
              className="flex-1"
              disabled={numPages <= 0}
            />
            <Button
              variant="ghost"
              size="icon"
              onClick={handleNextPage}
              disabled={numPages <= 0 || currentPage >= numPages}
              className="text-gray-600 hover:text-gray-900 disabled:opacity-40 h-10 w-10 flex-shrink-0"
            >
              <ChevronRight className="w-5 h-5" />
            </Button>
          </div>
          <div className="flex items-center justify-between text-sm">
            <span className="text-gray-600 tabular-nums">
              Página {currentPage} de {numPages || "—"}
            </span>
            <span className="text-blue-600 font-semibold tabular-nums">{progressPercentage}%</span>
          </div>
          <div className="flex items-center justify-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              onClick={handleZoomOut}
              disabled={scale <= 0.5}
              className="text-gray-600 hover:text-gray-900 disabled:opacity-40 h-9 w-9"
            >
              <ZoomOut className="w-4 h-4" />
            </Button>
            <span className="text-sm text-gray-600 w-16 text-center tabular-nums">
              {Math.round(scale * 100)}%
            </span>
            <Button
              variant="ghost"
              size="icon"
              onClick={handleZoomIn}
              disabled={scale >= 3}
              className="text-gray-600 hover:text-gray-900 disabled:opacity-40 h-9 w-9"
            >
              <ZoomIn className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </div>
    </ErrorBoundary>
  );
}
