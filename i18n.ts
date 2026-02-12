type Language = 'en' | 'es';

const translations = {
  en: {
    title: "LoRA Dataset Prepper",
    subtitle: "Clean, augment, and format your training data with Gemini AI",
    uploadTitle: "Upload Dataset (.zip)",
    uploadDesc: "Drag & drop or click to select",
    uploadError: "No images found in the uploaded zip file.",
    configTitle: "Configuration",
    currTrigger: "Current Trigger Token",
    currTriggerPh: "e.g., ohwx man",
    newTrigger: "New Trigger Token",
    newTriggerPh: "e.g., sks man",
    genImages: "Generate Missing Images",
    refImages: "Reference Images Count",
    genCaptions: "Generate Missing Captions",
    renameTitle: "Renaming Pattern",
    renamePh: "e.g., ${trigger_token} portrait ${index}",
    renameHint: "Leave empty to keep original names. Use ${trigger_token} and ${index}.",
    budgetTitle: "Estimated Budget",
    processBtn: "Process Dataset",
    processing: "Processing...",
    apiKeyLabel: "Gemini API Key",
    apiKeyPh: "Enter your API Key (Overrides env)",
    orphanedTxt: "Orphaned .txt files",
    orphanedImg: "Orphaned Images",
    estCost: "Estimated Cost",
    currency: "Currency",
    download: "Download Result",
    completed: "Processing Complete!",
    analyzing: "Analyzing Zip...",
    noApiKey: "Please provide an API Key.",
    validationError: "Validation Error",
    renamingError: "Renaming pattern must include ${trigger_token} and ${index} if provided.",
    pairsFound: "Pairs Found",
  },
  es: {
    title: "Preparador de Dataset LoRA",
    subtitle: "Limpia, aumenta y formatea tus datos de entrenamiento con Gemini AI",
    uploadTitle: "Subir Dataset (.zip)",
    uploadDesc: "Arrastra y suelta o haz clic para seleccionar",
    uploadError: "No se encontraron imágenes en el archivo zip.",
    configTitle: "Configuración",
    currTrigger: "Trigger Token Actual",
    currTriggerPh: "ej. ohwx hombre",
    newTrigger: "Nuevo Trigger Token",
    newTriggerPh: "ej. sks hombre",
    genImages: "Generar Imágenes Faltantes",
    refImages: "Cant. Imágenes de Referencia",
    genCaptions: "Generar Captions Faltantes",
    renameTitle: "Patrón de Renombrado",
    renamePh: "ej. ${trigger_token} retrato ${index}",
    renameHint: "Dejar vacío para mantener nombres originales. Usa ${trigger_token} y ${index}.",
    budgetTitle: "Presupuesto Estimado",
    processBtn: "Procesar Dataset",
    processing: "Procesando...",
    apiKeyLabel: "API Key de Gemini",
    apiKeyPh: "Ingresa tu API Key (Sobrescribe env)",
    orphanedTxt: "Archivos .txt huérfanos",
    orphanedImg: "Imágenes huérfanas",
    estCost: "Costo Estimado",
    currency: "Moneda",
    download: "Descargar Resultado",
    completed: "¡Proceso Completado!",
    analyzing: "Analizando Zip...",
    noApiKey: "Por favor proporciona una API Key.",
    validationError: "Error de Validación",
    renamingError: "El patrón de renombrado debe incluir ${trigger_token} y ${index} si se proporciona.",
    pairsFound: "Pares Encontrados",
  }
};

export const getBrowserLanguage = (): Language => {
  const lang = navigator.language.split('-')[0];
  return lang === 'es' ? 'es' : 'en';
};

export const t = (key: keyof typeof translations['en'], lang: Language) => {
  return translations[lang][key] || translations['en'][key];
};
