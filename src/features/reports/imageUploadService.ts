import { Platform } from 'react-native';
import * as ImagePicker from 'expo-image-picker';

export const MAX_REPORT_IMAGES = 3;
export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export type ImageUploadStatus = 'uploading' | 'uploaded' | 'failed';

export interface ReportImageAttachment {
  id: string;
  localUri: string;
  uploadedUrl?: string;
  fileName?: string;
  fileSizeBytes?: number;
  status: ImageUploadStatus;
  usingLocalFallback?: boolean;
  errorMessage?: string;
}

export interface PickImageResult {
  cancelled?: boolean;
  error?: string;
  asset?: ImagePicker.ImagePickerAsset;
}

export function formatBytes(bytes?: number): string {
  if (!bytes || bytes <= 0) {
    return 'Unknown size';
  }
  if (bytes < 1024) {
    return `${bytes} B`;
  }
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(0)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function isCameraCaptureAvailable(): boolean {
  // Web browsers inside Expo typically lack reliable native camera capture
  return Platform.OS !== 'web';
}

async function resolveAssetSizeBytes(
  asset: ImagePicker.ImagePickerAsset
): Promise<number | undefined> {
  if (typeof asset.fileSize === 'number' && asset.fileSize > 0) {
    return asset.fileSize;
  }

  try {
    const response = await fetch(asset.uri);
    const blob = await response.blob();
    if (typeof blob.size === 'number' && blob.size > 0) {
      return blob.size;
    }
  } catch {
    // Ignore when local file URI cannot be fetched via fetch()
  }

  return undefined;
}

export async function validateImageAsset(
  asset: ImagePicker.ImagePickerAsset
): Promise<{ valid: boolean; fileSizeBytes?: number; error?: string }> {
  const fileSizeBytes = await resolveAssetSizeBytes(asset);

  if (
    typeof fileSizeBytes === 'number' &&
    fileSizeBytes > MAX_IMAGE_SIZE_BYTES
  ) {
    return {
      valid: false,
      fileSizeBytes,
      error: `Selected image is ${formatBytes(fileSizeBytes)}. Maximum allowed size is 5 MB.`,
    };
  }

  return { valid: true, fileSizeBytes };
}

export async function pickImageFromGallery(): Promise<PickImageResult> {
  try {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      return {
        error:
          'Photo library permission was denied. Enable it in device settings to select images.',
      };
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      quality: 0.8,
    });

    if (result.canceled || !result.assets?.[0]) {
      return { cancelled: true };
    }

    return { asset: result.assets[0] };
  } catch {
    return {
      error: 'Unable to open photo library on this device.',
    };
  }
}

export async function captureImageWithCamera(): Promise<PickImageResult> {
  if (!isCameraCaptureAvailable()) {
    return {
      error:
        'Camera capture is unavailable in this environment. Please choose a photo from your gallery instead.',
    };
  }

  try {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      return {
        error:
          'Camera permission was denied. You can enable it in settings or choose an image from your gallery.',
      };
    }

    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      quality: 0.8,
    });

    if (result.canceled || !result.assets?.[0]) {
      return { cancelled: true };
    }

    return { asset: result.assets[0] };
  } catch {
    return {
      error:
        'Camera is unavailable on this device/simulator. Please select a photo from your gallery.',
    };
  }
}

/**
 * Uploads an image attachment to remote storage (simulated async pipeline).
 * Ready to swap with a pre-signed S3/R2 upload call when backend is connected.
 */
export async function uploadReportImage(
  localUri: string
): Promise<{ uploadedUrl: string }> {
  await new Promise((resolve) => setTimeout(resolve, 650));

  if (!localUri || localUri.trim().length === 0) {
    throw new Error('Invalid image URI.');
  }

  if (localUri.includes('simulate-upload-error')) {
    throw new Error('Network unavailable while uploading photo.');
  }

  return { uploadedUrl: localUri };
}
