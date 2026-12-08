import DOMPurify from "dompurify";
import type { BinaryFiles } from "@excalidraw/excalidraw/types";
import type { ExcalidrawElement } from "@excalidraw/excalidraw/element/types";

const ALLOWED_PROTOCOLS = new Set(["http:", "https:", "mailto:"]);
const ALLOWED_RASTER = new Set([
  "image/png",
  "image/jpeg",
  "image/gif",
  "image/webp",
  "image/bmp",
  "image/avif",
]);

function sanitizeText(text: string): string {
  // DOMPurify devolve HTML serializado (& vira &amp;), então leio o textContent
  // para não corromper textos como "a & b".
  const fragment = DOMPurify.sanitize(text, {
    ALLOWED_TAGS: [],
    ALLOWED_ATTR: [],
    RETURN_DOM_FRAGMENT: true,
  });
  return fragment?.textContent ?? "";
}

function sanitizeLink(link: string): string | null {
  try {
    const url = new URL(link);
    return ALLOWED_PROTOCOLS.has(url.protocol) ? link : null;
  } catch {
    return null;
  }
}

function sanitizeDataUrl(dataURL: string): string | null {
  try {
    const match = /^data:(image\/[a-z0-9.+-]+)(;base64)?,([\s\S]*)$/i.exec(dataURL);
    if (!match) return null;

    const [, mime, isBase64, payload] = match;
    const mimeType = mime.toLowerCase();

    if (mimeType === "image/svg+xml") {
      const svg = isBase64
        ? new TextDecoder().decode(Uint8Array.from(atob(payload), (c) => c.charCodeAt(0)))
        : decodeURIComponent(payload);

      const clean = DOMPurify.sanitize(svg, {
        USE_PROFILES: { svg: true, svgFilters: true },
      });
      if (!clean) return null;

      let binary = "";
      new TextEncoder().encode(clean).forEach((b) => (binary += String.fromCharCode(b)));
      return `data:image/svg+xml;base64,${btoa(binary)}`;
    }

    return ALLOWED_RASTER.has(mimeType) ? dataURL : null;
  } catch {
    return null;
  }
}

export function sanitizeElements(
  elements: readonly ExcalidrawElement[],
): ExcalidrawElement[] {
  return elements.map((el) => {
    const next = { ...el } as Record<string, unknown>;

    if (typeof next.link === "string") next.link = sanitizeLink(next.link);
    if (typeof next.text === "string") next.text = sanitizeText(next.text);
    if (typeof next.originalText === "string") {
      next.originalText = sanitizeText(next.originalText);
    }

    return next as unknown as ExcalidrawElement;
  });
}

export function sanitizeFiles(files: BinaryFiles): BinaryFiles {
  const result: BinaryFiles = {};
  for (const [id, file] of Object.entries(files)) {
    const dataURL = sanitizeDataUrl(file.dataURL);
    if (dataURL) result[id] = { ...file, dataURL: dataURL as typeof file.dataURL };
  }
  return result;
}