import React from 'react';
import { ProcessingStats, Currency } from '../types';
import { PRICING_USD, EXCHANGE_RATES, AVG_IMAGE_INPUT_TOKENS, AVG_CAPTION_OUTPUT_TOKENS, AVG_TEXT_INPUT_TOKENS } from '../constants';
import { t } from '../i18n';

interface Props {
  stats: ProcessingStats | null;
  currency: Currency;
  setCurrency: (c: Currency) => void;
  lang: 'en' | 'es';
}

export const CostEstimator: React.FC<Props> = ({ stats, currency, setCurrency, lang }) => {
  // Defaults if stats are null
  const orphanedImages = stats?.orphanedImages || 0;
  const orphanedTexts = stats?.orphanedTexts || 0;
  const captionsToGenerate = stats?.captionsToGenerate || 0;
  const imagesToGenerate = stats?.imagesToGenerate || 0;

  // Calculate Cost
  // 1. Captioning: (orphanedImages * (Image Input Cost + Text Output Cost))
  const captioningCostUSD = captionsToGenerate * (
    (AVG_IMAGE_INPUT_TOKENS / 1_000_000 * PRICING_USD.INPUT_TOKEN) + 
    (AVG_CAPTION_OUTPUT_TOKENS / 1_000_000 * PRICING_USD.OUTPUT_TOKEN)
  );

  // 2. Image Gen: (orphanedTexts * (Text Input + Ref Images Input + Per Image Output Cost))
  // NOTE: Image Generation in Gemini is usually priced per image generated, plus prompt tokens.
  const imageGenCostUSD = imagesToGenerate * (
      PRICING_USD.IMAGE_GEN +
      (AVG_TEXT_INPUT_TOKENS / 1_000_000 * PRICING_USD.INPUT_TOKEN)
      // Ignoring ref image token cost for simplicity as it's small compared to generation
  );

  const totalUSD = captioningCostUSD + imageGenCostUSD;
  const finalCost = totalUSD * EXCHANGE_RATES[currency];

  const formatMoney = (amount: number, curr: Currency) => {
    return new Intl.NumberFormat(lang === 'es' ? 'es-MX' : 'en-US', {
      style: 'currency',
      currency: curr,
      minimumFractionDigits: 4
    }).format(amount);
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

      <div className="text-4xl font-extrabold mb-4">
        {formatMoney(finalCost, currency)}
      </div>

      <div className="grid grid-cols-2 gap-4 text-sm bg-white/10 rounded-lg p-3">
        <div>
          <span className="block text-brand-100 text-xs">{t('orphanedImg', lang)}</span>
          <span className="font-semibold">{orphanedImages}</span>
          {captionsToGenerate > 0 && <span className="text-green-300 text-xs ml-1">(+{captionsToGenerate} gen)</span>}
        </div>
        <div>
           <span className="block text-brand-100 text-xs">{t('orphanedTxt', lang)}</span>
           <span className="font-semibold">{orphanedTexts}</span>
           {imagesToGenerate > 0 && <span className="text-green-300 text-xs ml-1">(+{imagesToGenerate} gen)</span>}
        </div>
      </div>
    </div>
  );
};