import React, { useState } from 'react';
import { ArrowLeft, Mail } from 'lucide-react';
import { supabase } from './supabaseClient';

interface ForgotPasswordPageProps {
  onBack: () => void;
  onCodeSent: (email: string) => void;
}

const ForgotPasswordPage: React.FC<ForgotPasswordPageProps> = ({
  onBack,
  onCodeSent,
}) => {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const validate = () => {
    if (!email.trim()) {
      setError('Email wajib diisi');
      return false;
    }

    const emailRegex = /\S+@\S+\.\S+/;

    if (!emailRegex.test(email)) {
      setError('Format email tidak valid');
      return false;
    }

    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validate()) return;

    setIsLoading(true);

    const { error } = await supabase.auth.resetPasswordForEmail(email);

    setIsLoading(false);

    if (error) {
      setError('Gagal mengirim kode OTP. Coba lagi.');
      return;
    }

    onCodeSent(email);
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-4 font-poppins">
      <div className="bg-white rounded-3xl border border-accent/60 p-10 w-full max-w-md shadow-sm">

        <div className="flex items-center gap-3 mb-8">
          <img
            src="/logo1.jpeg"
            alt="AQUOS Logo"
            className="w-11 h-11 object-cover rounded-xl"
          />
          <div>
            <h1 className="text-primary font-bold text-xl leading-tight">
              AQUOS
            </h1>
            <p className="text-secondary/60 text-xs tracking-wide">
              Water Quality Monitoring
            </p>
          </div>
        </div>

        <div className="w-14 h-14 rounded-2xl bg-accent/30 flex items-center justify-center mb-6">
          <Mail className="w-7 h-7 text-secondary" />
        </div>

        <h2 className="text-primary font-bold text-lg mb-1">
          Lupa Password?
        </h2>

        <p className="text-secondary/60 text-sm mb-7">
          Masukkan email akunmu. Kami akan mengirim kode OTP untuk reset password.
        </p>

        <form onSubmit={handleSubmit} noValidate>
          <div className="mb-6">
            <label className="block text-xs font-semibold text-secondary/70 uppercase tracking-widest mb-2">
              Email
            </label>

            <input
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (error) setError('');
              }}
              placeholder="admin@aquos.id"
              autoComplete="email"
              autoFocus
              className={`w-full h-11 rounded-xl border px-4 text-sm text-primary
              placeholder-accent outline-none transition-colors font-poppins
              ${
                error
                  ? 'border-red-400 focus:border-red-500'
                  : 'border-accent focus:border-secondary'
              }`}
            />

            {error && (
              <p className="text-xs text-red-500 mt-1">
                {error}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full h-12 rounded-xl bg-primary text-white text-sm font-semibold
            flex items-center justify-center gap-2 hover:bg-secondary transition-colors
            disabled:opacity-60 disabled:cursor-not-allowed font-poppins mb-4"
          >
            {isLoading ? (
              <>Mengirim...</>
            ) : (
              <>
                <Mail className="w-4 h-4" />
                Kirim OTP
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onBack}
            className="w-full h-11 rounded-xl border border-accent text-secondary text-sm font-medium
            flex items-center justify-center gap-2 hover:bg-accent/20 transition-colors font-poppins"
          >
            <ArrowLeft className="w-4 h-4" />
            Kembali ke Login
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

export default ForgotPasswordPage;