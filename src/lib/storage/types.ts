export type UploadKind = 'image' | 'model3d' | 'video';
export type UploadFolder = 'covers' | 'fragments' | 'models' | 'showreel' | 'profile';

export interface UploadIntentRequest {
  readonly kind: UploadKind;
  readonly folder: UploadFolder;
  readonly filename: string;
  readonly mimeType: string;
  readonly sizeBytes: number;
}

export interface UploadIntentResponse {
  readonly uploadToken: string;
  readonly uploadUrl: string;
  readonly method: 'PUT';
  readonly storageKey: string;
  readonly expiresAt: string;
}

export interface FinalizedUpload {
  readonly url: string;
  readonly storageKey: string;
  readonly sizeBytes: number;
  readonly mimeType: string;
}

export interface StorageProvider {
  createUploadIntent(req: UploadIntentRequest): Promise<UploadIntentResponse>;
  finalizeUpload(uploadToken: string): Promise<FinalizedUpload>;
  deleteAsset(storageKey: string): Promise<void>;
}
