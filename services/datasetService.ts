import JSZip from 'jszip';
import { DatasetFile, DatasetPair, ProcessingConfig, ProcessingStats } from '../types';
import { SUPPORTED_IMAGE_EXT, SUPPORTED_TEXT_EXT } from '../constants';
import { GeminiService } from './geminiService';

// Helper to read blob as base64 without prefix
const blobToBase64 = (blob: Blob): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = reader.result as string;
      // Remove data:image/xxx;base64,
      resolve(result.split(',')[1]); 
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
};

const readFileAsText = (blob: Blob): Promise<string> => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = reject;
        reader.readAsText(blob);
    });
};

// Native download implementation
const saveBlob = (blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
};

// Helper to get MIME type from extension
const getMimeType = (ext: string): string => {
    switch (ext.toLowerCase()) {
        case 'png': return 'image/png';
        case 'jpg':
        case 'jpeg': return 'image/jpeg';
        case 'webp': return 'image/webp';
        case 'txt':
        case 'caption': return 'text/plain';
        default: return '';
    }
};

export const parseZip = async (file: File): Promise<DatasetPair[]> => {
  const zip = await JSZip.loadAsync(file);
  const files: DatasetFile[] = [];

  for (const [relativePath, zipEntry] of Object.entries(zip.files)) {
    // Explicitly cast to any to avoid TS errors with JSZip types
    const entry = zipEntry as any;
    if (entry.dir) continue;
    if (relativePath.startsWith('__MACOSX') || relativePath.includes('.DS_Store')) continue;

    const name = relativePath.split('/').pop() || relativePath;
    const lastDot = name.lastIndexOf('.');
    const baseName = lastDot !== -1 ? name.substring(0, lastDot) : name;
    const ext = lastDot !== -1 ? name.substring(lastDot + 1).toLowerCase() : '';

    let type: DatasetFile['type'] = 'unknown';
    if (SUPPORTED_IMAGE_EXT.includes(ext)) type = 'image';
    if (SUPPORTED_TEXT_EXT.includes(ext)) type = 'text';

    if (type !== 'unknown') {
      const mimeType = getMimeType(ext);
      const rawBlob = await entry.async('blob');
      // Create a new blob with the correct type if it's missing or incorrect
      const blob = mimeType ? rawBlob.slice(0, rawBlob.size, mimeType) : rawBlob;
      
      files.push({ name, blob, type, baseName, extension: ext });
    }
  }

  // Group by baseName
  const pairsMap = new Map<string, DatasetPair>();
  
  files.forEach(f => {
    if (!pairsMap.has(f.baseName)) {
      pairsMap.set(f.baseName, { baseName: f.baseName });
    }
    const pair = pairsMap.get(f.baseName)!;
    if (f.type === 'image') pair.image = f;
    if (f.type === 'text') pair.text = f;
  });

  const pairs = Array.from(pairsMap.values());
  
  // Validation: Must have at least one image
  if (!pairs.some(p => !!p.image)) {
    throw new Error('NO_IMAGES_FOUND');
  }

  return pairs;
};

export const calculateStats = (pairs: DatasetPair[], config: ProcessingConfig): ProcessingStats => {
    let imagesToGenerate = 0;
    let captionsToGenerate = 0;
    let orphanedImages = 0;
    let orphanedTexts = 0;

    pairs.forEach(p => {
        if (p.image && !p.text) {
            orphanedImages++;
            if (config.generateMissingCaptions) captionsToGenerate++;
        }
        if (!p.image && p.text) {
            orphanedTexts++;
            if (config.generateMissingImages) imagesToGenerate++;
        }
    });

    return {
        totalFiles: pairs.length * 2, // approximate
        pairsCount: pairs.filter(p => p.image && p.text).length,
        orphanedImages,
        orphanedTexts,
        imagesToGenerate,
        captionsToGenerate
    };
};

