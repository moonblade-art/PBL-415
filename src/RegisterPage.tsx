import React, { useState } from 'react';
import { ArrowLeft, UserPlus, Eye, EyeOff } from 'lucide-react';
import { supabase } from './supabaseClient';

interface RegisterPageProps {
  onBack: () => void;
  onRegisterSuccess: () => void;
}

type PageState = 'form' | 'success';

const RegisterPage: React.FC<RegisterPageProps> = ({ onBack, onRegisterSuccess }) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [pageState, setPageState] = useState<PageState>('form');
  const [errors, setErrors] = useState<{
    name?: string;
    email?: string;
    password?: string;
    confirmPassword?: string;
    general?: string;
  }>({});

  const validate = () => {
    const newErrors: typeof errors = {};

    if (!name.trim()) {
      newErrors.name = 'Nama tidak boleh kosong';
    }
    if (!email || !/\S+@\S+\.\S+/.test(email)) {
      newErrors.email = 'Masukkan email yang valid';
    }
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

    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: name }, // simpan nama ke metadata
      },
    });

    setIsLoading(false);

    if (error) {
      setErrors({ general: error.message });
      return;
    }

    setPageState('success');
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

        {pageState === 'form' ? (
          <>
            {/* Icon */}
            <div className="w-14 h-14 rounded-2xl bg-accent/30 flex items-center justify-center mb-6">
              <UserPlus className="w-7 h-7 text-secondary" />
            </div>

            <h2 className="text-primary font-bold text-lg mb-1">Buat Akun Baru</h2>
            <p className="text-secondary/60 text-sm mb-7">
              Daftarkan akun untuk mengakses dashboard AQUOS
            </p>

            {/* General error */}
            {errors.general && (
              <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 mb-5">
                <p className="text-xs text-red-600">{errors.general}</p>
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate>

              {/* Nama */}
              <div className="mb-4">
                <label className="block text-xs font-semibold text-secondary/70 uppercase tracking-widest mb-2">
                  Nama Lengkap
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Nama kamu"
                  autoComplete="name"
                  className={`w-full h-11 rounded-xl border px-4 text-sm text-primary
                    placeholder-accent outline-none transition-colors font-poppins
                    ${errors.name
                      ? 'border-red-400 focus:border-red-500'
                      : 'border-accent focus:border-secondary'
                    }`}
                />
                {errors.name && (
                  <p className="text-xs text-red-500 mt-1">{errors.name}</p>
                )}
              </div>

              {/* Email */}
              <div className="mb-4">
                <label className="block text-xs font-semibold text-secondary/70 uppercase tracking-widest mb-2">
                  Email
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@aquos.id"
                  autoComplete="email"
                  className={`w-full h-11 rounded-xl border px-4 text-sm text-primary
                    placeholder-accent outline-none transition-colors font-poppins
                    ${errors.email
                      ? 'border-red-400 focus:border-red-500'
                      : 'border-accent focus:border-secondary'
                    }`}
                />
                {errors.email && (
                  <p className="text-xs text-red-500 mt-1">{errors.email}</p>
                )}
              </div>

              {/* Password */}
              <div className="mb-4">
                <label className="block text-xs font-semibold text-secondary/70 uppercase tracking-widest mb-2">
                  Password
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Min. 8 karakter"
                    autoComplete="new-password"
                    className={`w-full h-11 rounded-xl border px-4 pr-11 text-sm text-primary
                      placeholder-accent outline-none transition-colors font-poppins
                      ${errors.password
                        ? 'border-red-400 focus:border-red-500'
                        : 'border-accent focus:border-secondary'
                      }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-secondary/60 hover:text-secondary"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {errors.password && (
                  <p className="text-xs text-red-500 mt-1">{errors.password}</p>
                )}
              </div>

              {/* Konfirmasi Password */}
              <div className="mb-6">
                <label className="block text-xs font-semibold text-secondary/70 uppercase tracking-widest mb-2">
                  Konfirmasi Password
                </label>
                <div className="relative">
                  <input
                    type={showConfirm ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Ulangi password"
                    autoComplete="new-password"
                    className={`w-full h-11 rounded-xl border px-4 pr-11 text-sm text-primary
                      placeholder-accent outline-none transition-colors font-poppins
                      ${errors.confirmPassword
                        ? 'border-red-400 focus:border-red-500'
                        : 'border-accent focus:border-secondary'
                      }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirm(!showConfirm)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-secondary/60 hover:text-secondary"
                  >
                    {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {errors.confirmPassword && (
                  <p className="text-xs text-red-500 mt-1">{errors.confirmPassword}</p>
                )}
              </div>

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
                    Mendaftarkan...
                  </>
                ) : (
                  <>
                    <UserPlus className="w-4 h-4" />
                    Daftar Sekarang
                  </>
                )}
              </button>

              {/* Back */}
              <button
                type="button"
                onClick={onBack}
                className="w-full h-11 rounded-xl border border-accent text-secondary text-sm font-medium
                  flex items-center justify-center gap-2 hover:bg-accent/20 transition-colors font-poppins"
              >
                <ArrowLeft className="w-4 h-4" />
                Sudah punya akun? Masuk
              </button>
            </form>
          </>
        ) : (
          /* Success state */
          <>
            <div className="w-14 h-14 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center mb-6">
              <svg className="w-7 h-7 text-emerald-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
            </div>

            <h2 className="text-primary font-bold text-lg mb-1">Pendaftaran Berhasil!</h2>
            <p className="text-secondary/60 text-sm mb-2">
              Akun berhasil dibuat untuk:
            </p>
            <p className="text-primary font-semibold text-sm mb-4 bg-accent/20 rounded-xl px-4 py-3">
              {email}
            </p>
            <p className="text-secondary/50 text-xs mb-8 leading-relaxed">
              Cek inbox email kamu untuk verifikasi akun sebelum login.
            </p>

            <button
              type="button"
              onClick={onBack}
              className="w-full h-12 rounded-xl bg-primary text-white text-sm font-semibold
                flex items-center justify-center gap-2 hover:bg-secondary transition-colors font-poppins"
            >
              <ArrowLeft className="w-4 h-4" />
              Ke Halaman Login
            </button>
          </>
        )}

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

export default RegisterPage;