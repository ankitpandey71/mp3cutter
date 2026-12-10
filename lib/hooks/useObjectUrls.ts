"use client";

import { useCallback, useEffect, useRef } from "react";

/**
 * Owns the blob: URLs a tool creates. Each preview is a full WAV held in
 * memory until its URL is revoked, so replacing a preview has to release the
 * old one — not wait for the page to unmount (the earlier behaviour leaked a
 * whole track per preview click).
 */
export const useObjectUrls = () => {
  const urlsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    const urls = urlsRef.current;
    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url));
      urls.clear();
    };
  }, []);

  const create = useCallback((blob: Blob): string => {
    const url = URL.createObjectURL(blob);
    urlsRef.current.add(url);
    return url;
  }, []);

  const revoke = useCallback((url: string | null | undefined): void => {
    if (!url || !urlsRef.current.has(url)) return;
    URL.revokeObjectURL(url);
    urlsRef.current.delete(url);
  }, []);

  return { create, revoke };
};
