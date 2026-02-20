import React from 'react';
import { ProcessingStats, Currency, ProcessingConfig } from '../types';
import { PRICING_USD, EXCHANGE_RATES, AVG_IMAGE_INPUT_TOKENS, AVG_CAPTION_OUTPUT_TOKENS, AVG_TEXT_INPUT_TOKENS } from '../constants';
import { t } from '../i18n';

interface Props {
  stats: ProcessingStats | null;
  config: ProcessingConfig;
  currency: Currency;
  setCurrency: (c: Currency) => void;
  lang: 'en' | 'es';
}

export const CostEstimator: React.FC<Props> = ({ stats, config, currency, setCurrency, lang }) => {
  // Defaults if stats are null
  const orphanedImages = stats?.orphanedImages || 0;
  const orphanedTexts = stats?.orphanedTexts || 0;
  const captionsToGenerate = stats?.captionsToGenerate || 0;
  const imagesToGenerate = stats?.imagesToGenerate || 0;

  // --- CALCULATION LOGIC ---
  
  // 1. ANALYSIS COST (Input Tokens)
  // - Images sent for captioning
  const captionInputCost = captionsToGenerate * AVG_IMAGE_INPUT_TOKENS * PRICING_USD.INPUT_TOKEN;
  
  // - Text prompts sent for image generation
  const imgGenTextPromptCost = imagesToGenerate * AVG_TEXT_INPUT_TOKENS * PRICING_USD.INPUT_TOKEN;

  // - Reference Images sent for image generation (Multimodal Input)
  //   Formula: (ImagesToGen) * (RefImagesPerGen) * (TokensPerRefImage) * (PricePerInputToken)
  const imgGenRefImagesCost = imagesToGenerate * config.referenceImageCount * AVG_IMAGE_INPUT_TOKENS * PRICING_USD.INPUT_TOKEN;

  const totalAnalysisCostUSD = captionInputCost + imgGenTextPromptCost + imgGenRefImagesCost;

  // 2. TEXT GENERATION COST (Output Tokens)
  // - The generated captions
  const totalTextGenCostUSD = captionsToGenerate * AVG_CAPTION_OUTPUT_TOKENS * PRICING_USD.OUTPUT_TOKEN;

  // 3. IMAGE GENERATION COST (Per Image Fee)
  // - The actual generated images
  const totalImageGenCostUSD = imagesToGenerate * PRICING_USD.IMAGE_GEN;

  const totalUSD = totalAnalysisCostUSD + totalTextGenCostUSD + totalImageGenCostUSD;
  const finalCost = totalUSD * EXCHANGE_RATES[currency];

  const formatMoney = (amount: number, curr: Currency) => {
    return new Intl.NumberFormat(lang === 'es' ? 'es-MX' : 'en-US', {
      style: 'currency',
      currency: curr,
      minimumFractionDigits: 4,
      maximumFractionDigits: 4
    }).format(amount);
  };

  const formatSubCost = (usdAmount: number) => {
    return formatMoney(usdAmount * EXCHANGE_RATES[currency], currency);
  };

  return (
    <div className="bg-gradient-to-br from-brand-500 to-indigo-600 text-white rounded-xl p-6 shadow-lg mb-6 transform transition-all hover:scale-[1.01]">
      <div className="flex justify-between items-start mb-4">
        <div>
          <h3 className="text-xl font-bold">{t('budgetTitle', lang)}</h3>
          <p className="text-brand-100 text-sm">{t('estCost', lang)}</p>
        </div>
        <div className="flex items-center gap-2">
           <label className="text-xs font-semibold uppercase">{t('currency', lang)}</label>
           <select 
             value={currency} 
             onChange={(e) => setCurrency(e.target.value as Currency)}
             className="bg-white/20 text-white border-none rounded px-2 py-1 text-sm focus:ring-2 focus:ring-white outline-none cursor-pointer option:text-slate-900"
           >
             <option value="MXN" className="text-slate-900">MXN</option>
             <option value="USD" className="text-slate-900">USD</option>
             <option value="EUR" className="text-slate-900">EUR</option>
           </select>
        </div>
      </div>

      <div className="text-4xl font-extrabold mb-6 transition-all duration-300">
        {formatMoney(finalCost, currency)}
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 gap-4 text-sm bg-white/10 rounded-lg p-3 mb-4">
        <div className={`p-2 rounded transition-colors ${captionsToGenerate > 0 ? 'bg-white/10' : ''}`}>
          <span className="block text-brand-100 text-xs">{t('orphanedImg', lang)}</span>
          <span className="font-semibold">{orphanedImages}</span>
          {captionsToGenerate > 0 && (
            <span className="block text-green-300 text-xs font-bold animate-pulse">
              +{captionsToGenerate} to generate
            </span>
          )}
        </div>
        <div className={`p-2 rounded transition-colors ${imagesToGenerate > 0 ? 'bg-white/10' : ''}`}>
           <span className="block text-brand-100 text-xs">{t('orphanedTxt', lang)}</span>
           <span className="font-semibold">{orphanedTexts}</span>
           {imagesToGenerate > 0 && (
             <span className="block text-green-300 text-xs font-bold animate-pulse">
               +{imagesToGenerate} to generate
             </span>
           )}
        </div>
      </div>

      {/* Cost Breakdown */}
      <div className="border-t border-white/20 pt-3 space-y-1">
          <p className="text-xs font-bold text-brand-100 uppercase mb-2">Cost Breakdown</p>
          
          <div className="flex justify-between text-xs">
              <span>Analysis (Images & Text Input)</span>
              <span className="font-mono">{formatSubCost(totalAnalysisCostUSD)}</span>
          </div>
          
          <div className="flex justify-between text-xs">
              <span>Text Generation (Captions)</span>
              <span className="font-mono">{formatSubCost(totalTextGenCostUSD)}</span>
          </div>

          <div className="flex justify-between text-xs">
              <span>Image Generation</span>
              <span className="font-mono">{formatSubCost(totalImageGenCostUSD)}</span>
          </div>
      </div>
    </div>
  );
};