import { useMemo } from "react";
import Reader from "@/pages/Reader";
import { AppContext, AppContextType } from "@/components/layout/AppShell";
import { isPublicMaterialType } from "@/utils/formatters";
import { usePublicMaterials } from "@/hooks/usePublicMaterials";

export default function PublicReaderRoute() {
  const { materials } = usePublicMaterials();
  const publicMaterials = useMemo(
    () => materials.filter((m) => isPublicMaterialType(m.type)),
    [materials]
  );

  const contextValue: AppContextType = {
    notifyReadingStart: () => {},
    notifyReadingComplete: () => {},
    notifyProgress: () => {},
    notifyAchievement: () => {},
    updateProgress: () => {},
    getProgress: () => undefined,
    getCompletedCount: () => 0,
    getInProgressCount: () => 0,
    getTotalReadingTime: () => 0,
    materials: publicMaterials,
    addMaterial: () => {
      throw new Error("Guest mode does not support material creation.");
    },
    updateMaterial: () => {},
    updateMaterialStatus: () => {},
    deleteMaterial: () => {},
    getActiveMaterials: () => publicMaterials,
    isAdmin: false,
  };

  return (
    <AppContext.Provider value={contextValue}>
      <Reader />
    </AppContext.Provider>
  );
}
