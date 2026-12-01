import { AlertCircle, CheckCircle2, GraduationCap, KeyRound, ShieldCheck, X } from 'lucide-react';
import { useState } from 'react';
import type { UserProfile, UserRole } from '../types/jomorder';
import { isMalaysianStudentEmail } from '../utils/commerce';

interface AuthModalProps {
  isOpen: boolean;
  initialMode: 'signin' | 'signup';
  onClose: () => void;
  onSignIn: (email: string, password: string) => { ok: boolean; error?: string; user?: UserProfile };
  onRegisterPending: (input: {
    full_name: string;
    email: string;
    phone: string;
    role: UserRole;
    password: string;
  }) => { ok: boolean; error?: string; user?: UserProfile };
  onVerifyOtp: (userId: string) => void;
  onSellerVerified: () => void;
}

export function AuthModal({
  isOpen,
  initialMode,
  onClose,
  onSignIn,
  onRegisterPending,
  onVerifyOtp,
  onSellerVerified,
}: AuthModalProps) {
  const [mode, setMode] = useState<'signin' | 'signup' | 'otp'>(initialMode);
  const [error, setError] = useState('');

  // Sign In fields
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Sign Up fields
  const [fullName, setFullName] = useState('');
  const [signUpEmail, setSignUpEmail] = useState('');
  const [phone, setPhone] = useState('601');
  const [role, setRole] = useState<UserRole>('buyer');
  const [signUpPassword, setSignUpPassword] = useState('');

  // OTP state
  const [pendingUser, setPendingUser] = useState<UserProfile | null>(null);
  const [otpCode, setOtpCode] = useState('');

  if (!isOpen) return null;

  const isEduMy = isMalaysianStudentEmail(signUpEmail);

  const handleSignInSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!loginEmail.trim() || !loginPassword.trim()) {
      setError('Please enter both your email and password.');
      return;
    }
    const result = onSignIn(loginEmail, loginPassword);
    if (!result.ok) {
      setError(result.error ?? 'Sign in failed.');
      return;
    }
    onClose();
  };

  const handleSignUpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!fullName.trim() || !signUpEmail.trim() || !phone.trim() || signUpPassword.length < 6) {
      setError('Please fill in all fields (password must be at least 6 characters).');
      return;
    }
    const result = onRegisterPending({
      full_name: fullName,
      email: signUpEmail,
      phone,
      role,
      password: signUpPassword,
    });
    if (!result.ok || !result.user) {
      setError(result.error ?? 'Registration failed.');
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
      setError('Invalid verification code. Enter 1234 for Hackathon Demo Mode.');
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
      aria-label="JomOrder Authentication"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-md w-full overflow-hidden max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              {mode === 'signin'
                ? 'Sign In to JomOrder'
                : mode === 'signup'
                  ? 'Create Your Account'
                  : 'Verify Your Account'}
            </h2>
            <p className="text-xs text-slate-500">
              {mode === 'otp'
                ? 'One-time 4-digit verification'
                : 'Trusted campus & neighbourhood micro-commerce'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
            aria-label="Close authentication modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {mode !== 'otp' && (
          <div className="px-6 pt-4">
            <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => {
                  setMode('signin');
                  setError('');
                }}
                className={`py-2 text-xs font-semibold rounded-md transition-colors ${
                  mode === 'signin'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('signup');
                  setError('');
                }}
                className={`py-2 text-xs font-semibold rounded-md transition-colors ${
                  mode === 'signup'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Register (New User)
              </button>
            </div>
          </div>
        )}

        <div className="p-6">
          {error && (
            <div
              className="mb-4 flex items-start gap-2.5 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs"
              role="alert"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          {mode === 'signin' && (
            <form onSubmit={handleSignInSubmit} className="space-y-4">
              <div>
                <label htmlFor="login-email" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Email Address
                </label>
                <input
                  id="login-email"
                  type="email"
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="ali@student.um.edu.my"
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>

              <div>
                <label htmlFor="login-password" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Password
                </label>
                <input
                  id="login-password"
                  type="password"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="Enter password"
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-emerald-600 rounded-lg hover:bg-emerald-700 transition-colors"
              >
                Sign In
              </button>

              <div className="pt-3 border-t border-slate-100">
                <p className="text-xs font-medium text-slate-500 mb-2">
                  Quick-fill demo accounts (password: <span className="font-mono">password123</span>):
                </p>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => quickFillDemo('sarah@jomorder.my')}
                    className="px-2.5 py-1.5 text-xs font-medium bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-md transition-colors"
                  >
                    Auntie Sarah
                  </button>
                  <button
                    type="button"
                    onClick={() => quickFillDemo('hafiz@student.um.edu.my')}
                    className="px-2.5 py-1.5 text-xs font-medium bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-md transition-colors"
                  >
                    Hafiz (Seller)
                  </button>
                  <button
                    type="button"
                    onClick={() => quickFillDemo('ali@student.um.edu.my')}
                    className="px-2.5 py-1.5 text-xs font-medium bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-md transition-colors"
                  >
                    Ali (Buyer)
                  </button>
                </div>
              </div>
            </form>
          )}

          {mode === 'signup' && (
            <form onSubmit={handleSignUpSubmit} className="space-y-4">
              <div>
                <label htmlFor="signup-name" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Full Name
                </label>
                <input
                  id="signup-name"
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Nurul Aisyah"
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>

              <div>
                <label htmlFor="signup-email" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Email Address
                </label>
                <input
                  id="signup-email"
                  type="email"
                  value={signUpEmail}
                  onChange={(e) => setSignUpEmail(e.target.value)}
                  placeholder="e.g. aisyah@student.um.edu.my"
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
                {isEduMy && (
                  <div className="mt-2 flex items-center gap-2 px-3 py-2 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium">
                    <GraduationCap className="w-4 h-4 text-emerald-600 shrink-0" aria-hidden="true" />
                    <span>Malaysian University Student Email Detected</span>
                  </div>
                )}
              </div>

              <div>
                <label htmlFor="signup-phone" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  WhatsApp Phone Number
                </label>
                <input
                  id="signup-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="60123456789"
                  className="w-full px-3.5 py-2.5 text-sm font-mono bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>

              <fieldset>
                <legend className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Account Type
                </legend>
                <div className="grid grid-cols-2 gap-2.5">
                  <label
                    className={`flex items-center gap-2 p-3 rounded-lg border cursor-pointer transition-colors ${
                      role === 'buyer'
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-950'
                        : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <input
                      type="radio"
                      name="account-role"
                      value="buyer"
                      checked={role === 'buyer'}
                      onChange={() => setRole('buyer')}
                      className="accent-emerald-600"
                    />
                    <span className="text-xs font-semibold">I want to Buy</span>
                  </label>

                  <label
                    className={`flex items-center gap-2 p-3 rounded-lg border cursor-pointer transition-colors ${
                      role === 'seller'
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-950'
                        : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <input
                      type="radio"
                      name="account-role"
                      value="seller"
                      checked={role === 'seller'}
                      onChange={() => setRole('seller')}
                      className="accent-emerald-600"
                    />
                    <span className="text-xs font-semibold">I want to Sell & Open a Shop</span>
                  </label>
                </div>
              </fieldset>

              <div>
                <label htmlFor="signup-password" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Password
                </label>
                <input
                  id="signup-password"
                  type="password"
                  value={signUpPassword}
                  onChange={(e) => setSignUpPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-emerald-600 rounded-lg hover:bg-emerald-700 transition-colors"
              >
                Continue to Verification
              </button>
            </form>
          )}

          {mode === 'otp' && pendingUser && (
            <form onSubmit={handleOtpSubmit} className="space-y-4">
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-950 text-xs leading-relaxed">
                <div className="flex items-center gap-2 font-semibold text-amber-900 mb-1">
                  <KeyRound className="w-4 h-4 text-amber-600" aria-hidden="true" />
                  Hackathon Demo Mode: Enter verification code 1234 to verify your account.
                </div>
                <p className="text-amber-800">
                  Simulated 4-digit OTP sent to <span className="font-semibold">{pendingUser.email}</span> and WhatsApp{' '}
                  <span className="font-mono">{pendingUser.phone}</span>.
                </p>
              </div>

              <div>
                <label htmlFor="otp-input" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  4-Digit Verification Code
                </label>
                <input
                  id="otp-input"
                  type="text"
                  inputMode="numeric"
                  maxLength={4}
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                  placeholder="1234"
                  className="w-full px-4 py-3 text-center text-2xl font-mono tracking-[0.5em] bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-emerald-600 rounded-lg hover:bg-emerald-700 transition-colors flex items-center justify-center gap-2"
              >
                <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                Verify & Activate Account
              </button>

              {pendingUser.role === 'seller' && (
                <p className="text-xs text-center text-slate-500 flex items-center justify-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                  You will be guided straight into the Create Your Store wizard next.
                </p>
              )}
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
