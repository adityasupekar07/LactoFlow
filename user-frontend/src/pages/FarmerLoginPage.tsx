import { useRef, useState } from 'react';
import { RecaptchaVerifier, signInWithPhoneNumber, type ConfirmationResult } from 'firebase/auth';
import { Milk, Phone, ShieldCheck, Loader2, ArrowRight, KeyRound } from 'lucide-react';
import { farmerApi, unwrapData } from '../api/client';
import { firebaseAuth, isFirebaseWebConfigured } from '../config/firebase';
import { useFarmerAuthStore } from '../store/useFarmerAuthStore';
import { useFarmerI18n } from '../i18n/translations';
import { LanguageSelector } from '../components/LanguageSelector';
import type { RegisteredDairySummary } from '../types/farmer';

export function FarmerLoginPage() {
  const { setAuthSession } = useFarmerAuthStore();
  const { t } = useFarmerI18n();
  const [mobile, setMobile] = useState('');
  const [otp, setOtp] = useState('');
  const [step, setStep] = useState<'PHONE' | 'OTP'>('PHONE');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<ConfirmationResult | null>(null);
  const recaptchaRef = useRef<RecaptchaVerifier | null>(null);

  const cleanMobile = mobile.replace(/\D/g, '').slice(-10);

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!/^\d{10}$/.test(cleanMobile)) {
      setError('Please enter a valid 10-digit mobile number.');
      return;
    }

    setLoading(true);
    try {
      if (isFirebaseWebConfigured && firebaseAuth) {
        if (!recaptchaRef.current) {
          recaptchaRef.current = new RecaptchaVerifier(firebaseAuth, 'farmer-recaptcha-container', {
            size: 'invisible',
          });
        }
        const result = await signInWithPhoneNumber(
          firebaseAuth,
          `+91${cleanMobile}`,
          recaptchaRef.current
        );
        setConfirmation(result);
      }
      setStep('OTP');
    } catch (err: any) {
      setError(err?.message || 'Failed to send OTP. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (otp.trim().length < 4) {
      setError('Please enter the OTP sent to your mobile.');
      return;
    }

    setLoading(true);
    try {
      let firebaseToken = `mock_+91${cleanMobile}`;
      if (confirmation) {
        const cred = await confirmation.confirm(otp.trim());
        firebaseToken = await cred.user.getIdToken();
      }

      const res = await farmerApi.post('/auth/otp-login', {
        firebaseToken,
        mobile: cleanMobile,
      });
      const data = unwrapData<{ mobile: string; dairies: RegisteredDairySummary[] }>(res);
      setAuthSession(data.mobile, data.dairies);
    } catch (err: any) {
      setError(err?.message || 'OTP verification failed. Please check the code and retry.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#091e42] via-[#0d2d62] to-[#0052cc] flex items-center justify-center p-4">
      <div id="farmer-recaptcha-container" />
      <div className="bg-white rounded-3xl max-w-md w-full p-7 sm:p-8 shadow-2xl space-y-6">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[#0052cc] flex items-center justify-center text-white shadow-md shrink-0">
              <Milk className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-extrabold text-[#091e42]">{t.portalTitle}</h1>
              <p className="text-xs text-gray-500 font-medium">{t.portalSubtitle}</p>
            </div>
          </div>
          <LanguageSelector />
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
            {error}
          </div>
        )}

        {step === 'PHONE' ? (
          <form onSubmit={(e) => void handleSendOtp(e)} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-[#091e42] mb-1.5">
                {t.mobileLabel}
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value.replace(/\D/g, '').slice(0, 10))}
                  placeholder={t.mobilePlaceholder}
                  className="w-full pl-10 pr-4 py-3 rounded-xl border border-gray-200 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-[#0052cc]"
                  required
                />
              </div>
              <p className="text-[11px] text-gray-500 mt-1.5">{t.mobileHint}</p>
            </div>

            <button
              type="submit"
              disabled={loading || cleanMobile.length !== 10}
              className="w-full py-3 rounded-xl bg-[#0052cc] hover:bg-[#0747a6] disabled:bg-blue-300 text-white text-sm font-bold flex items-center justify-center gap-2 cursor-pointer transition"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>{t.sendingOtp}</span>
                </>
              ) : (
                <>
                  <span>{t.sendOtp}</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>
        ) : (
          <form onSubmit={(e) => void handleVerifyOtp(e)} className="space-y-4">
            <div className="p-3 rounded-xl bg-blue-50 border border-blue-100 text-xs text-[#0747a6] font-semibold flex items-center justify-between">
              <span>{t.otpSentTo} {cleanMobile}</span>
              <button
                type="button"
                onClick={() => {
                  setStep('PHONE');
                  setOtp('');
                  setError(null);
                }}
                className="underline font-bold cursor-pointer"
              >
                {t.change}
              </button>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#091e42] mb-1.5">{t.enterOtp}</label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder={isFirebaseWebConfigured ? '6-digit OTP' : 'Enter any 6 digits (e.g. 123456)'}
                  className="w-full pl-10 pr-4 py-3 rounded-xl border border-gray-200 text-sm font-mono font-bold tracking-widest focus:outline-none focus:ring-2 focus:ring-[#0052cc]"
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || otp.trim().length < 4}
              className="w-full py-3 rounded-xl bg-[#0052cc] hover:bg-[#0747a6] disabled:bg-blue-300 text-white text-sm font-bold flex items-center justify-center gap-2 cursor-pointer transition"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>{t.verifying}</span>
                </>
              ) : (
                <>
                  <ShieldCheck className="w-4 h-4" />
                  <span>{t.verifyAndView}</span>
                </>
              )}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
