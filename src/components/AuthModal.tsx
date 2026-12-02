import { AlertCircle, CheckCircle2, GraduationCap, KeyRound, ShieldCheck, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { getTranslation } from '../data/i18n';
import { MALAYSIAN_UNIVERSITIES } from '../data/seedData';
import type { Language, UserProfile, UserRole } from '../types/jomorder';
import { isMalaysianStudentEmail } from '../utils/commerce';

interface AuthModalProps {
  isOpen: boolean;
  initialMode: 'signin' | 'signup';
  campuses?: string[];
  language: Language;
  onClose: () => void;
  onSignIn: (email: string, password: string) => { ok: boolean; error?: string; user?: UserProfile };
  onRegisterPending: (input: {
    full_name: string;
    email: string;
    phone: string;
    role: UserRole;
    campus: string;
    password: string;
  }) => { ok: boolean; error?: string; user?: UserProfile };
  onVerifyOtp: (userId: string) => void;
  onSellerVerified: () => void;
}

const CUSTOM_CAMPUS_OPTION = '__CUSTOM__';

export function AuthModal({
  isOpen,
  initialMode,
  campuses,
  language,
  onClose,
  onSignIn,
  onRegisterPending,
  onVerifyOtp,
  onSellerVerified,
}: AuthModalProps) {
  const t = (key: Parameters<typeof getTranslation>[1]) => getTranslation(language, key);
  const campusList = campuses && campuses.length > 0 ? campuses : [...MALAYSIAN_UNIVERSITIES];
  const [mode, setMode] = useState<'signin' | 'signup' | 'otp'>(initialMode);
  const [error, setError] = useState('');

  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  const [fullName, setFullName] = useState('');
  const [signUpEmail, setSignUpEmail] = useState('');
  const [phone, setPhone] = useState('601');
  const [role, setRole] = useState<UserRole>('buyer');
  const [campus, setCampus] = useState<string>(campusList[0] || MALAYSIAN_UNIVERSITIES[0]);
  const [customCampus, setCustomCampus] = useState('');
  const [signUpPassword, setSignUpPassword] = useState('');

  const [pendingUser, setPendingUser] = useState<UserProfile | null>(null);
  const [otpCode, setOtpCode] = useState('');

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

  const handleSignInSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!loginEmail.trim() || !loginPassword.trim()) {
      setError(t('authErrMissingCreds'));
      return;
    }
    const result = onSignIn(loginEmail, loginPassword);
    if (!result.ok) {
      setError(result.error ?? t('authErrSignInFail'));
      return;
    }
    onClose();
  };

  const handleSignUpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!fullName.trim() || !signUpEmail.trim() || !phone.trim() || signUpPassword.length < 6) {
      setError(t('authErrMissingSignup'));
      return;
    }
    const resolvedCampus =
      campus === CUSTOM_CAMPUS_OPTION ? customCampus.trim() : campus.trim();
    if (!resolvedCampus) {
      setError(t('createStoreErrCampus'));
      return;
    }
    const result = onRegisterPending({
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
    setPendingUser(result.user);
    setOtpCode('');
    setMode('otp');
  };

  const handleOtpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (otpCode.trim() !== '1234') {
      setError(t('authErrInvalidOtp'));
      return;
    }
    if (!pendingUser) return;
    onVerifyOtp(pendingUser.id);
    const wasSeller = pendingUser.role === 'seller';
    onClose();
    if (wasSeller) {
      onSellerVerified();
    }
  };

  const quickFillDemo = (email: string) => {
    setLoginEmail(email);
    setLoginPassword('password123');
    setError('');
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
              {mode === 'signin'
                ? t('authSignInTitle')
                : mode === 'signup'
                  ? t('authSignUpTitle')
                  : t('authOtpTitle')}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {mode === 'otp'
                ? `${t('authOtpSubPrefix')} ${pendingUser?.email ?? t('yourAccountFallback')}`
                : t('authSubDefault')}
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

        {mode !== 'otp' && (
          <div className="grid grid-cols-2 bg-slate-100 dark:bg-slate-800 mx-6 mt-5 p-1 rounded-xl">
            <button
              type="button"
              onClick={() => {
                setMode('signin');
                setError('');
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
        )}

        <div className="p-6">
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
                  placeholder="password123"
                  className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl transition-colors"
              >
                {t('signInTab')}
              </button>

              <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
                <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-2">
                  {t('quickFillDemoLabel')}
                </p>
                <div className="grid grid-cols-1 gap-1.5">
                  {[
                    { role: t('demoUmVendor'), email: 'chloe@student.um.edu.my' },
                    { role: t('demoUitmCottage'), email: 'salmah.cottage@jomorder.my' },
                    { role: t('demoUtarVendor'), email: 'hafiz@1utar.my' },
                    { role: t('demoStudentBuyer'), email: 'ali@student.um.edu.my' },
                  ].map((acc) => (
                    <button
                      key={acc.email}
                      type="button"
                      onClick={() => quickFillDemo(acc.email)}
                      className="text-left px-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 hover:bg-emerald-50 dark:hover:bg-emerald-950/60 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-200"
                    >
                      <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                        {acc.role}:
                      </span>{' '}
                      {acc.email}
                    </button>
                  ))}
                </div>
              </div>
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
                  <label htmlFor="signup-campus" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {t('primaryCampusLabel')}
                  </label>
                  <select
                    id="signup-campus"
                    value={campus}
                    onChange={(e) => setCampus(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  >
                    {campusList.map((uni) => (
                      <option key={uni} value={uni}>
                        {uni}
                      </option>
                    ))}
                    <option value={CUSTOM_CAMPUS_OPTION}>{t('addNewSchoolOption')}</option>
                  </select>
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

              {campus === CUSTOM_CAMPUS_OPTION && (
                <div>
                  <label
                    htmlFor="signup-custom-campus"
                    className="block text-xs font-semibold text-emerald-700 dark:text-emerald-400 mb-1"
                  >
                    {t('customSchoolNameLabel')}
                  </label>
                  <input
                    id="signup-custom-campus"
                    type="text"
                    value={customCampus}
                    onChange={(e) => setCustomCampus(e.target.value)}
                    placeholder={t('customSchoolPlaceholder')}
                    className="w-full px-3.5 py-2 text-xs bg-white dark:bg-slate-800 text-slate-900 dark:text-white border border-emerald-300 dark:border-emerald-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>
              )}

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
                  placeholder={t('min6CharsPlaceholder')}
                  className="w-full px-3.5 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl transition-colors"
              >
                {t('createAccountOtpBtn')}
              </button>
            </form>
          )}

          {mode === 'otp' && (
            <form onSubmit={handleOtpSubmit} className="space-y-4">
              <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/70 border border-emerald-200 dark:border-emerald-800 space-y-2">
                <div className="flex items-center gap-2 text-xs font-bold text-emerald-900 dark:text-emerald-200">
                  <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                  {t('hackathonDemoActive')}
                </div>
                <p className="text-xs text-emerald-800 dark:text-emerald-300 leading-relaxed">
                  {t('otpInstructionPrefix')} <strong className="font-mono text-sm">1234</strong>{' '}
                  {t('otpInstructionSuffix')}{' '}
                  <span className="font-semibold">{pendingUser?.email}</span>.
                </p>
              </div>

              <div>
                <label htmlFor="otp-input" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  {t('otpCodeLabel')}
                </label>
                <div className="relative">
                  <KeyRound
                    className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"
                    aria-hidden="true"
                  />
                  <input
                    id="otp-input"
                    type="text"
                    inputMode="numeric"
                    maxLength={4}
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value)}
                    placeholder="1234"
                    className="w-full pl-10 pr-4 py-2.5 text-center text-lg font-mono tracking-[0.4em] bg-white dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl transition-colors flex items-center justify-center gap-2"
              >
                <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                {t('verifyContinueBtn')}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
