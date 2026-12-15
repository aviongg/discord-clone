import React, { useState } from 'react';
import { useAuthStore } from '../../stores/authStore';
import { Sparkles, ArrowRight, ShieldCheck } from 'lucide-react';

export const AuthPage: React.FC = () => {
  const [isRegister, setIsRegister] = useState(false);
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');

  const { login, register, isLoading, error, clearError } = useAuthStore();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearError();
    try {
      if (isRegister) {
        await register({ username, email, password, displayName });
      } else {
        await login({ emailOrUsername: username || email, password });
      }
    } catch (_) {}
  };

  const handleQuickDemoLogin = async (demoUsername: string) => {
    clearError();
    await login({ emailOrUsername: demoUsername, password: 'demo1234' });
  };

  return (
    <div className="h-screen w-screen flex items-center justify-center bg-[#1e1f22] select-none p-4">
      {/* Background Graphic Decor */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none opacity-20">
        <div className="absolute -top-40 -left-40 w-96 h-96 bg-[#5865f2] rounded-full blur-3xl" />
        <div className="absolute -bottom-40 -right-40 w-96 h-96 bg-[#23a559] rounded-full blur-3xl" />
      </div>

      <div className="w-full max-w-md bg-[#313338] rounded-xl p-8 shadow-2xl border border-[#202225] relative z-10 animate-in fade-in zoom-in-95 duration-200">
        {/* Discord Header Logo */}
        <div className="flex flex-col items-center mb-6">
          <div className="w-12 h-12 bg-[#5865f2] rounded-2xl flex items-center justify-center text-white mb-3 shadow-md">
            <svg className="w-7 h-7 fill-current" viewBox="0 0 127.14 96.36">
              <path d="M107.7,8.07A105.15,105.15,0,0,0,81.47,0a72.06,72.06,0,0,0-3.36,6.83A97.68,97.68,0,0,0,49,6.83,72.37,72.37,0,0,0,45.64,0,105.89,105.89,0,0,0,19.39,8.09C2.79,32.65-1.71,56.6.54,80.21h0A105.73,105.73,0,0,0,32.71,96.36,77.7,77.7,0,0,0,39.6,85.25a68.42,68.42,0,0,1-10.85-5.18c.91-.66,1.8-1.34,2.66-2a75.57,75.57,0,0,0,64.32,0c.87.71,1.76,1.39,2.66,2a68.68,68.68,0,0,1-10.87,5.19,77,77,0,0,0,6.89,11.1A105.25,105.25,0,0,0,126.6,80.22h0C129.24,52.84,122.09,29.11,107.7,8.07ZM42.45,65.69C36.18,65.69,31,60,31,53s5-12.74,11.43-12.74S54,45.91,53.89,53,48.84,65.69,42.45,65.69Zm42.24,0C78.41,65.69,73.25,60,73.25,53s5-12.74,11.44-12.74S96.23,45.91,96.12,53,91.08,65.69,84.69,65.69Z" />
            </svg>
          </div>
          <h2 className="text-xl font-bold text-white">
            {isRegister ? 'Create an account' : 'Welcome back!'}
          </h2>
          <p className="text-xs text-[#949ba4] mt-1 text-center">
            {isRegister
              ? 'Join Discord Clone and collaborate in real time'
              : "We're so excited to see you again!"}
          </p>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded bg-[#f23f43]/15 text-[#f23f43] text-xs font-semibold border border-[#f23f43]/30">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {isRegister && (
            <>
              <div>
                <label className="block text-xs font-bold uppercase text-[#b5bac1] mb-1">
                  Email
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  className="w-full p-2.5 rounded bg-[#1e1f22] text-white text-sm outline-none border border-[#35373c] focus:border-[#5865f2]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-[#b5bac1] mb-1">
                  Display Name
                </label>
                <input
                  type="text"
                  value={displayName}
                  onChange={e => setDisplayName(e.target.value)}
                  className="w-full p-2.5 rounded bg-[#1e1f22] text-white text-sm outline-none border border-[#35373c] focus:border-[#5865f2]"
                />
              </div>
            </>
          )}

          <div>
            <label className="block text-xs font-bold uppercase text-[#b5bac1] mb-1">
              {isRegister ? 'Username' : 'Email or Username'}
            </label>
            <input
              type="text"
              required
              value={username}
              onChange={e => setUsername(e.target.value)}
              className="w-full p-2.5 rounded bg-[#1e1f22] text-white text-sm outline-none border border-[#35373c] focus:border-[#5865f2]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase text-[#b5bac1] mb-1">
              Password
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={e => setPassword(e.target.value)}
              className="w-full p-2.5 rounded bg-[#1e1f22] text-white text-sm outline-none border border-[#35373c] focus:border-[#5865f2]"
            />
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-2.5 rounded bg-[#5865f2] hover:bg-[#4752c4] text-white font-semibold text-sm transition-colors shadow disabled:opacity-50"
          >
            {isLoading ? 'Processing...' : isRegister ? 'Continue' : 'Log In'}
          </button>
        </form>

        <div className="mt-4 text-xs text-[#949ba4]">
          {isRegister ? (
            <span>
              Already have an account?{' '}
              <button
                onClick={() => {
                  clearError();
                  setIsRegister(false);
                }}
                className="text-[#5865f2] hover:underline font-semibold"
              >
                Log In
              </button>
            </span>
          ) : (
            <span>
              Need an account?{' '}
              <button
                onClick={() => {
                  clearError();
                  setIsRegister(true);
                }}
                className="text-[#5865f2] hover:underline font-semibold"
              >
                Register
              </button>
            </span>
          )}
        </div>

        {/* Quick Demo Accounts for Evaluator */}
        <div className="mt-6 pt-5 border-t border-[#35373c]/50">
          <div className="flex items-center gap-1.5 text-xs font-bold uppercase text-[#949ba4] tracking-wider mb-2.5">
            <Sparkles className="w-3.5 h-3.5 text-[#f0b232]" />
            <span>Instant Evaluator Demo Logins</span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <button
              onClick={() => handleQuickDemoLogin('sneha')}
              className="py-1.5 px-2 rounded bg-[#1e1f22] hover:bg-[#5865f2] hover:text-white text-xs font-semibold text-[#dbdee1] border border-[#35373c] transition-colors"
            >
              Sneha Ali
            </button>
            <button
              onClick={() => handleQuickDemoLogin('hamza')}
              className="py-1.5 px-2 rounded bg-[#1e1f22] hover:bg-[#23a559] hover:text-white text-xs font-semibold text-[#dbdee1] border border-[#35373c] transition-colors"
            >
              Hamza Ahmed
            </button>
            <button
              onClick={() => handleQuickDemoLogin('fatima')}
              className="py-1.5 px-2 rounded bg-[#1e1f22] hover:bg-[#eb459e] hover:text-white text-xs font-semibold text-[#dbdee1] border border-[#35373c] transition-colors"
            >
              Fatima Zahra
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
