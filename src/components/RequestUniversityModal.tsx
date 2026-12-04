import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ExternalLink,
  GraduationCap,
  Loader2,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { getTranslation } from '../data/i18n';
import type { CustomUniversity, Language } from '../types/jomorder';
import {
  matchExistingCampusName,
  recommendMalaysianUniversities,
  verifyAndFetchMalaysianUniversity,
  type UniversityRecommendation,
  type UniversityVerificationResponse,
} from '../utils/universityLookup';

interface RequestUniversityModalProps {
  isOpen: boolean;
  existingCampuses: string[];
  language: Language;
  onClose: () => void;
  onPublishUniversity: (uni: Omit<CustomUniversity, 'added_at'>) => void;
  onSelectExistingCampus: (campus: string) => void;
}

const SAMPLE_QUERIES = [
  'UniKL',
  'Southern University College',
  'APU',
  'UNIMAS',
  'INTI',
  'Nottingham',
  'MSU',
  'HELP',
  'UNITEN',
  'Curtin',
];

export function RequestUniversityModal({
  isOpen,
  existingCampuses,
  language,
  onClose,
  onPublishUniversity,
  onSelectExistingCampus,
}: RequestUniversityModalProps) {
  const t = (key: Parameters<typeof getTranslation>[1]) => getTranslation(language, key);

  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<UniversityVerificationResponse | null>(null);
  const [pickupSpotsText, setPickupSpotsText] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen) {
      setQuery('');
      setResult(null);
      setPickupSpotsText('');
      setLoading(false);
    }
  }, [isOpen]);

  const liveRecommendations = useMemo(
    () => recommendMalaysianUniversities(query, existingCampuses, 6),
    [query, existingCampuses]
  );

  const availableSampleQueries = useMemo(
    () =>
      SAMPLE_QUERIES.filter((sample) => !matchExistingCampusName(sample, existingCampuses)).slice(0, 5),
    [existingCampuses]
  );

  if (!isOpen) return null;

  const runVerification = async (targetQuery: string) => {
    const clean = targetQuery.trim();
    if (!clean) return;
    setLoading(true);
    setResult(null);
    try {
      const response = await verifyAndFetchMalaysianUniversity(clean, existingCampuses);
      setResult(response);
      if (response.status === 'verified' && response.candidate) {
        setPickupSpotsText(response.candidate.pickupSpots.join(', '));
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSelectRecommendation = (rec: UniversityRecommendation) => {
    if (rec.alreadyExists && rec.matchedExistingName) {
      onSelectExistingCampus(rec.matchedExistingName);
      onClose();
      return;
    }
    setQuery(rec.officialName);
    void runVerification(rec.officialName);
  };

  const handleSubmitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    void runVerification(query);
  };

  const handlePublish = () => {
    if (result?.status !== 'verified' || !result.candidate) return;
    const spots = pickupSpotsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    onPublishUniversity({
      name: result.candidate.officialName,
      short_name: result.candidate.shortName,
      sector: result.candidate.sector,
      logo_url: result.candidate.logoUrl,
      pickup_spots: spots.length > 0 ? spots : result.candidate.pickupSpots,
      source_url: result.candidate.sourceUrl,
      summary: result.candidate.summary,
    });
    onClose();
  };

  const renderRecommendationList = (items: UniversityRecommendation[], title: string) => {
    if (items.length === 0) return null;
    return (
      <div className="space-y-2">
        <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          {title}
        </div>
        <div className="space-y-1.5 max-h-52 overflow-y-auto pr-0.5">
          {items.map((rec) => {
            const isPublic = rec.sector === 'public';
            return (
              <button
                key={rec.officialName}
                type="button"
                onClick={() => handleSelectRecommendation(rec)}
                className="w-full text-left px-3.5 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-800/70 hover:border-emerald-400 dark:hover:border-emerald-500 hover:bg-emerald-50/60 dark:hover:bg-emerald-950/30 transition-all flex items-center justify-between gap-2.5"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                      {rec.officialName}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 mt-1">
                    <span
                      className={`px-1.5 py-0.5 rounded text-[10px] font-extrabold leading-none ${
                        isPublic
                          ? 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-300'
                          : 'bg-indigo-100 dark:bg-indigo-500/20 text-indigo-800 dark:text-indigo-300'
                      }`}
                    >
                      {isPublic ? t('uniSectorPublicBadge') : t('uniSectorPrivateBadge')}
                    </span>
                    {rec.alreadyExists && (
                      <span className="px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 text-[10px] font-bold leading-none">
                        {t('requestUniAlreadyLiveBadge')}
                      </span>
                    )}
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-400 shrink-0">
                  {rec.alreadyExists ? t('requestUniSelectExistingBtn') : t('requestUniClickToVerify')}
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </span>
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  const similarSuggestions = (result?.suggestions ?? []).filter(
    (s) => s.officialName !== result?.candidate?.officialName
  );

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/75 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-label={t('requestUniTitle')}
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl max-w-lg w-full max-h-[90vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0">
              <GraduationCap className="w-4.5 h-4.5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="font-display text-base font-extrabold text-slate-900 dark:text-white">
                {t('requestUniTitle')}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t('requestUniSubtitle')}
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

        <div className="p-6 overflow-y-auto space-y-4">
          <form onSubmit={handleSubmitSearch} className="space-y-3">
            <div>
              <label
                htmlFor="request-uni-input"
                className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                {t('requestUniInputLabel')}
              </label>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Search
                    className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="request-uni-input"
                    type="text"
                    value={query}
                    onChange={(e) => {
                      setQuery(e.target.value);
                      if (result) setResult(null);
                    }}
                    placeholder={t('requestUniPlaceholder')}
                    className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    autoFocus
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading || query.trim().length < 2}
                  className="px-4 py-2.5 rounded-xl grad-brand text-white text-xs font-extrabold whitespace-nowrap disabled:opacity-50 inline-flex items-center gap-1.5 shadow-xs"
                >
                  {loading ? (
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <Sparkles className="w-4 h-4" aria-hidden="true" />
                  )}
                  {t('requestUniSearchBtn')}
                </button>
              </div>
            </div>

            {availableSampleQueries.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                {availableSampleQueries.map((sample) => (
                  <button
                    key={sample}
                    type="button"
                    onClick={() => {
                      setQuery(sample);
                      void runVerification(sample);
                    }}
                    className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/60 hover:text-emerald-700 dark:hover:text-emerald-300 transition-colors"
                  >
                    {sample}
                  </button>
                ))}
              </div>
            )}
          </form>

          {/* Live fuzzy/multilingual recommendations while typing */}
          {!loading &&
            !result &&
            query.trim().length >= 2 &&
            renderRecommendationList(liveRecommendations, t('requestUniLiveMatchesTitle'))}

          {loading && (
            <div className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 flex items-center justify-center gap-3 text-xs font-semibold text-slate-600 dark:text-slate-300">
              <Loader2 className="w-4 h-4 animate-spin text-emerald-600" aria-hidden="true" />
              {t('requestUniSearching')}
            </div>
          )}

          {!loading && result?.status === 'already_exists' && result.matchedExistingName && (
            <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 space-y-3">
              <div className="flex items-start gap-2.5">
                <CheckCircle2
                  className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div className="text-xs">
                  <div className="font-bold text-emerald-900 dark:text-emerald-200">
                    {t('requestUniAlreadyExists')}
                  </div>
                  <div className="text-emerald-700 dark:text-emerald-300 font-semibold mt-0.5">
                    {result.matchedExistingName}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  onSelectExistingCampus(result.matchedExistingName!);
                  onClose();
                }}
                className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold transition-colors"
              >
                {t('requestUniSelectExistingBtn')}
              </button>
            </div>
          )}

          {!loading &&
            (result?.status === 'not_found' || result?.status === 'not_malaysian_university') && (
              <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 flex items-start gap-2.5 text-xs">
                <AlertCircle
                  className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div>
                  <div className="font-bold text-rose-900 dark:text-rose-200">
                    {t('requestUniNotFoundTitle')}
                  </div>
                  <p className="text-rose-700 dark:text-rose-300 mt-1 leading-relaxed">
                    {result.reason}
                  </p>
                </div>
              </div>
            )}

          {!loading && result?.status === 'verified' && result.candidate && (
            <div className="rounded-2xl border border-emerald-300 dark:border-emerald-700 bg-emerald-50/60 dark:bg-emerald-950/30 p-4 space-y-4">
              <div className="flex items-start gap-3.5">
                <div className="w-16 h-16 rounded-2xl bg-white border border-slate-200 dark:border-slate-700 p-1.5 flex items-center justify-center shrink-0 shadow-xs overflow-hidden">
                  <img
                    src={result.candidate.logoUrl}
                    alt={result.candidate.officialName}
                    className="w-full h-full object-contain object-center"
                  />
                </div>
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-300 text-[10px] font-extrabold">
                      <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                      {t('requestUniVerifiedBadge')}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                        result.candidate.sector === 'public'
                          ? 'bg-emerald-600 text-white'
                          : 'bg-indigo-600 text-white'
                      }`}
                    >
                      {result.candidate.sector === 'public'
                        ? t('uniSectorPublicBadge')
                        : t('uniSectorPrivateBadge')}
                    </span>
                  </div>
                  <h3 className="font-display text-sm font-extrabold text-slate-900 dark:text-white leading-snug">
                    {result.candidate.officialName}
                  </h3>
                  <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed line-clamp-3">
                    {result.candidate.summary}
                  </p>
                  <a
                    href={result.candidate.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 hover:underline pt-0.5"
                  >
                    {t('requestUniSourceLabel')}
                    <ExternalLink className="w-3 h-3" aria-hidden="true" />
                  </a>
                </div>
              </div>

              {!result.candidate.logoIsOfficial && (
                <p className="text-[11px] text-amber-700 dark:text-amber-300">
                  {t('requestUniFallbackLogoNote')}
                </p>
              )}

              <div>
                <label
                  htmlFor="request-uni-spots"
                  className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1"
                >
                  {t('requestUniPickupSpotsLabel')}
                </label>
                <input
                  id="request-uni-spots"
                  type="text"
                  value={pickupSpotsText}
                  onChange={(e) => setPickupSpotsText(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-900 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-xl"
                />
              </div>

              <button
                type="button"
                onClick={handlePublish}
                className="w-full py-3 rounded-xl grad-brand text-white text-xs font-extrabold shadow-sm hover:opacity-95 transition-opacity"
              >
                {t('requestUniPublishBtn')}
              </button>
            </div>
          )}

          {/* Similar recommendations shown alongside search result */}
          {!loading &&
            result &&
            similarSuggestions.length > 0 &&
            renderRecommendationList(similarSuggestions, t('requestUniSimilarTitle'))}
        </div>
      </div>
    </div>
  );
}
