export interface DatasetFile {
  name: string;
  blob: Blob;
  type: 'image' | 'text' | 'unknown';
  baseName: string; // filename without extension
  extension: string;
}

export interface DatasetPair {
  baseName: string;
  image?: DatasetFile;
  text?: DatasetFile;
}

export interface ProcessingConfig {
  currentTrigger: string;
  newTrigger: string;
  generateMissingImages: boolean;
  referenceImageCount: number;
  generateMissingCaptions: boolean;
  renamingTemplate: string; // e.g., "${trigger_token} style ${index}"
}

export type Currency = 'MXN' | 'USD' | 'EUR';

export interface CostEstimation {
  estimatedCost: number;
  currency: Currency;
  captionCount: number;
  imageGenCount: number;
}

export interface ProcessingStats {
  totalFiles: number;
  pairsCount: number;
  orphanedImages: number;
  orphanedTexts: number;
  imagesToGenerate: number;
  captionsToGenerate: number;
}
