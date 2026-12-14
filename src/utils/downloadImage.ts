export async function downloadImageSafely({
  src,
  fileName,
  imgEl,
  mimeType = 'image/jpeg',
}: {
  src: string;
  fileName: string;
  imgEl?: HTMLImageElement | null;
  mimeType?: 'image/jpeg' | 'image/png';
}): Promise<boolean> {
  const triggerBlobDownload = (blob: Blob) => {
    const objectUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = objectUrl;
    link.download = fileName;
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    setTimeout(() => {
      document.body.removeChild(link);
      URL.revokeObjectURL(objectUrl);
    }, 1500);
  };

  const hasValidImageHeader = async (blob: Blob): Promise<boolean> => {
    if (blob.size < 16) return false;
    const head = new Uint8Array(await blob.slice(0, 8).arrayBuffer());
    const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
    const isPng =
      head[0] === 0x89 &&
      head[1] === 0x50 &&
      head[2] === 0x4e &&
      head[3] === 0x47;
    const isWebp =
      head[0] === 0x52 &&
      head[1] === 0x49 &&
      head[2] === 0x46 &&
      head[3] === 0x46;
    return isJpeg || isPng || isWebp;
  };

  // 1. Try direct fetch with credentials so proxy/auth cookies are preserved
  try {
    const res = await fetch(src, { credentials: 'include' });
    if (res.ok) {
      const blob = await res.blob();
      if (await hasValidImageHeader(blob)) {
        triggerBlobDownload(blob);
        return true;
      }
    }
  } catch {
    // Fall through to canvas export
  }

  // 2. Fallback: export pixels directly from the already-rendered <img> element
  if (imgEl && imgEl.complete && imgEl.naturalWidth > 0 && imgEl.naturalHeight > 0) {
    try {
      const canvas = document.createElement('canvas');
      canvas.width = imgEl.naturalWidth;
      canvas.height = imgEl.naturalHeight;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(imgEl, 0, 0);
        const canvasBlob = await new Promise<Blob | null>((resolve) =>
          canvas.toBlob((b) => resolve(b), mimeType, 0.95)
        );
        if (canvasBlob && canvasBlob.size > 0) {
          triggerBlobDownload(canvasBlob);
          return true;
        }
      }
    } catch {
      // Fall through
    }
  }

  return false;
}
