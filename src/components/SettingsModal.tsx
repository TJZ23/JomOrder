import { Globe, Moon, Settings, Sun, X } from 'lucide-react';
import { useEffect } from 'react';
import { getTranslation } from '../data/i18n';
import type { Language, ThemeMode } from '../types/jomorder';

interface SettingsModalProps {
  isOpen: boolean;
  theme: ThemeMode;
  language: Language;
  onToggleTheme: () => void;
  onSelectLanguage: (lang: Language) => void;
  onClose: () => void;
}

const LANGUAGES: Array<{ code: Language; label: string; native: string }> = [
  { code: 'en', label: 'EN', native: 'English' },
  { code: 'bm', label: 'BM', native: 'Bahasa Melayu' },
  { code: 'zh', label: '中文', native: '简体中文' },
];

export function SettingsModal({
  isOpen,
  theme,
  language,
  onToggleTheme,
  onSelectLanguage,
  onClose,
}: SettingsModalProps) {
  const t = (key: Parameters<typeof getTranslation>[1]) => getTranslation(language, key);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-label={t('settingsMenuLabel')}
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl max-w-md w-full overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0">
              <Settings className="w-4 h-4" aria-hidden="true" />
            </div>
            <div>
              <h2 className="font-display text-base font-extrabold text-slate-900 dark:text-white">
                {t('settingsMenuLabel')}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t('settingsModalDesc')}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label={t('closeBtn')}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Appearance (Light / Dark) */}
          <div className="space-y-2">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              {theme === 'dark' ? (
                <Moon className="w-3.5 h-3.5 text-emerald-500" aria-hidden="true" />
              ) : (
                <Sun className="w-3.5 h-3.5 text-amber-500" aria-hidden="true" />
              )}
              {t('appearanceLabel')}
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  if (theme !== 'light') onToggleTheme();
                }}
                className={`flex items-center justify-center gap-2 px-4 py-3 rounded-2xl border text-sm font-bold transition-all ${
                  theme === 'light'
                    ? 'border-emerald-500 bg-emerald-50 text-emerald-800 shadow-xs'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:border-emerald-400'
                }`}
              >
                <Sun className="w-4 h-4 text-amber-500" aria-hidden="true" />
                {t('themeLight')}
              </button>
              <button
                type="button"
                onClick={() => {
                  if (theme !== 'dark') onToggleTheme();
                }}
                className={`flex items-center justify-center gap-2 px-4 py-3 rounded-2xl border text-sm font-bold transition-all ${
                  theme === 'dark'
                    ? 'border-emerald-500 bg-emerald-950/60 text-emerald-200 shadow-xs'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:border-emerald-400'
                }`}
              >
                <Moon className="w-4 h-4 text-emerald-400" aria-hidden="true" />
                {t('themeDark')}
              </button>
            </div>
          </div>

          {/* Language */}
          <div className="space-y-2">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <Globe className="w-3.5 h-3.5 text-emerald-500" aria-hidden="true" />
              {t('languageLabel')}
            </div>
            <div className="grid grid-cols-3 gap-2">
              {LANGUAGES.map((item) => {
                const active = language === item.code;
                return (
                  <button
                    key={item.code}
                    type="button"
                    onClick={() => onSelectLanguage(item.code)}
                    className={`px-3 py-2.5 rounded-2xl border text-center transition-all ${
                      active
                        ? 'grad-brand text-white border-transparent shadow-xs'
                        : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-emerald-400'
                    }`}
                  >
                    <div className="text-sm font-extrabold">{item.label}</div>
                    <div
                      className={`text-[10px] mt-0.5 ${
                        active ? 'text-emerald-50' : 'text-slate-400'
                      }`}
                    >
                      {item.native}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
