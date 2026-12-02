const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_RAW_FILE_BYTES = 15 * 1024 * 1024; // 15 MB pre-compression limit
const MAX_DIMENSION = 1024;

export function validateImageFile(file) {
  if (!file) {
    throw new Error('No file selected.');
  }
  if (!file.type || !file.type.startsWith('image/')) {
    throw new Error('Please choose an image file (JPEG, PNG, or WebP).');
  }
  if (file.size > MAX_RAW_FILE_BYTES) {
    throw new Error('Image file is larger than 15 MB. Please choose a smaller photo.');
  }
}

/**
 * Resize and compress an image file client-side to max 1024px on the longest edge.
 */
export async function compressImage(file) {
  validateImageFile(file);

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not decode this image file.'));
      el.src = objectUrl;
    });

    const scale = Math.min(1, MAX_DIMENSION / Math.max(img.width, img.height));
    const width = Math.max(1, Math.round(img.width * scale));
    const height = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0, width, height);

    const outputMime = 'image/jpeg';
    const dataUrl = canvas.toDataURL(outputMime, 0.82);
    const base64 = dataUrl.split(',')[1] || '';

    return {
      previewUrl: dataUrl,
      base64,
      mimeType: outputMime,
      width,
      height,
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
