import React from 'react';
import { t } from '../i18n';

interface Props {
  value: string;
  onChange: (val: string) => void;
  lang: 'en' | 'es';
}

export const ApiKeyInput: React.FC<Props> = ({ value, onChange, lang }) => {
  return (
    <div className="mb-6 bg-white p-4 rounded-xl shadow-sm border border-slate-200">
      <label className="block text-sm font-semibold text-slate-700 mb-2">
        {t('apiKeyLabel', lang)}
      </label>
      <input
        type="password"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={t('apiKeyPh', lang)}
        className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-brand-500 focus:border-brand-500 outline-none transition-all"
      />
      <p className="text-xs text-slate-400 mt-1">
        {/* Helper text about safety if needed */}
      </p>
    </div>
  );
};
