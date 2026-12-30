const MAX_SIDE_PX = 900;
const INITIAL_QUALITY = 0.6;
const TARGET_MAX_BYTES = 80 * 1024;
const MIN_QUALITY = 0.44;
const FALLBACK_MAX_SIDE_PX = 760;

export type ComprobanteComprimido = {
  blob: Blob;
  sizeBytes: number;
  width: number;
  height: number;
  quality: number;
  mimeType: "image/webp";
};

function calcularDimensiones(width: number, height: number, maxSide: number) {
  const mayor = Math.max(width, height);
  if (mayor <= maxSide) return { width, height };
  const ratio = maxSide / mayor;
  return {
    width: Math.max(1, Math.round(width * ratio)),
    height: Math.max(1, Math.round(height * ratio)),
  };
}

function canvasToWebp(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error("No se pudo convertir la imagen a WebP."));
          return;
        }
        resolve(blob);
      },
      "image/webp",
      quality
    );
  });
}

async function cargarImagen(file: File): Promise<{
  width: number;
  height: number;
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void;
  cleanup: () => void;
}> {
  if (typeof createImageBitmap === "function") {
    try {
      const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
      return {
        width: bitmap.width,
        height: bitmap.height,
        draw: (ctx, w, h) => ctx.drawImage(bitmap, 0, 0, w, h),
        cleanup: () => bitmap.close(),
      };
    } catch {
      /* fallback a HTMLImageElement */
    }
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("No se pudo leer la imagen seleccionada."));
      el.src = objectUrl;
    });
    return {
      width: img.naturalWidth || img.width,
      height: img.naturalHeight || img.height,
      draw: (ctx, w, h) => ctx.drawImage(img, 0, 0, w, h),
      cleanup: () => URL.revokeObjectURL(objectUrl),
    };
  } catch (err) {
    URL.revokeObjectURL(objectUrl);
    throw err;
  }
}

/**
 * Comprime la imagen en el navegador a WebP (lado mayor <= 900 px, calidad inicial 0.60).
 * Si el archivo supera 80 KB, reduce ligeramente la calidad (y si es necesario el lado mayor
 * hasta 760 px) procurando mantener legibles monto, fecha y número de operación.
 */
export async function comprimirComprobanteWebp(file: File): Promise<ComprobanteComprimido> {
  const fuente = await cargarImagen(file);
  try {
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("El navegador no pudo procesar la imagen.");

    const renderizar = async (maxSide: number, quality: number) => {
      const dims = calcularDimensiones(fuente.width, fuente.height, maxSide);
      canvas.width = dims.width;
      canvas.height = dims.height;
      ctx.clearRect(0, 0, dims.width, dims.height);
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(0, 0, dims.width, dims.height);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      fuente.draw(ctx, dims.width, dims.height);
      const blob = await canvasToWebp(canvas, quality);
      return { blob, width: dims.width, height: dims.height, quality };
    };

    let mejor = await renderizar(MAX_SIDE_PX, INITIAL_QUALITY);
    if (mejor.blob.size > TARGET_MAX_BYTES) {
      for (const quality of [0.54, 0.48, MIN_QUALITY]) {
        const intento = await renderizar(MAX_SIDE_PX, quality);
        if (intento.blob.size < mejor.blob.size) mejor = intento;
        if (mejor.blob.size <= TARGET_MAX_BYTES) break;
      }
    }
    if (mejor.blob.size > TARGET_MAX_BYTES) {
      for (const quality of [0.56, 0.5, MIN_QUALITY]) {
        const intento = await renderizar(FALLBACK_MAX_SIDE_PX, quality);
        if (intento.blob.size < mejor.blob.size) mejor = intento;
        if (mejor.blob.size <= TARGET_MAX_BYTES) break;
      }
    }

    return {
      blob: mejor.blob,
      sizeBytes: mejor.blob.size,
      width: mejor.width,
      height: mejor.height,
      quality: mejor.quality,
      mimeType: "image/webp",
    };
  } finally {
    fuente.cleanup();
  }
}

export function formatKB(bytes: number) {
  const kb = bytes / 1024;
  return kb < 10 ? `${kb.toFixed(1)} KB` : `${Math.round(kb)} KB`;
}
