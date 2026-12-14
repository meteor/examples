import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';
import { Capacitor } from '@capacitor/core';
import { MAX_PHOTO_DATA_URL_LENGTH } from '../../api/reports/schema';

export async function readEvidencePhoto(file) {
  const image = await createImageBitmap(file);
  try {
    const canvas = document.createElement('canvas');
    let scale = Math.min(1, 1200 / Math.max(image.width, image.height));
    // Keep ordinary camera photos within the report's DDP payload limit.
    while (true) {
      canvas.width = Math.max(1, Math.round(image.width * scale));
      canvas.height = Math.max(1, Math.round(image.height * scale));
      const context = canvas.getContext('2d');
      context.fillStyle = '#fff';
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
      if (dataUrl.length <= MAX_PHOTO_DATA_URL_LENGTH) return dataUrl;
      scale *= 0.75;
    }
  } finally {
    image.close();
  }
}

export async function capturePhoto({ capacitor = Capacitor, camera = Camera } = {}) {
  if (!capacitor.isNativePlatform()) {
    return { dataUrl: null, source: 'file-input' };
  }

  const photo = await camera.getPhoto({
    quality: 70,
    resultType: CameraResultType.DataUrl,
    source: CameraSource.Prompt,
  });

  return {
    dataUrl: photo.dataUrl || null,
    source: 'camera',
  };
}
