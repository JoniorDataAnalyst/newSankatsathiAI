/**
 * Client-side canvas image optimization and compact thumbnail generation.
 */

export const MAX_UPLOAD_BYTES = 25 * 1024 * 1024;
const AUTO_COMPRESS_THRESHOLD = 1.5 * 1024 * 1024;

function resizeViaCanvas(file, maxSide, quality) {
  return new Promise((resolve) => {
    const imgUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        let { width, height } = img;
        if (width > maxSide || height > maxSide) {
          const scale = maxSide / Math.max(width, height);
          width = Math.round(width * scale);
          height = Math.round(height * scale);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          URL.revokeObjectURL(imgUrl);
          return resolve(null);
        }
        ctx.drawImage(img, 0, 0, width, height);
        canvas.toBlob(
          (blob) => {
            URL.revokeObjectURL(imgUrl);
            resolve(blob || null);
          },
          'image/jpeg',
          quality
        );
      } catch {
        URL.revokeObjectURL(imgUrl);
        resolve(null);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(imgUrl);
      resolve(null);
    };
    img.src = imgUrl;
  });
}

export async function optimizeImageFile(file) {
  if (!file || file.size <= AUTO_COMPRESS_THRESHOLD || file.type === 'image/gif') {
    return file;
  }
  const blob = await resizeViaCanvas(file, 1920, 0.86);
  if (!blob || blob.size >= file.size) {
    return file;
  }
  const cleanName = (file.name || 'photo.jpg').replace(/\.[^.]+$/, '.jpg');
  return new File([blob], cleanName, { type: 'image/jpeg' });
}

export async function createThumbnailDataUrl(file) {
  if (!file || !file.type?.startsWith('image/')) return null;
  const blob = await resizeViaCanvas(file, 420, 0.68);
  if (!blob) return null;

  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = typeof reader.result === 'string' ? reader.result : null;
      resolve(result && result.length <= 85000 ? result : null);
    };
    reader.onerror = () => resolve(null);
    reader.readAsDataURL(blob);
  });
}
