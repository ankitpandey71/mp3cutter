"use client";

import { useEffect } from "react";

/**
 * Stops the browser from navigating to a file that's dropped outside a drop
 * target — which would replace the page (and any edit in progress) with the
 * raw audio file. Tools that want the drop register their own handler.
 */
const DropGuard = () => {
  useEffect(() => {
    const guard = (e: DragEvent): void => {
      if (!Array.from(e.dataTransfer?.types ?? []).includes("Files")) return;
      e.preventDefault();
      if (e.type === "dragover" && e.dataTransfer) e.dataTransfer.dropEffect = "none";
    };
    window.addEventListener("dragover", guard);
    window.addEventListener("drop", guard);
    return () => {
      window.removeEventListener("dragover", guard);
      window.removeEventListener("drop", guard);
    };
  }, []);

  return null;
};

export default DropGuard;
