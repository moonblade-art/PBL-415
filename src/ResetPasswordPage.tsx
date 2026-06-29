import React, { useState } from 'react';
import { Eye, EyeOff, KeyRound } from 'lucide-react';
import { supabase } from './supabaseClient';

interface ResetPasswordPageProps {
  onSuccess: () => void;
}

const ResetPasswordPage: React.FC<ResetPasswordPageProps> = ({ onSuccess }) => {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState<{ password?: string; confirmPassword?: string; general?: string }>({});

  const validate = () => {
    const newErrors: typeof errors = {};
    if (password.length < 8) {
      newErrors.password = 'Password minimal 8 karakter';
    }
    if (confirmPassword !== password) {
      newErrors.confirmPassword = 'Password tidak cocok';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setIsLoading(true);

    const { error } = await supabase.auth.updateUser({ password });

    setIsLoading(false);

    if (error) {
      setErrors({ general: error.message });
      return;
    }

    onSuccess();
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-4 font-poppins">
      <div className="bg-white rounded-3xl border border-accent/60 p-10 w-full max-w-md shadow-sm">

        <div className="flex items-center gap-3 mb-8">
          <img src="/logo1.jpeg" alt="AQUOS Logo" className="w-11 h-11 object-cover rounded-xl" />
          <div>
            <h1 className="text-primary font-bold text-xl leading-tight">AQUOS</h1>
            <p className="text-secondary/60 text-xs tracking-wide">Water Quality Monitoring</p>
          </div>
        </div>

        <div className="w-14 h-14 rounded-2xl bg-accent/30 flex items-center justify-center mb-6">
          <KeyRound className="w-7 h-7 text-secondary" />
        </div>

        <h2 className="text-primary font-bold text-lg mb-1">Buat Password Baru</h2>
        <p className="text-secondary/60 text-sm mb-7">
          Kode terverifikasi! Sekarang buat password baru kamu.
        </p>

        {errors.general && (
          <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 mb-5">
            <p className="text-xs text-red-600">{errors.general}</p>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate>
          <div className="mb-4">
            <label className="block text-xs font-semibold text-secondary/70 uppercase tracking-widest mb-2">
              Password Baru
            </label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Min. 8 karakter"
                autoComplete="new-password"
                autoFocus
                className={`w-full h-11 rounded-xl border px-4 pr-11 text-sm text-primary
                  placeholder-accent outline-none transition-colors font-poppins
                  ${errors.password ? 'border-red-400 focus:border-red-500' : 'border-accent focus:border-secondary'}`}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-secondary/60 hover:text-secondary"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            {errors.password && <p className="text-xs text-red-500 mt-1">{errors.password}</p>}
          </div>

          <div className="mb-6">
            <label className="block text-xs font-semibold text-secondary/70 uppercase tracking-widest mb-2">
              Konfirmasi Password
            </label>
            <div className="relative">
              <input
                type={showConfirm ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Ulangi password baru"
                autoComplete="new-password"
                className={`w-full h-11 rounded-xl border px-4 pr-11 text-sm text-primary
                  placeholder-accent outline-none transition-colors font-poppins
                  ${errors.confirmPassword ? 'border-red-400 focus:border-red-500' : 'border-accent focus:border-secondary'}`}
              />
              <button
                type="button"
                onClick={() => setShowConfirm(!showConfirm)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-secondary/60 hover:text-secondary"
              >
                {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            {errors.confirmPassword && <p className="text-xs text-red-500 mt-1">{errors.confirmPassword}</p>}
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full h-12 rounded-xl bg-primary text-white text-sm font-semibold
              flex items-center justify-center gap-2 hover:bg-secondary transition-colors
              disabled:opacity-60 disabled:cursor-not-allowed font-poppins"
          >
            {isLoading ? 'Menyimpan...' : 'Simpan Password Baru'}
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

export default ResetPasswordPage;