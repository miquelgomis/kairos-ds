"use client";

import * as React from "react";

/**
 * Preview URLs for File objects. Each file gets one URL, made on first use;
 * URLs of files that leave are revoked after the commit, and all of them on
 * unmount, so previews never leak memory.
 */
export function useObjectUrls(files: readonly (File | Blob | null | undefined)[]) {
  const cache = React.useRef(new Map<Blob, string>());
  const pending = React.useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const get = (file: Blob | null | undefined) => {
    if (!file || typeof URL === "undefined" || typeof URL.createObjectURL !== "function") return undefined;
    let url = cache.current.get(file);
    if (!url) {
      url = URL.createObjectURL(file);
      cache.current.set(file, url);
    }
    return url;
  };
  // Revoke the URLs of files that are gone.
  React.useEffect(() => {
    const live = new Set(files.filter(Boolean) as Blob[]);
    for (const [file, url] of cache.current) {
      if (!live.has(file)) {
        URL.revokeObjectURL(url);
        cache.current.delete(file);
      }
    }
  });
  // Revoke everything on unmount. Deferred, so a Strict Mode remount can keep them.
  React.useEffect(() => {
    clearTimeout(pending.current);
    const map = cache.current;
    return () => {
      pending.current = setTimeout(() => {
        for (const url of map.values()) URL.revokeObjectURL(url);
        map.clear();
      }, 0);
    };
  }, []);
  return get;
}

/** One preview URL for one file or blob; revoked when it changes and on unmount. */
export function useObjectUrl(file: File | Blob | null | undefined) {
  const get = useObjectUrls([file]);
  return get(file);
}
