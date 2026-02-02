import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Copy, FolderPlus, Share2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { MaterialGrid } from "@/components/library/MaterialGrid";
import { useCollections } from "@/hooks/useCollections";
import { useFavorites } from "@/hooks/useFavorites";
import { useAppContext } from "@/components/layout/AppShell";
import { encodeSharePayload } from "@/utils/collectionsStorage";

export default function Collections() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { collections, create, remove, removeMaterial, importShared, parseShared, refresh, isLoaded } = useCollections();
  const { isFavorite, toggleFavorite } = useFavorites();
  const { materials, getProgress } = useAppContext();
  const [newName, setNewName] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isWorking, setIsWorking] = useState(false);
  const [collectionQuery, setCollectionQuery] = useState("");
  const [sharedPayload, setSharedPayload] = useState<
    { name: string; description?: string; materialIds: string[] } | null
  >(null);

  useEffect(() => {
    if (!isLoaded) refresh();
  }, [isLoaded, refresh]);

  useEffect(() => {
    const share = searchParams.get("share");
    if (!share) {
      setSharedPayload(null);
      return;
    }
    const payload = parseShared(share);
    setSharedPayload(payload);
  }, [parseShared, searchParams]);

  useEffect(() => {
    const fromParam = searchParams.get("collection");
    if (fromParam) {
      setSelectedId(fromParam);
      return;
    }
    if (!selectedId && collections.length > 0) {
      setSelectedId(collections[0].id);
    }
  }, [collections, searchParams, selectedId]);

  const selected = useMemo(
    () => collections.find((item) => item.id === selectedId) ?? null,
    [collections, selectedId]
  );

  const filteredCollections = useMemo(() => {
    const q = collectionQuery.trim().toLowerCase();
    if (!q) return collections;
    return collections.filter((item) =>
      `${item.name} ${item.description ?? ""}`.toLowerCase().includes(q)
    );
  }, [collectionQuery, collections]);

  const materialsById = useMemo(() => {
    const map = new Map(materials.map((item) => [item.id, item]));
    return map;
  }, [materials]);

  const selectedMaterials = useMemo(() => {
    if (!selected) return [];
    return selected.materialIds
      .map((id) => materialsById.get(id))
      .filter((item): item is (typeof materials)[number] => Boolean(item));
  }, [materialsById, selected]);

  const handleCreate = async () => {
    const name = newName.trim();
    if (!name) return;
    try {
      setIsWorking(true);
      const collection = await create({ name });
      setNewName("");
      setSelectedId(collection.id);
      setSearchParams((prev) => {
        const next = new URLSearchParams(prev);
        next.set("collection", collection.id);
        next.delete("share");
        return next;
      });
      toast.success("Colecao criada com sucesso.");
    } catch {
      toast.error("Nao foi possivel criar a colecao.");
    } finally {
      setIsWorking(false);
    }
  };

  const handleSelect = (id: string) => {
    setSelectedId(id);
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.set("collection", id);
      next.delete("share");
      return next;
    });
  };

  const handleDelete = async () => {
    if (!selected) return;
    setIsWorking(true);
    try {
      await remove(selected.id);
      setSelectedId(null);
      setSearchParams((prev) => {
        const next = new URLSearchParams(prev);
        next.delete("collection");
        return next;
      });
      toast.success("Colecao removida.");
    } catch {
      toast.error("Nao foi possivel remover a colecao.");
    } finally {
      setIsWorking(false);
    }
  };

  const handleShare = () => {
    if (!selected) return;
    const payload = encodeSharePayload({
      name: selected.name,
      description: selected.description,
      materialIds: selected.materialIds,
    });
    const url = `${window.location.origin}/app/collections?share=${encodeURIComponent(payload)}`;
    const copyWithFallback = () => {
      try {
        const el = document.createElement("textarea");
        el.value = url;
        el.setAttribute("readonly", "true");
        el.style.position = "fixed";
        el.style.opacity = "0";
        document.body.appendChild(el);
        el.select();
        el.setSelectionRange(0, el.value.length);
        const ok = document.execCommand("copy");
        document.body.removeChild(el);
        if (ok) {
          toast.success("Link copiado para partilhar a colecao.");
          return true;
        }
      } catch {
        // fallback failed
      }
      toast.error("Nao foi possivel copiar o link.");
      return false;
    };

    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard
        .writeText(url)
        .then(() => toast.success("Link copiado para partilhar a colecao."))
        .catch(() => copyWithFallback());
    } else {
      copyWithFallback();
    }
  };

  const handleImportShared = async () => {
    if (!sharedPayload) return;
    setIsWorking(true);
    try {
      const collection = await importShared(sharedPayload);
      setSelectedId(collection.id);
      setSearchParams((prev) => {
        const next = new URLSearchParams(prev);
        next.set("collection", collection.id);
        next.delete("share");
        return next;
      });
      toast.success("Colecao importada com sucesso.");
    } catch {
      toast.error("Nao foi possivel importar a colecao.");
    } finally {
      setIsWorking(false);
    }
  };

  const handleRemoveItem = async (materialId: string) => {
    if (!selected) return;
    try {
      await removeMaterial(selected.id, materialId);
      toast.success("Material removido da colecao.");
    } catch {
      toast.error("Nao foi possivel remover o material.");
    }
  };

  return (
    <div className="space-y-8 animate-fade-in">
      <div>
        <h1 className="text-3xl font-bold text-foreground">Colecoes</h1>
        <p className="text-muted-foreground mt-1">
          Organize materiais por tema, curso ou uso pessoal.
        </p>
      </div>

      {sharedPayload && (
        <div className="rounded-xl border border-primary/30 bg-primary/5 p-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-semibold text-foreground">Colecao partilhada recebida</p>
            <p className="text-xs text-muted-foreground">
              {sharedPayload.name} · {sharedPayload.materialIds.length} material(is)
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="secondary" onClick={handleImportShared} disabled={isWorking}>
              Importar
            </Button>
            <Button
              variant="ghost"
              onClick={() => {
                setSearchParams((prev) => {
                  const next = new URLSearchParams(prev);
                  next.delete("share");
                  return next;
                });
              }}
            >
              Ignorar
            </Button>
          </div>
        </div>
      )}

      <section className="grid gap-6 lg:grid-cols-[280px_minmax(0,1fr)]">
        <div className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-xl border bg-card/60 p-4 shadow-sm space-y-3">
            <h2 className="text-sm font-semibold text-foreground">Nova colecao</h2>
            <Input
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Nome da colecao"
              className="bg-card"
              disabled={isWorking}
            />
            <Button onClick={handleCreate} className="w-full" variant="secondary" disabled={isWorking || !newName.trim()}>
              <FolderPlus className="mr-2 h-4 w-4" />
              Criar colecao
            </Button>
          </div>

          <div className="rounded-xl border bg-card/60 p-4 shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-foreground">Minhas colecoes</h2>
              <Badge variant="outline">{collections.length}</Badge>
            </div>
            <Input
              value={collectionQuery}
              onChange={(e) => setCollectionQuery(e.target.value)}
              placeholder="Filtrar colecoes..."
              className="bg-card"
              disabled={isWorking}
            />
            {filteredCollections.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                {collections.length === 0 ? "Crie uma colecao para comecar." : "Nenhuma colecao encontrada."}
              </p>
            ) : (
              <div className="space-y-2 max-h-[420px] overflow-auto pr-1">
                {filteredCollections.map((collection) => (
                  <button
                    key={collection.id}
                    type="button"
                    onClick={() => handleSelect(collection.id)}
                    className={`w-full rounded-lg border px-3 py-2 text-left text-sm transition ${
                      collection.id === selectedId
                        ? "border-primary/40 bg-primary/10"
                        : "border-border/60 bg-card/80 hover:border-primary/30"
                    }`}
                    disabled={isWorking}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-medium text-foreground">{collection.name}</span>
                      <span className="text-xs text-muted-foreground">
                        {collection.materialIds.length} itens
                      </span>
                    </div>
                    {collection.description && (
                      <p className="text-xs text-muted-foreground mt-1 line-clamp-1">
                        {collection.description}
                      </p>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="rounded-xl border bg-card/60 p-5 shadow-sm min-h-[360px]">
          {!selected ? (
            <div className="h-full flex items-center justify-center text-sm text-muted-foreground">
              Selecione uma colecao para ver os materiais.
            </div>
          ) : (
            <div className="space-y-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <h3 className="text-xl font-semibold text-foreground">{selected.name}</h3>
                  <p className="text-sm text-muted-foreground">
                    {selected.materialIds.length} material(is) · Atualizada em {new Date(selected.updatedAt).toLocaleDateString()}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Button variant="outline" size="sm" onClick={handleShare}>
                    <Share2 className="mr-2 h-4 w-4" />
                    Partilhar
                  </Button>
                  <Button variant="ghost" size="sm" onClick={handleShare} className="hidden">
                    <Copy className="mr-2 h-4 w-4" />
                    Copiar
                  </Button>
                  <Button variant="destructive" size="sm" onClick={handleDelete} disabled={isWorking}>
                    <Trash2 className="mr-2 h-4 w-4" />
                    Remover
                  </Button>
                </div>
              </div>

              <MaterialGrid
                materials={selectedMaterials}
                isLoading={false}
                error={null}
                emptyType="no-results"
                isFavorite={isFavorite}
                onToggleFavorite={toggleFavorite}
                onRemove={handleRemoveItem}
                removeLabel="Remover da colecao"
                getProgress={getProgress}
              />
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
