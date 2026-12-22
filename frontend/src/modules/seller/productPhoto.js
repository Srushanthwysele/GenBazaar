export function encodeProductPhoto(source, width, height) {
  const scale = Math.min(1, 2048 / Math.max(width, height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  canvas.getContext("2d").drawImage(source, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error("Could not prepare this photo. Please retake it."));
    }, "image/jpeg", 0.9);
  });
}

export async function compressProductPhoto(file) {
  // Preserve transparency, animation and small gallery originals.
  if (file.type !== "image/jpeg" || file.size <= 2 * 1024 * 1024) return file;
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const blob = await encodeProductPhoto(image, image.naturalWidth, image.naturalHeight);
    return blob.size < file.size ? new File([blob], file.name, { type: blob.type }) : file;
  } catch {
    return file;
  } finally {
    URL.revokeObjectURL(url);
  }
}
