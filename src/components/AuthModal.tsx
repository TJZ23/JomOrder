import { AlertCircle, GraduationCap, PlusCircle, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { getTranslation } from '../data/i18n';
import { MALAYSIAN_UNIVERSITIES } from '../data/seedData';
import type { CustomUniversity, Language, UserProfile, UserRole } from '../types/jomorder';
import { buildGroupedUniversityOptions, isMalaysianStudentEmail } from '../utils/commerce';
import { FilterDropdown } from './FilterDropdown';

interface AuthModalProps {
  isOpen: boolean;
  initialMode: 'signin' | 'signup';
  campuses?: string[];
  customUniversities?: CustomUniversity[];
  language: Language;
  onClose: () => void;
  onSignIn: (
    email: string,
    password: string
  ) => Promise<{ ok: boolean; error?: string; user?: UserProfile }>;
  onRegisterPending: (input: {
    full_name: string;
    email: string;
    phone: string;
    role: UserRole;
    campus: string;
    password: string;
  }) => Promise<{
    ok: boolean;
    error?: string;
    user?: UserProfile;
    requiresEmailConfirmation?: boolean;
  }>;
  onSellerVerified: () => void;
  onOpenRequestUniversity?: () => void;
}

export function AuthModal({
  isOpen,
  initialMode,
  campuses,
  customUniversities = [],
  language,
  onClose,
  onSignIn,
  onRegisterPending,
  onSellerVerified,
  onOpenRequestUniversity,
}: AuthModalProps) {
  const t = (key: Parameters<typeof getTranslation>[1]) => getTranslation(language, key);
  const campusList = campuses && campuses.length > 0 ? campuses : [...MALAYSIAN_UNIVERSITIES];
  const universityOptions = useMemo(
    () => buildGroupedUniversityOptions(campusList, customUniversities, language),
    [campusList, customUniversities, language]
  );
  const [mode, setMode] = useState<'signin' | 'signup'>(initialMode);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  const [fullName, setFullName] = useState('');
  const [signUpEmail, setSignUpEmail] = useState('');
  const [phone, setPhone] = useState('601');
  const [role, setRole] = useState<UserRole>('buyer');
  const [campus, setCampus] = useState<string>(campusList[0] || MALAYSIAN_UNIVERSITIES[0]);
  const [signUpPassword, setSignUpPassword] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const isEduMy = isMalaysianStudentEmail(signUpEmail);

  const handleSignInSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    if (!loginEmail.trim() || !loginPassword.trim()) {
      setError(t('authErrMissingCreds'));
      return;
    }
    setIsSubmitting(true);
    try {
      const result = await onSignIn(loginEmail, loginPassword);
      if (!result.ok) {
        setError(result.error ?? t('authErrSignInFail'));
        return;
      }
      onClose();
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : t('authErrSignInFail'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSignUpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    if (!fullName.trim() || !signUpEmail.trim() || !phone.trim()) {
      setError(t('authErrMissingSignup'));
      return;
    }
    if (signUpPassword.length < 6) {
      setError(t('authErrPasswordTooShort'));
      return;
    }
    if (!/[^\p{L}\p{N}\s]/u.test(signUpPassword)) {
      setError(t('authErrPasswordSymbol'));
      return;
    }
    const resolvedCampus = campus.trim();
    if (!resolvedCampus || !campusList.includes(resolvedCampus)) {
      setError(t('createStoreErrCampus'));
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await onRegisterPending({
        full_name: fullName,
        email: signUpEmail,
        phone,
        role,
        campus: resolvedCampus,
        password: signUpPassword,
      });
      if (!result.ok || !result.user) {
        setError(result.error ?? t('registrationFailed'));
        return;
      }
      if (result.requiresEmailConfirmation) {
        setMode('signin');
        setLoginEmail(result.user.email);
        setSuccess(t('authSignupConfirm'));
        return;
      }
      const wasSeller = result.user.role === 'seller';
      onClose();
      if (wasSeller) onSellerVerified();
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : t('registrationFailed'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-label={t('authSignInTitle')}
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl max-w-md w-full overflow-hidden max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              {mode === 'signin' ? t('authSignInTitle') : t('authSignUpTitle')}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {t('authSubDefault')}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label={t('closeBtn')}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-2 bg-slate-100 dark:bg-slate-800 mx-6 mt-5 p-1 rounded-xl">
            <button
              type="button"
              onClick={() => {
                setMode('signin');
                setError('');
                setSuccess('');
              }}
              className={`py-2 text-xs font-semibold rounded-lg transition-colors ${
                mode === 'signin'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {t('signInTab')}
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('signup');
                setError('');
                setSuccess('');
              }}
              className={`py-2 text-xs font-semibold rounded-lg transition-colors ${
                mode === 'signup'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {t('signUpTab')}
            </button>
        </div>

        <div className="p-6">
          {success && (
            <div
              className="mb-4 p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 text-xs"
              role="status"
            >
              {success}
            </div>
          )}
          {error && (
            <div
              className="mb-4 flex items-start gap-2.5 p-3 rounded-lg bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-xs"
              role="alert"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}
          {mode === 'signin' && (
            <form onSubmit={handleSignInSubmit} className="space-y-4">
              <div>
                <label htmlFor="signin-email" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  {t('emailLabel')}
                </label>
                <input
                  id="signin-email"
                  type="email"
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="chloe@student.um.edu.my"
                  className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>

              <div>
                <label htmlFor="signin-password" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  {t('passwordLabel')}
                </label>
                <input
                  id="signin-password"
                  type="password"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 disabled:cursor-not-allowed rounded-xl transition-colors"
              >
                {isSubmitting ? t('authWorking') : t('signInTab')}
              </button>
            </form>
          )}

          {mode === 'signup' && (
            <form onSubmit={handleSignUpSubmit} className="space-y-3.5">
              <div>
                <label htmlFor="signup-name" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {t('fullNameLabel')}
                </label>
                <input
                  id="signup-name"
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Nurul Aina"
                  className="w-full px-3.5 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>

              <div>
                <label htmlFor="signup-email" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {t('emailLabel')}
                </label>
                <input
                  id="signup-email"
                  type="email"
                  value={signUpEmail}
                  onChange={(e) => setSignUpEmail(e.target.value)}
                  placeholder="aina@student.um.edu.my"
                  className="w-full px-3.5 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
                {isEduMy && (
                  <div className="mt-1.5 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/70 border border-emerald-300 dark:border-emerald-700 text-xs font-bold text-emerald-800 dark:text-emerald-300">
                    <GraduationCap className="w-3.5 h-3.5" aria-hidden="true" />
                    {t('verifiedStudentEdu')}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <label htmlFor="signup-campus" className="text-xs font-semibold text-slate-700 dark:text-slate-300 truncate">
                      {t('primaryCampusLabel')}
                    </label>
                    {onOpenRequestUniversity && (
                      <button
                        type="button"
                        onClick={onOpenRequestUniversity}
                        className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-400 hover:underline shrink-0"
                        title={t('schoolMissingRequestHint')}
                      >
                        <PlusCircle className="w-3 h-3 shrink-0" aria-hidden="true" />
                        {t('requestUniBtn')}
                      </button>
                    )}
                  </div>
                  <FilterDropdown
                    id="signup-campus"
                    label={t('primaryCampusLabel')}
                    variant="form"
                    value={campus}
                    onChange={(val) => setCampus(val)}
                    options={universityOptions}
                  />
                </div>

                <div>
                  <label htmlFor="signup-phone" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {t('buyerPhoneLabel')}
                  </label>
                  <input
                    id="signup-phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="60123456789"
                    className="w-full px-3 py-2 text-sm font-mono bg-white dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>
              </div>

              <div>
                <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  {t('accountRoleLabel')}
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setRole('buyer')}
                    className={`p-2.5 rounded-xl border text-left transition-colors ${
                      role === 'buyer'
                        ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/70 text-emerald-950 dark:text-emerald-200'
                        : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <div className="text-xs font-bold">{t('roleBuyerTitle')}</div>
                    <div className="text-[11px] opacity-80">{t('roleBuyerSub')}</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setRole('seller')}
                    className={`p-2.5 rounded-xl border text-left transition-colors ${
                      role === 'seller'
                        ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/70 text-emerald-950 dark:text-emerald-200'
                        : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <div className="text-xs font-bold">{t('roleSellerTitle')}</div>
                    <div className="text-[11px] opacity-80">{t('roleSellerSub')}</div>
                  </button>
                </div>
              </div>

              <div>
                <label htmlFor="signup-password" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {t('passwordLabel')}
                </label>
                <input
                  id="signup-password"
                  type="password"
                  value={signUpPassword}
                  onChange={(e) => setSignUpPassword(e.target.value)}
                  autoComplete="new-password"
                  className="w-full px-3.5 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
                <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">{t('passwordRequirements')}</p>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 disabled:cursor-not-allowed rounded-xl transition-colors"
              >
                {isSubmitting ? t('authWorking') : t('signUpTab')}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
