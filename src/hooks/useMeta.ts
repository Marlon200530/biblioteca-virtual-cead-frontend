import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { courses as fallbackCourses, years as fallbackYears } from "@/data/mockData";

type MetaState<T> = {
  data: T;
  isLoading: boolean;
  error: string | null;
};

export function useMeta() {
  const [courses, setCourses] = useState<MetaState<string[]>>({
    data: fallbackCourses,
    isLoading: true,
    error: null,
  });
  const [years, setYears] = useState<MetaState<number[]>>({
    data: fallbackYears,
    isLoading: true,
    error: null,
  });
  const [semesters, setSemesters] = useState<MetaState<number[]>>({
    data: [1, 2],
    isLoading: true,
    error: null,
  });
  const [academic, setAcademic] = useState<MetaState<{ currentSemester: number | null }>>({
    data: { currentSemester: null },
    isLoading: true,
    error: null,
  });

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const [coursesRes, yearsRes, semestersRes, academicRes] = await Promise.all([
          api.meta.courses().catch(() => null),
          api.meta.years().catch(() => null),
          api.meta.semesters().catch(() => null),
          api.meta.academic().catch(() => null),
        ]);

        if (cancelled) return;
        if (coursesRes && coursesRes.length) {
          setCourses({ data: coursesRes, isLoading: false, error: null });
        } else {
          setCourses((prev) => ({ ...prev, isLoading: false }));
        }
        if (yearsRes && yearsRes.length) {
          setYears({ data: yearsRes, isLoading: false, error: null });
        } else {
          setYears((prev) => ({ ...prev, isLoading: false }));
        }
        if (semestersRes && semestersRes.length) {
          setSemesters({ data: semestersRes, isLoading: false, error: null });
        } else {
          setSemesters((prev) => ({ ...prev, isLoading: false }));
        }
        if (academicRes && typeof academicRes.currentSemester === "number") {
          setAcademic({ data: academicRes, isLoading: false, error: null });
        } else {
          setAcademic((prev) => ({ ...prev, isLoading: false }));
        }
      } catch (err) {
        if (cancelled) return;
        setCourses((prev) => ({ ...prev, isLoading: false, error: "Erro ao carregar cursos." }));
        setYears((prev) => ({ ...prev, isLoading: false, error: "Erro ao carregar anos." }));
        setSemesters((prev) => ({ ...prev, isLoading: false, error: "Erro ao carregar semestres." }));
        setAcademic((prev) => ({ ...prev, isLoading: false, error: "Erro ao carregar semestre atual." }));
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, []);

  return {
    courses,
    years,
    semesters,
    academic,
  };
}
