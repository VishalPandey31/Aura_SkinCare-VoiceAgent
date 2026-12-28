import React, { useState } from 'react';
import { Mail, Lock, Eye, EyeOff, ArrowRight } from 'lucide-react';
import { AuraLotusLogo } from './AuraArtwork';

export function LoginView({ onSignIn }) {
  const [email, setEmail] = useState('vishal.manager@auraskincare.in');
  const [password, setPassword] = useState('AuraManager@2026');
  const [showPass, setShowPass] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    onSignIn({ name: 'Vishal Pandey', role: 'Manager', email });
  };

  return (
    <div className="min-h-screen bg-[#070510] flex items-center justify-center p-4 sm:p-8 relative overflow-hidden">
      {/* Ambient glows */}
      <div className="absolute -top-32 -left-32 w-96 h-96 rounded-full bg-amber-500/15 blur-3xl pointer-events-none" />
      <div className="absolute -bottom-32 -right-32 w-96 h-96 rounded-full bg-violet-600/20 blur-3xl pointer-events-none" />

      <div className="max-w-4xl w-full rounded-3xl overflow-hidden border border-white/10 shadow-2xl grid grid-cols-1 md:grid-cols-12 bg-[#110d22]">
        {/* Left Royal Sunset Brand Side */}
        <div className="md:col-span-6 relative p-8 sm:p-10 flex flex-col justify-center items-center text-center bg-gradient-to-br from-[#614338] via-[#4a2f46] to-[#1f1635] text-white min-h-[320px] overflow-hidden">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_35%,rgba(243,203,137,0.35),transparent_60%)]" />
          {/* Palace skyline silhouette */}
          <svg
            viewBox="0 0 400 120"
            className="absolute bottom-0 left-0 right-0 w-full opacity-35 text-[#140d21]"
            fill="currentColor"
            aria-hidden="true"
          >
            <path d="M0 120V92H28V66L40 50L52 66V92H84V72C84 44 114 34 126 18C138 34 168 44 168 72V92H208V58L222 42L236 58V92H268V70C268 48 292 40 302 26C312 40 336 48 336 70V92H372V62L386 48L400 62V120H0Z" />
          </svg>

          <div className="relative z-10 flex flex-col items-center">
            <AuraLotusLogo className="w-16 h-16 mb-3" />
            <h1 className="text-4xl font-serif font-semibold tracking-tight text-[#fde9c9]">Aura</h1>
            <p className="text-sm text-[#f3cb89]/90 tracking-widest uppercase mt-0.5">Skincare</p>
            <p className="text-base font-medium text-white/95 mt-6 leading-snug">
              Smarter Support.
              <br />
              Happier Customers.
            </p>
          </div>
        </div>

        {/* Right Sign-In Form */}
        <div className="md:col-span-6 p-8 sm:p-10 bg-[#0d0a1c] text-white flex flex-col justify-between">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">Welcome Back</h2>
            <p className="text-xs text-slate-400 mt-1">Sign in to your Aura Support Manager console</p>

            <form onSubmit={handleSubmit} className="mt-7 space-y-4">
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email Address"
                  required
                  className="w-full pl-10 pr-4 py-3 rounded-xl bg-[#151129] border border-white/10 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#e8b873]"
                />
              </div>

              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPass ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Password"
                  required
                  className="w-full pl-10 pr-10 py-3 rounded-xl bg-[#151129] border border-white/10 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#e8b873]"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((s) => !s)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                >
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>

              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-gradient-to-r from-[#f3cb89] to-[#dfad6b] hover:from-[#fae0b0] hover:to-[#ebbd7c] text-[#1a1325] font-semibold text-sm shadow-lg shadow-amber-500/20 flex items-center justify-center gap-2 transition"
              >
                Sign In
                <ArrowRight className="w-4 h-4" />
              </button>

              <div className="text-center">
                <button
                  type="button"
                  onClick={handleSubmit}
                  className="text-xs text-slate-400 hover:text-[#f3cb89] transition"
                >
                  Quick Demo Manager Access (No Password Required)
                </button>
              </div>
            </form>
          </div>

          <div className="pt-6 text-center text-[11px] text-slate-500">
            Secured with <span className="text-rose-400">♥</span> by Aura Skincare
          </div>
        </div>
      </div>
    </div>
  );
}
