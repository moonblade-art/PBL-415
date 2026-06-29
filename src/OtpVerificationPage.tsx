import React, { useState, useRef, useEffect } from 'react';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import { supabase } from './supabaseClient';

interface OtpVerificationPageProps {
  email: string;
  onBack: () => void;
  onVerified: () => void;
}

const OtpVerificationPage: React.FC<OtpVerificationPageProps> = ({
  email,
  onBack,
  onVerified,
}) => {
  const [otp, setOtp] = useState<string[]>(['', '', '', '', '', '']);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [resendTimer, setResendTimer] = useState(60);
  const [isResending, setIsResending] = useState(false);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    if (resendTimer <= 0) return;
    const timer = setInterval(() => setResendTimer((t) => t - 1), 1000);
    return () => clearInterval(timer);
  }, [resendTimer]);

  const handleChange = (index: number, value: string) => {
    if (!/^\d*$/.test(value)) return; // hanya angka

    const newOtp = [...otp];
    newOtp[index] = value.slice(-1);
    setOtp(newOtp);
    setError('');

    // Auto-focus ke input selanjutnya
    if (value && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    const newOtp = [...otp];
    pasted.split('').forEach((char, i) => {
      newOtp[i] = char;
    });
    setOtp(newOtp);
    inputRefs.current[Math.min(pasted.length, 5)]?.focus();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = otp.join('');

    if (code.length !== 6) {
      setError('Masukkan 6 digit kode OTP');
      return;
    }

    setIsLoading(true);

    const { error: verifyError } = await supabase.auth.verifyOtp({
      email,
      token: code,
      type: 'recovery', // tipe untuk reset password
    });

    setIsLoading(false);

    if (verifyError) {
      setError('Kode OTP salah atau sudah kedaluwarsa');
      setOtp(['', '', '', '', '', '']);
      inputRefs.current[0]?.focus();
      return;
    }

    onVerified();
  };

  const handleResend = async () => {
    setIsResending(true);
    await supabase.auth.resetPasswordForEmail(email);
    setIsResending(false);
    setResendTimer(60);
    setOtp(['', '', '', '', '', '']);
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-4 font-poppins">
      <div className="bg-white rounded-3xl border border-accent/60 p-10 w-full max-w-md shadow-sm">

        {/* Logo */}
        <div className="flex items-center gap-3 mb-8">
          <img
            src="/logo1.jpeg"
            alt="AQUOS Logo"
            className="w-11 h-11 object-cover rounded-xl"
          />
          <div>
            <h1 className="text-primary font-bold text-xl leading-tight">AQUOS</h1>
            <p className="text-secondary/60 text-xs tracking-wide">Water Quality Monitoring</p>
          </div>
        </div>

        {/* Icon */}
        <div className="w-14 h-14 rounded-2xl bg-accent/30 flex items-center justify-center mb-6">
          <ShieldCheck className="w-7 h-7 text-secondary" />
        </div>

        <h2 className="text-primary font-bold text-lg mb-1">Masukkan Kode OTP</h2>
        <p className="text-secondary/60 text-sm mb-1">
          Kami sudah kirim kode 6 digit ke:
        </p>
        <p className="text-primary font-semibold text-sm mb-7">{email}</p>

        <form onSubmit={handleSubmit}>
          {/* OTP Input boxes */}
          <div className="flex gap-2 justify-between mb-2" onPaste={handlePaste}>
            {otp.map((digit, index) => (
              <input
                key={index}
                ref={(el) => void (inputRefs.current[index] = el)}
                type="text"
                inputMode="numeric"
                maxLength={1}
                value={digit}
                onChange={(e) => handleChange(index, e.target.value)}
                onKeyDown={(e) => handleKeyDown(index, e)}
                className={`w-12 h-14 text-center text-xl font-bold rounded-xl border-2
                  text-primary outline-none transition-colors font-mono
                  ${error
                    ? 'border-red-400'
                    : digit
                      ? 'border-secondary bg-accent/10'
                      : 'border-accent focus:border-secondary'
                  }`}
              />
            ))}
          </div>

          {error && (
            <p className="text-xs text-red-500 mb-5 text-center">{error}</p>
          )}
          {!error && <div className="mb-5" />}

          {/* Submit */}
          <button
            type="submit"
            disabled={isLoading}
            className="w-full h-12 rounded-xl bg-primary text-white text-sm font-semibold
              flex items-center justify-center gap-2 hover:bg-secondary transition-colors
              disabled:opacity-60 disabled:cursor-not-allowed font-poppins mb-4"
          >
            {isLoading ? (
              <>
                <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/>
                </svg>
                Memverifikasi...
              </>
            ) : (
              'Verifikasi Kode'
            )}
          </button>

          {/* Resend */}
          <div className="text-center mb-4">
            {resendTimer > 0 ? (
              <p className="text-xs text-secondary/50">
                Kirim ulang kode dalam <span className="font-semibold text-secondary">{resendTimer}s</span>
              </p>
            ) : (
              <button
                type="button"
                onClick={handleResend}
                disabled={isResending}
                className="text-xs text-secondary hover:text-primary font-medium underline disabled:opacity-50"
              >
                {isResending ? 'Mengirim ulang...' : 'Kirim ulang kode'}
              </button>
            )}
          </div>

          {/* Back */}
          <button
            type="button"
            onClick={onBack}
            className="w-full h-11 rounded-xl border border-accent text-secondary text-sm font-medium
              flex items-center justify-center gap-2 hover:bg-accent/20 transition-colors font-poppins"
          >
            <ArrowLeft className="w-4 h-4" />
            Kembali
          </button>
        </form>

        <div className="flex items-center gap-3 mt-8">
          <div className="flex-1 h-px bg-accent/50" />
          <span className="text-xs text-accent">AQUOS v2.0</span>
          <div className="flex-1 h-px bg-accent/50" />
        </div>

        <p className="text-center text-xs text-secondary/40 mt-4">
          © 2026 AQUOS · Water Quality Monitoring System
        </p>
      </div>
    </div>
  );
};

export default OtpVerificationPage;