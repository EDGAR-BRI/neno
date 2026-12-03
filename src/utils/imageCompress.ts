export interface CompressedPhotoResult {
  dataUrl: string;
  width: number;
  height: number;
  sizeKb: number;
}

export const MAX_RAW_FILE_BYTES = 15 * 1024 * 1024; // 15 MB
export const MAX_PHOTO_DATA_URL_LENGTH = 260_000; // ~195 KB binario

const TARGET_DATA_URL_LENGTH = 220_000;
const IMAGE_EXTENSIONS_RE = /\.(jpe?g|png|webp|gif|bmp|avif|heic|heif)$/i;

interface DecodedImage {
  source: CanvasImageSource;
  width: number;
  height: number;
  cleanup: () => void;
}

async function decodeImageFile(file: File): Promise<DecodedImage> {
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(file);
      return {
        source: bitmap,
        width: bitmap.width,
        height: bitmap.height,
        cleanup: () => bitmap.close()
      };
    } catch {
      // Fallback a Image element si el navegador no soporta este formato en createImageBitmap
    }
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('No se pudo leer la imagen seleccionada.'));
      el.src = objectUrl;
    });
    return {
      source: img,
      width: img.naturalWidth || img.width,
      height: img.naturalHeight || img.height,
      cleanup: () => URL.revokeObjectURL(objectUrl)
    };
  } catch (err) {
    URL.revokeObjectURL(objectUrl);
    throw err;
  }
}

function renderScaledJpeg(
  source: CanvasImageSource,
  srcWidth: number,
  srcHeight: number,
  maxSide: number,
  qualities: number[]
): { dataUrl: string; width: number; height: number } {
  const scale = Math.min(1, maxSide / Math.max(srcWidth, srcHeight));
  const width = Math.max(1, Math.round(srcWidth * scale));
  const height = Math.max(1, Math.round(srcHeight * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('No se pudo procesar la imagen en este navegador.');
  }

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, height);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(source, 0, 0, width, height);

  let dataUrl = '';
  for (const quality of qualities) {
    dataUrl = canvas.toDataURL('image/jpeg', quality);
    if (dataUrl.length <= TARGET_DATA_URL_LENGTH) {
      break;
    }
  }

  return { dataUrl, width, height };
}

/**
 * Redimensiona y comprime una foto de perfil en el cliente para que sea liviana
 * antes de enviarla al servidor.
 */
export async function compressProfilePhoto(file: File): Promise<CompressedPhotoResult> {
  const looksLikeImage =
    file.type.startsWith('image/') || (!file.type && IMAGE_EXTENSIONS_RE.test(file.name));

  if (!looksLikeImage) {
    throw new Error('Por favor selecciona un archivo de imagen válido (JPG, PNG o WebP).');
  }

  if (file.size > MAX_RAW_FILE_BYTES) {
    throw new Error('La imagen original supera los 15 MB. Elige una foto más pequeña.');
  }

  const decoded = await decodeImageFile(file);
  try {
    if (!decoded.width || !decoded.height) {
      throw new Error('La imagen no tiene dimensiones válidas.');
    }

    let result = renderScaledJpeg(
      decoded.source,
      decoded.width,
      decoded.height,
      640,
      [0.82, 0.72, 0.62, 0.52]
    );

    if (result.dataUrl.length > MAX_PHOTO_DATA_URL_LENGTH) {
      result = renderScaledJpeg(decoded.source, decoded.width, decoded.height, 480, [0.7, 0.58]);
    }

    if (!result.dataUrl.startsWith('data:image/jpeg;base64,')) {
      throw new Error('No se pudo convertir la foto a formato JPEG.');
    }

    if (result.dataUrl.length > MAX_PHOTO_DATA_URL_LENGTH) {
      throw new Error('La foto sigue siendo muy pesada. Intenta con otra imagen.');
    }

    const base64Length = result.dataUrl.length - result.dataUrl.indexOf(',') - 1;
    const sizeKb = Math.max(1, Math.round((base64Length * 3) / 4 / 1024));

    return {
      dataUrl: result.dataUrl,
      width: result.width,
      height: result.height,
      sizeKb
    };
  } finally {
    decoded.cleanup();
  }
}
