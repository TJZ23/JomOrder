import { Award, KeyRound, QrCode, Sparkles, X } from 'lucide-react';
import { useState } from 'react';
import { getTranslation } from '../data/i18n';
import type { Language } from '../types/jomorder';

interface JudgeTourBannerProps {
  language: Language;
  onTestExpressCheckout: () => void;
  onTestCreatorAiScanner: () => void;
  onTestRapidPinKeypad: () => void;
}

export function JudgeTourBanner({
  language,
  onTestExpressCheckout,
  onTestCreatorAiScanner,
  onTestRapidPinKeypad,
}: JudgeTourBannerProps) {
  const [dismissed, setDismissed] = useState(false);
  const t = (key: Parameters<typeof getTranslation>[1]) => getTranslation(language, key);

  if (dismissed) return null;

  return (
    <div className="bg-gradient-to-r from-emerald-950 via-emerald-900 to-slate-900 text-white border-b border-amber-400/30">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2.5 flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-amber-300">
            <Award className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
            <span>{t('tourTitle')}</span>
          </div>
          <button
            type="button"
            onClick={() => setDismissed(true)}
            className="lg:hidden p-1 rounded-md text-emerald-200 hover:text-white hover:bg-emerald-800/60"
            aria-label={t('closeBtn')}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onTestExpressCheckout}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl border border-emerald-400/40 transition-all active:scale-95 whitespace-nowrap shrink-0"
          >
            <QrCode className="w-3.5 h-3.5 text-amber-200" aria-hidden="true" />
            {t('tourStep1')}
          </button>

          <button
            type="button"
            onClick={onTestCreatorAiScanner}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-slate-800/90 hover:bg-slate-700 text-emerald-100 rounded-xl border border-emerald-500/40 transition-all active:scale-95 whitespace-nowrap shrink-0"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-300" aria-hidden="true" />
            {t('tourStep2')}
          </button>

          <button
            type="button"
            onClick={onTestRapidPinKeypad}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-amber-400 hover:bg-amber-300 text-slate-950 rounded-xl transition-all active:scale-95 whitespace-nowrap shrink-0"
          >
            <KeyRound className="w-3.5 h-3.5" aria-hidden="true" />
            {t('tourStep3')}
          </button>

          <button
            type="button"
            onClick={() => setDismissed(true)}
            className="hidden lg:inline-flex items-center justify-center p-1.5 rounded-lg text-emerald-200 hover:text-white hover:bg-emerald-800/70 transition-colors ml-1"
            aria-label={t('closeBtn')}
            title={t('closeBtn')}
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
