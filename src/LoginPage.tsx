import React, { useState } from 'react';
import { Eye, EyeOff, LogIn } from 'lucide-react';
import { supabase } from './supabaseClient';

interface LoginPageProps {
  onLoginSuccess: () => void;
  onForgotPassword: () => void;
  onRegister: () => void; // ← tambah ini
}

const LoginPage: React.FC<LoginPageProps> = ({ 
  onLoginSuccess, 
  onForgotPassword,
  onRegister  // ← tambah ini
}) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});

  const validate = () => {
    const newErrors: { email?: string; password?: string } = {};
    if (!email || !/\S+@\S+\.\S+/.test(email)) {
      newErrors.email = 'Masukkan email yang valid';
    }
    if (password.length < 8) {
      newErrors.password = 'Password minimal 8 karakter';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
  e.preventDefault();
  if (!validate()) return;

  setIsLoading(true);

  const { error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  setIsLoading(false);

  if (error) {
    // Tampilkan error dari Supabase
    setErrors({ password: 'Email atau password salah' });
    return;
  }

  // onLoginSuccess dipanggil otomatis lewat onAuthStateChange di App.tsx
  // tapi bisa juga panggil manual:
  onLoginSuccess();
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

        {/* Status pill */}
        <div className="flex items-center gap-2 bg-emerald-50 border border-emerald-200 rounded-full px-4 py-2 mb-8 w-fit">
          <span className="relative flex h-2.5 w-2.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500" />
          </span>
          <span className="text-xs text-emerald-700">Sistem aktif · 3 perangkat terhubung</span>
        </div>

        <h2 className="text-primary font-bold text-lg mb-1">Masuk ke Dashboard</h2>
        <p className="text-secondary/60 text-sm mb-7">Monitor kualitas air secara real-time</p>

        <form onSubmit={handleSubmit} noValidate>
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
              className={`w-full h-11 rounded-xl border px-4 text-sm text-primary placeholder-accent
                outline-none transition-colors font-poppins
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
          <div className="mb-5">
            <label className="block text-xs font-semibold text-secondary/70 uppercase tracking-widest mb-2">
              Password
            </label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                autoComplete="current-password"
                className={`w-full h-11 rounded-xl border px-4 pr-11 text-sm text-primary placeholder-accent
                  outline-none transition-colors font-poppins
                  ${errors.password
                    ? 'border-red-400 focus:border-red-500'
                    : 'border-accent focus:border-secondary'
                  }`}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-secondary/60 hover:text-secondary transition-colors"
                aria-label="Toggle password visibility"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            {errors.password && (
              <p className="text-xs text-red-500 mt-1">{errors.password}</p>
            )}
          </div>

          {/* Remember me + Forgot */}
          <div className="flex items-center justify-between mb-6">
  <label className="flex items-center gap-2 text-sm text-secondary/70 cursor-pointer select-none">
    <input
      type="checkbox"
      checked={rememberMe}
      onChange={(e) => setRememberMe(e.target.checked)}
      className="w-4 h-4 accent-secondary cursor-pointer"
    />
    Ingat saya
  </label>
  <button
  type="button"
  onClick={onForgotPassword}
  className="text-sm text-secondary/70 hover:text-primary border-b border-dashed border-accent transition-colors"
>
  Lupa password?
</button>
</div>

          {/* Submit */}
          <button
            type="submit"
            disabled={isLoading}
            className="w-full h-12 rounded-xl bg-primary text-white text-sm font-semibold
              flex items-center justify-center gap-2 hover:bg-secondary transition-colors
              disabled:opacity-60 disabled:cursor-not-allowed font-poppins"
          >
            {isLoading ? (
              <>
                <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/>
                </svg>
                Memuat...
              </>
            ) : (
              <>
                <LogIn className="w-4 h-4" />
                Masuk ke Sistem
              </>
            )}
          </button>
          {/* Tambah ini setelah tombol submit */}
<button
  type="button"
  onClick={onRegister}
  className="w-full h-11 rounded-xl border border-accent text-secondary text-sm font-medium
    flex items-center justify-center gap-2 hover:bg-accent/20 transition-colors font-poppins mt-3"
>
  Belum punya akun? Daftar
</button>
        </form>

        <div className="flex items-center gap-3 mt-6">
          <div className="flex-1 h-px bg-accent/50" />
          <span className="text-xs text-accent">AQUOS v0.001</span>
          <div className="flex-1 h-px bg-accent/50" />
        </div>

        <p className="text-center text-xs text-secondary/40 mt-4">
          © 2026 AQUOS · Water Quality Monitoring System
        </p>
      </div>
    </div>
  );
};

export default LoginPage;