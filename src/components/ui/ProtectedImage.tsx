import { useEffect, useMemo, useState } from "react";
import type { ImgHTMLAttributes } from "react";

const blobCache = new Map<string, string>();

const getAuthToken = () => localStorage.getItem("auth_token");

type ProtectedImageProps = ImgHTMLAttributes<HTMLImageElement> & {
  src?: string;
};

export function ProtectedImage({ src, ...props }: ProtectedImageProps) {
  const [resolvedSrc, setResolvedSrc] = useState<string | undefined>(() => {
    if (!src) return undefined;
    if (src.startsWith("blob:") || src.startsWith("data:")) return src;
    return src.includes("/api/materials/") ? undefined : src;
  });

  const shouldFetch = useMemo(() => {
    if (!src) return false;
    if (src.startsWith("blob:") || src.startsWith("data:")) return false;
    return src.includes("/api/materials/");
  }, [src]);

  useEffect(() => {
    if (!src) {
      setResolvedSrc(undefined);
      return;
    }

    if (!shouldFetch) {
      setResolvedSrc(src);
      return;
    }

    const cached = blobCache.get(src);
    if (cached) {
      setResolvedSrc(cached);
      return;
    }

    const controller = new AbortController();
    const token = getAuthToken();
    fetch(src, {
      credentials: "include",
      signal: controller.signal,
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    })
      .then((res) => {
        if (!res.ok) {
          throw new Error("Failed to load protected image");
        }
        return res.blob();
      })
      .then((blob) => {
        const objectUrl = URL.createObjectURL(blob);
        blobCache.set(src, objectUrl);
        setResolvedSrc(objectUrl);
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setResolvedSrc(undefined);
        }
      });

    return () => {
      controller.abort();
    };
  }, [src, shouldFetch]);

  return <img src={resolvedSrc} {...props} />;
}
