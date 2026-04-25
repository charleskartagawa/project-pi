import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { CircleNotch, TrendUp } from '@phosphor-icons/react';

export default function Login({ setAuth }: { setAuth: (val: boolean) => void }) {
  const [email, setEmail] = useState('demo@sahamcerdas.com');
  const [password, setPassword] = useState('password123');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await api.post('/auth/login', { email, password });
      localStorage.setItem('token', res.data.token);
      localStorage.setItem('user', JSON.stringify(res.data.user));
      setAuth(true);
      navigate('/');
    } catch (err: any) {
      setError(err.response?.data?.error || 'Login failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="min-h-screen flex"
      style={{ background: '#0F1117' }}
    >
      {/* Left Panel — Branding */}
      <div
        className="hidden lg:flex flex-col justify-between w-[45%] p-12 relative overflow-hidden"
        style={{ background: 'linear-gradient(145deg, #1A1830 0%, #0F1117 100%)' }}
      >
        {/* Decorative grid */}
        <div
          className="absolute inset-0 opacity-[0.04]"
          style={{
            backgroundImage: 'linear-gradient(rgba(255,255,255,0.5) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.5) 1px, transparent 1px)',
            backgroundSize: '48px 48px'
          }}
        />
        {/* Glow blob */}
        <div
          className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-80 rounded-full opacity-20 blur-3xl pointer-events-none"
          style={{ background: 'radial-gradient(circle, #5B4FDE 0%, transparent 70%)' }}
        />

        <div className="relative z-10">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center"
              style={{ background: 'linear-gradient(135deg, #5B4FDE 0%, #8B7FF0 100%)' }}>
              <TrendUp size={18} weight="bold" className="text-white" />
            </div>
            <span className="text-white font-bold text-[15px]">StockSense</span>
          </div>
        </div>

        <div className="relative z-10">
          <h1 className="text-white text-4xl font-bold leading-tight mb-4">
            Analisis Pasar IDX<br />
            <span style={{ color: '#A598FF' }}>Lebih Cerdas.</span>
          </h1>
          <p className="text-gray-400 text-[15px] leading-relaxed max-w-xs">
            Pantau portofolio, analisis sentimen berita, dan dapatkan rekomendasi berbasis NLP secara real-time.
          </p>

          <div className="mt-10 flex items-center gap-6">
            {[
              { label: 'Saham IDX', value: '50+' },
              { label: 'AI Model', value: 'IndoBERT' },
              { label: 'Data Source', value: 'Hybrid' },
            ].map((stat) => (
              <div key={stat.label}>
                <p className="text-white font-bold text-xl">{stat.value}</p>
                <p className="text-gray-500 text-[12px] mt-0.5">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>

        <p className="text-gray-600 text-[12px] relative z-10">
          © 2025 StockSense. IDX Analytics Platform.
        </p>
      </div>

      {/* Right Panel — Login Form */}
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="w-full max-w-sm animate-fade-in-up">
          
          {/* Mobile logo */}
          <div className="flex items-center gap-2 mb-10 lg:hidden">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center"
              style={{ background: 'linear-gradient(135deg, #5B4FDE 0%, #8B7FF0 100%)' }}>
              <TrendUp size={18} weight="bold" className="text-white" />
            </div>
            <span className="text-white font-bold text-[15px]">StockSense</span>
          </div>

          <div className="mb-8">
            <h2 className="text-white text-[26px] font-bold tracking-tight">Welcome back</h2>
            <p className="text-gray-400 text-[14px] mt-1.5">Masuk ke akun Anda untuk melanjutkan.</p>
          </div>

          <form className="space-y-4" onSubmit={handleLogin}>
            {error && (
              <div className="text-[#F87171] text-[13px] font-medium bg-[rgba(225,29,72,0.1)] border border-[rgba(225,29,72,0.2)] px-4 py-3 rounded-lg">
                {error}
              </div>
            )}

            <div>
              <label className="block text-[12px] font-semibold text-gray-400 uppercase tracking-widest mb-2">Email</label>
              <input
                type="email"
                required
                placeholder="your@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                style={{
                  width: '100%',
                  background: 'rgba(255,255,255,0.05)',
                  border: '1.5px solid rgba(255,255,255,0.1)',
                  borderRadius: '10px',
                  padding: '11px 14px',
                  fontSize: '14px',
                  fontWeight: 500,
                  color: '#F9FAFB',
                  outline: 'none',
                  transition: 'border-color 0.18s ease, box-shadow 0.18s ease',
                  fontFamily: "'Plus Jakarta Sans', sans-serif"
                }}
                onFocus={(e) => {
                  e.target.style.borderColor = '#5B4FDE';
                  e.target.style.boxShadow = '0 0 0 3px rgba(91,79,222,0.2)';
                }}
                onBlur={(e) => {
                  e.target.style.borderColor = 'rgba(255,255,255,0.1)';
                  e.target.style.boxShadow = 'none';
                }}
              />
            </div>

            <div>
              <label className="block text-[12px] font-semibold text-gray-400 uppercase tracking-widest mb-2">Password</label>
              <input
                type="password"
                required
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                style={{
                  width: '100%',
                  background: 'rgba(255,255,255,0.05)',
                  border: '1.5px solid rgba(255,255,255,0.1)',
                  borderRadius: '10px',
                  padding: '11px 14px',
                  fontSize: '14px',
                  fontWeight: 500,
                  color: '#F9FAFB',
                  outline: 'none',
                  transition: 'border-color 0.18s ease, box-shadow 0.18s ease',
                  fontFamily: "'Plus Jakarta Sans', sans-serif"
                }}
                onFocus={(e) => {
                  e.target.style.borderColor = '#5B4FDE';
                  e.target.style.boxShadow = '0 0 0 3px rgba(91,79,222,0.2)';
                }}
                onBlur={(e) => {
                  e.target.style.borderColor = 'rgba(255,255,255,0.1)';
                  e.target.style.boxShadow = 'none';
                }}
              />
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={loading}
                className="bg-violet-600 hover:bg-violet-700 text-white font-semibold rounded-lg w-full flex items-center justify-center h-[46px] text-[14.5px] transition-colors shadow-sm"
              >
                {loading ? <CircleNotch className="animate-spin" size={20} weight="bold" /> : 'Masuk ke Dashboard'}
              </button>
            </div>
          </form>

          <p className="text-gray-600 text-[12px] text-center mt-8">
            Demo: demo@sahamcerdas.com / password123
          </p>
        </div>
      </div>
    </div>
  );
}
