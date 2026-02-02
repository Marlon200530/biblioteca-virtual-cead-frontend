import { useEffect, useMemo, useState } from "react";
import { BookmarkPlus, FolderPlus, Minus, Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useCollections } from "@/hooks/useCollections";

interface AddToCollectionDialogProps {
  materialId: string;
  materialTitle: string;
}

export function AddToCollectionDialog({ materialId, materialTitle }: AddToCollectionDialogProps) {
  const { collections, create, addMaterial, removeMaterial, isInCollection, refresh, isLoaded, isLoading } = useCollections();
  const [open, setOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [isWorking, setIsWorking] = useState(false);

  useEffect(() => {
    if (open) refresh();
  }, [open, refresh]);

  const inCollections = useMemo(
    () => collections.filter((collection) => isInCollection(collection.id, materialId)),
    [collections, isInCollection, materialId]
  );

  const handleCreate = async () => {
    const name = newName.trim();
    if (!name) return;
    try {
      setIsWorking(true);
      const collection = await create({ name });
      await addMaterial(collection.id, materialId);
      setNewName("");
      toast.success("Material adicionado a nova colecao.");
    } finally {
      setIsWorking(false);
    }
  };

  const handleToggle = async (collectionId: string) => {
    setIsWorking(true);
    try {
      if (isInCollection(collectionId, materialId)) {
        await removeMaterial(collectionId, materialId);
        toast.message("Removido da colecao.");
        return;
      }
      await addMaterial(collectionId, materialId);
      toast.success("Material adicionado a colecao.");
    } finally {
      setIsWorking(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="absolute top-3 right-12 h-8 w-8 rounded-full bg-card/80 backdrop-blur-sm"
          aria-label="Adicionar a colecao"
        >
          <BookmarkPlus className="h-4 w-4" />
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Adicionar a colecao</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="rounded-md border border-border/60 bg-muted/40 p-3 text-sm text-muted-foreground">
            {materialTitle}
          </div>

          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Nova colecao</p>
            <div className="flex gap-2">
          <Input
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Nome da colecao"
            disabled={isWorking}
          />
          <Button type="button" variant="secondary" onClick={handleCreate} disabled={isWorking || !newName.trim()}>
            <FolderPlus className="mr-2 h-4 w-4" />
            Criar
          </Button>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Suas colecoes
              </p>
              {inCollections.length > 0 && (
                <span className="text-xs text-muted-foreground">
                  Em {inCollections.length} colecao(oes)
                </span>
              )}
            </div>
            {isLoading && !isLoaded ? (
              <p className="text-sm text-muted-foreground">A carregar coleções...</p>
            ) : collections.length === 0 ? (
              <p className="text-sm text-muted-foreground">Crie a primeira colecao para organizar.</p>
            ) : (
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {collections.map((collection) => {
                  const selected = isInCollection(collection.id, materialId);
                  return (
                    <button
                      key={collection.id}
                      type="button"
                      onClick={() => handleToggle(collection.id)}
                      className="w-full rounded-md border border-border/60 bg-card/70 px-3 py-2 text-left text-sm transition hover:border-primary/40 disabled:opacity-60"
                      disabled={isWorking}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-medium text-foreground">{collection.name}</span>
                        {selected ? (
                          <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                            <Minus className="h-3 w-3" />
                            Remover
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                            <Plus className="h-3 w-3" />
                            Adicionar
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">
                        {collection.materialIds.length} material(is)
                      </p>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