export const processDataset = async (
    pairs: DatasetPair[],
    config: ProcessingConfig,
    apiKey: string,
    lang: 'es' | 'en',
    onProgress: (progress: number, msg: string) => void
): Promise<void> => {
    const gemini = new GeminiService(apiKey);
    const validPairs: DatasetPair[] = [];
    
    // Get all available images for reference if needed
    const availableImages = pairs.filter(p => !!p.image).map(p => p.image!);

    let processedCount = 0;
    const totalPairs = pairs.length;

    for (const pair of pairs) {
        processedCount++;
        // Calculate progress up to 80% for the main loop
        const currentProgress = Math.round((processedCount / totalPairs) * 80);
        onProgress(currentProgress, `Processing ${pair.baseName} (${processedCount}/${totalPairs})`);
        
        let currentTextContent = "";
        
        // 1. Handle Text Content Update (Read & Replace Trigger)
        if (pair.text) {
            currentTextContent = await readFileAsText(pair.text.blob);
            
            // Replace exact match inside the text content
            if (config.currentTrigger && config.newTrigger) {
                // Escape special regex chars in trigger token just in case
                const escapedTrigger = config.currentTrigger.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
                // Use word boundary for exact match logic, ensure global replacement
                const regex = new RegExp(`\\b${escapedTrigger}\\b`, 'g'); 
                currentTextContent = currentTextContent.replace(regex, config.newTrigger);
            }
        }

        // 2. Logic for Orphaned Image (Missing Text)
        if (pair.image && !pair.text) {
            if (config.generateMissingCaptions) {
                const b64 = await blobToBase64(pair.image.blob);
                currentTextContent = await gemini.generateCaption(b64, pair.image.blob.type, config.newTrigger, lang);
                // Create virtual text file
                const textBlob = new Blob([currentTextContent], { type: 'text/plain' });
                pair.text = {
                    name: `${pair.baseName}.txt`,
                    baseName: pair.baseName,
                    extension: 'txt',
                    type: 'text',
                    blob: textBlob
                };
            } else {
                // Keep the image even if we don't generate caption
            }
        }

        // 3. Logic for Orphaned Text (Missing Image)
        if (!pair.image && pair.text) {
            if (config.generateMissingImages) {
                // Select N random reference images
                const refCount = Math.min(config.referenceImageCount, availableImages.length);
                const shuffled = availableImages.sort(() => 0.5 - Math.random());
                const selectedRefs = shuffled.slice(0, refCount);
                
                const refData = await Promise.all(selectedRefs.map(async img => ({
                    data: await blobToBase64(img.blob),
                    mimeType: img.blob.type
                })));

                // Ensure prompt has new trigger (already done in step 1)
                const generatedImg = await gemini.generateImageFromText(
                    currentTextContent, 
                    refData, 
                    config.newTrigger
                );
                
                if (generatedImg) {
                    // Convert b64 back to blob
                    const byteCharacters = atob(generatedImg.data);
                    const byteNumbers = new Array(byteCharacters.length);
                    for (let i = 0; i < byteCharacters.length; i++) {
                        byteNumbers[i] = byteCharacters.charCodeAt(i);
                    }
                    const byteArray = new Uint8Array(byteNumbers);
                    const imgBlob = new Blob([byteArray], { type: generatedImg.mimeType });

                    pair.image = {
                        name: `${pair.baseName}.png`,
                        baseName: pair.baseName,
                        extension: 'png',
                        type: 'image',
                        blob: imgBlob
                    };
                }
            } else {
                // "Si el checkbox no está activo entonces se debe eliminar ese .txt del dataset"
                continue; 
            }
        }

        // Update text blob if content changed
        if (pair.text && currentTextContent) {
            pair.text.blob = new Blob([currentTextContent], { type: 'text/plain' });
        }

        if (pair.image || pair.text) {
            validPairs.push(pair);
        }
    }

    // 4. Renaming Strategy (Files & Filenames)
    onProgress(85, 'Renaming files...');
    const zip = new JSZip();
    const usedNames = new Set<string>();
    
    let indexCounter = 1;

    for (const pair of validPairs) {
        let newBaseName = pair.baseName;

        // Apply Renaming if template exists
        if (config.renamingTemplate && config.renamingTemplate.trim() !== '') {
            const idxStr = indexCounter.toString().padStart(4, '0');
            const triggerToUse = config.newTrigger || config.currentTrigger || 'trigger';
            
            newBaseName = config.renamingTemplate
                .replace(/\$\{trigger_token\}/g, triggerToUse)
                .replace(/\$\{index\}/g, idxStr);

            // Handle duplicates
            if (usedNames.has(newBaseName)) {
                const randomSuffix = Math.random().toString(36).substring(2, 7);
                newBaseName = `${newBaseName}_${randomSuffix}`;
            }
            
            usedNames.add(newBaseName);
            indexCounter++;
        } else if (config.currentTrigger && config.newTrigger) {
             // Basic renaming: Replace current trigger with new trigger in the filename
             const escapedTrigger = config.currentTrigger.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
             const regex = new RegExp(escapedTrigger, 'g');
             newBaseName = newBaseName.replace(regex, config.newTrigger);
        }

        // Add to Zip
        if (pair.image) {
            zip.file(`${newBaseName}.${pair.image.extension}`, pair.image.blob);
        }
        if (pair.text) {
            zip.file(`${newBaseName}.${pair.text.extension}`, pair.text.blob);
        }
    }

    // 5. Generate output zip
    onProgress(95, 'Compressing final dataset...');
    const content = await zip.generateAsync({ type: 'blob' });
    onProgress(100, 'Done');
    saveBlob(content, 'processed_dataset.zip');
};