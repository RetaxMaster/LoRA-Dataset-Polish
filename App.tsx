import React, { useState, useEffect } from 'react';
import { DatasetPair, ProcessingConfig, ProcessingStats, Currency } from './types';
import { getBrowserLanguage, t } from './i18n';
import { parseZip, calculateStats, processDataset } from './services/datasetService';
import { FileUploader } from './components/FileUploader';
import { CostEstimator } from './components/CostEstimator';
import { ApiKeyInput } from './components/ApiKeyInput';

function App() {
  const [lang] = useState<'en' | 'es'>(getBrowserLanguage());
  
  // State
  const [apiKey, setApiKey] = useState<string>("");
  const [file, setFile] = useState<File | null>(null);
  const [pairs, setPairs] = useState<DatasetPair[]>([]);
  const [stats, setStats] = useState<ProcessingStats | null>(null);
  const [currency, setCurrency] = useState<Currency>('MXN');
  const [status, setStatus] = useState<string>("");
  const [progress, setProgress] = useState<number>(0);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Config
  const [config, setConfig] = useState<ProcessingConfig>({
    currentTrigger: '',
    newTrigger: '',
    generateMissingImages: false,
    referenceImageCount: 3,
    generateMissingCaptions: false,
    renamingTemplate: ''
  });

  // Re-calculate stats when config or dataset changes
  useEffect(() => {
    if (pairs.length > 0) {
      const newStats = calculateStats(pairs, config);
      setStats(newStats);
    } else {
      setStats(null);
    }
  }, [pairs, config.generateMissingImages, config.generateMissingCaptions, config]);

  const handleFileSelect = async (selectedFile: File) => {
    try {
      setStatus(t('analyzing', lang));
      setError(null);
      setProgress(0);
      const parsedPairs = await parseZip(selectedFile);
      setFile(selectedFile);
      setPairs(parsedPairs);
      setStatus("");
    } catch (err: any) {
      if (err.message === 'NO_IMAGES_FOUND') {
        setError(t('uploadError', lang));
      } else {
        setError(t('validationError', lang) + ": " + err.message);
      }
      setFile(null);
      setPairs([]);
    }
  };

  const validateRenaming = () => {
    if (config.renamingTemplate.trim() !== '') {
      const hasTrigger = config.renamingTemplate.includes('${trigger_token}');
      const hasIndex = config.renamingTemplate.includes('${index}');
      if (!hasTrigger || !hasIndex) {
        return false;
      }
    }
    return true;
  };

  const handleProcess = async () => {
    const activeApiKey = apiKey || process.env.API_KEY;

    if (!activeApiKey) {
      setError(t('noApiKey', lang));
      return;
    }

    if (!pairs.length) {
      setError(t('uploadError', lang));
      return;
    }

    if (!validateRenaming()) {
        setError(t('renamingError', lang));
        return;
    }

    setIsProcessing(true);
    setError(null);
    setProgress(0);

    try {
      await processDataset(
        pairs, 
        config, 
        activeApiKey, 
        lang, 
        (prog, msg) => {
            setProgress(prog);
            setStatus(msg);
        }
      );
      setStatus(t('completed', lang));
    } catch (err: any) {
      setError(err.message || "Unknown error occurred");
      setStatus("");
    } finally {
      setIsProcessing(false);
      // Keep progress at 100 for a moment visually
      setTimeout(() => setProgress(0), 5000);
    }
  };

  // Calculate total available images for validation
  const totalImages = pairs.filter(p => !!p.image).length;

  return (
    <div className="min-h-screen bg-slate-50 py-10 px-4 sm:px-6 lg:px-8 font-sans">
      <div className="max-w-6xl mx-auto">
        <header className="mb-8 text-center">
            <h1 className="text-4xl font-extrabold text-slate-900 mb-2">{t('title', lang)}</h1>
            <p className="text-lg text-slate-600">{t('subtitle', lang)}</p>
        </header>

        {/* API Key Input (Crucial) */}
        <ApiKeyInput 
            value={apiKey} 
            onChange={setApiKey} 
            lang={lang} 
        />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            
            {/* LEFT COLUMN: CONFIGURATION (Always Visible) */}
            <div className="lg:col-span-7 space-y-6">
                <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 space-y-6">
                    <h2 className="text-xl font-bold text-slate-800 border-b pb-2">{t('configTitle', lang)}</h2>
                    
                    {/* Triggers */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">{t('currTrigger', lang)}</label>
                            <input 
                                type="text" 
                                className="w-full border rounded-lg px-3 py-2 focus:ring-brand-500 focus:border-brand-500 transition-colors"
                                placeholder={t('currTriggerPh', lang)}
                                value={config.currentTrigger}
                                onChange={e => setConfig({...config, currentTrigger: e.target.value})}
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">{t('newTrigger', lang)}</label>
                            <input 
                                type="text" 
                                className="w-full border rounded-lg px-3 py-2 focus:ring-brand-500 focus:border-brand-500 transition-colors"
                                placeholder={t('newTriggerPh', lang)}
                                value={config.newTrigger}
                                onChange={e => setConfig({...config, newTrigger: e.target.value})}
                            />
                        </div>
                    </div>

                    {/* Sliders / Checkboxes */}
                    <div className="space-y-4 pt-2">
                         {/* Generate Images Toggle */}
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between p-3 bg-slate-50 rounded-lg border border-slate-100">
                            <span className="text-slate-700 font-medium mb-2 sm:mb-0">{t('genImages', lang)}</span>
                            <div className="flex items-center gap-4">
                              <label className="relative inline-flex items-center cursor-pointer">
                                  <input type="checkbox" className="sr-only peer" checked={config.generateMissingImages} onChange={e => setConfig({...config, generateMissingImages: e.target.checked})} />
                                  <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-brand-100 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-brand-600"></div>
                              </label>
                            </div>
                        </div>
                        
                        {/* Ref Image Count (Conditional) */}
                        {config.generateMissingImages && (
                            <div className="ml-0 sm:ml-4 p-3 bg-white border border-slate-200 rounded-lg animate-fade-in">
                                <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">{t('refImages', lang)}</label>
                                <div className="flex items-center gap-2">
                                  <input 
                                      type="number" 
                                      min="1" 
                                      max={Math.max(1, totalImages)} 
                                      className="w-full border-b-2 border-slate-200 focus:border-brand-500 outline-none py-1 transition-colors"
                                      value={config.referenceImageCount}
                                      onChange={e => {
                                        let val = parseInt(e.target.value) || 1;
                                        // Validation: Max cannot exceed total images available (if loaded), min is 1
                                        if (totalImages > 0 && val > totalImages) val = totalImages;
                                        if (val < 1) val = 1;
                                        setConfig({...config, referenceImageCount: val})
                                      }}
                                  />
                                  <span className="text-xs text-slate-400 whitespace-nowrap">
                                    Max: {totalImages > 0 ? totalImages : 'N/A'}
                                  </span>
                                </div>
                            </div>
                        )}

                        {/* Generate Captions Toggle */}
                        <div className="flex items-center justify-between p-3 bg-slate-50 rounded-lg border border-slate-100">
                            <span className="text-slate-700 font-medium">{t('genCaptions', lang)}</span>
                            <label className="relative inline-flex items-center cursor-pointer">
                                <input type="checkbox" className="sr-only peer" checked={config.generateMissingCaptions} onChange={e => setConfig({...config, generateMissingCaptions: e.target.checked})} />
                                <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-brand-100 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-brand-600"></div>
                            </label>
                        </div>
                    </div>

                    {/* Renaming */}
                    <div className="pt-2">
                         <label className="block text-sm font-medium text-slate-700 mb-1">{t('renameTitle', lang)}</label>
                         <input 
                            type="text" 
                            className="w-full border rounded-lg px-3 py-2 focus:ring-brand-500 focus:border-brand-500 transition-colors"
                            placeholder={t('renamePh', lang)}
                            value={config.renamingTemplate}
                            onChange={e => setConfig({...config, renamingTemplate: e.target.value})}
                         />
                         <p className="text-xs text-slate-400 mt-1">{t('renameHint', lang)}</p>
                    </div>
                </div>
            </div>

            {/* RIGHT COLUMN: UPLOAD & ACTIONS */}
            <div className="lg:col-span-5 space-y-6">
                
                {/* 1. File Upload */}
                <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
                   <h3 className="font-bold text-slate-800 mb-4">Dataset</h3>
                   <FileUploader onFileSelect={handleFileSelect} lang={lang} />
                   
                   {file && (
                     <div className="mt-4 p-3 bg-brand-50 rounded-lg text-sm text-brand-900 flex items-center">
                        <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                        <span className="truncate font-medium">{file.name}</span>
                     </div>
                   )}
                </div>
                
                {error && (
                    <div className="p-4 bg-red-50 text-red-700 border border-red-200 rounded-lg animate-pulse">
                        {error}
                    </div>
                )}

                {/* Info & Cost - Always visible now */}
                <div className="animate-fade-in">
                    <CostEstimator 
                        stats={stats} 
                        config={config}
                        currency={currency} 
                        setCurrency={setCurrency} 
                        lang={lang} 
                    />
                    {stats && (
                        <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200 mt-4">
                            <ul className="space-y-2 text-sm text-slate-600">
                                <li className="flex justify-between">
                                    <span>{t('pairsFound', lang)}:</span>
                                    <span className="font-semibold">{stats.pairsCount}</span>
                                </li>
                                <li className="flex justify-between">
                                    <span>Total Files:</span>
                                    <span className="font-semibold">{stats.totalFiles}</span>
                                </li>
                            </ul>
                        </div>
                    )}
                </div>

                {/* Process Button */}
                <div className="space-y-4">
                    <button
                        onClick={handleProcess}
                        disabled={isProcessing || !file}
                        className={`w-full py-4 px-4 rounded-xl text-white font-bold text-lg shadow-md transition-all 
                            ${(isProcessing || !file)
                                ? 'bg-slate-300 cursor-not-allowed text-slate-500' 
                                : 'bg-brand-600 hover:bg-brand-700 hover:shadow-lg active:scale-[0.98]'
                            }`}
                    >
                        {isProcessing ? t('processing', lang) : t('processBtn', lang)}
                    </button>

                    {/* Progress Bar */}
                    {isProcessing && (
                        <div className="w-full bg-slate-200 rounded-full h-3 overflow-hidden">
                            <div 
                                className="bg-brand-500 h-3 rounded-full transition-all duration-300 ease-out" 
                                style={{ width: `${progress}%` }}
                            ></div>
                        </div>
                    )}
                    
                    {status && (
                        <div className="flex flex-col items-center">
                            <p className="text-center text-sm font-medium text-brand-600 animate-pulse">{status}</p>
                            {isProcessing && <p className="text-xs text-slate-400 mt-1">{progress}%</p>}
                        </div>
                    )}
                </div>
            </div>
        </div>

      </div>
    </div>
  );
}

export default App;