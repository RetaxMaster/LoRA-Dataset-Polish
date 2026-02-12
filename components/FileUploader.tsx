import React from 'react';
import { t } from '../i18n';

interface Props {
  onFileSelect: (file: File) => void;
  lang: 'en' | 'es';
}

export const FileUploader: React.FC<Props> = ({ onFileSelect, lang }) => {
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      onFileSelect(e.target.files[0]);
    }
  };

  return (
    <div className="border-2 border-dashed border-slate-300 rounded-2xl p-8 text-center hover:bg-slate-50 transition-colors cursor-pointer relative mb-6">
      <input
        type="file"
        accept=".zip"
        onChange={handleChange}
        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
      />
      <div className="flex flex-col items-center justify-center pointer-events-none">
        <svg className="w-12 h-12 text-slate-400 mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
        </svg>
        <p className="text-lg font-medium text-slate-700">{t('uploadTitle', lang)}</p>
        <p className="text-sm text-slate-500">{t('uploadDesc', lang)}</p>
      </div>
    </div>
  );
};
