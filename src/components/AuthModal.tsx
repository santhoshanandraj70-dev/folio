import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { loginUser, registerUser } from '../lib/api.ts';
import type { User } from '../types.ts';

interface AuthModalProps {
  isOpen: boolean;
  initialMode?: 'login' | 'register';
  contextMessage?: string;
  onClose: () => void;
  onSuccess: (token: string, user: User) => void;
}

export function AuthModal({
  isOpen,
  initialMode = 'login',
  contextMessage,
  onClose,
  onSuccess,
}: AuthModalProps) {
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [bio, setBio] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setMode(initialMode);
    setError('');
  }, [initialMode, isOpen]);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) {
    return null;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const response =
        mode === 'login'
          ? await loginUser({ email, password })
          : await registerUser({ name, email, password, bio });
      setPassword('');
      onSuccess(response.token, response.user);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to authenticate.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/45 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="w-full max-w-md bg-[#FAF9F6] border border-stone-200 rounded-xl shadow-xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-5 border-b border-stone-200">
          <div>
            <h2 id="auth-modal-title" className="font-serif text-2xl font-semibold text-stone-900">
              {mode === 'login' ? 'Sign in to Folio' : 'Create your author account'}
            </h2>
            {contextMessage ? (
              <p className="text-sm text-stone-600 mt-1">{contextMessage}</p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-2 text-stone-500 hover:text-stone-900 rounded-md transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-6 pt-4">
          <div className="grid grid-cols-2 gap-1 p-1 bg-stone-200/70 rounded-lg">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
              }}
              className={`py-2 text-sm font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                mode === 'login'
                  ? 'bg-white text-stone-900 shadow-sm'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError('');
              }}
              className={`py-2 text-sm font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                mode === 'register'
                  ? 'bg-white text-stone-900 shadow-sm'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              Create Account
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error ? (
            <div
              role="alert"
              className="px-4 py-3 text-sm text-red-800 bg-red-50 border border-red-200 rounded-lg"
            >
              {error}
            </div>
          ) : null}

          {mode === 'register' ? (
            <div>
              <label htmlFor="auth-name" className="block text-sm font-medium text-stone-800 mb-1.5">
                Full Name
              </label>
              <input
                id="auth-name"
                type="text"
                required
                minLength={2}
                maxLength={60}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Julian Mercer"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-stone-300 rounded-lg text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[#1E40AF] focus:ring-1 focus:ring-[#1E40AF]"
              />
            </div>
          ) : null}

          <div>
            <label htmlFor="auth-email" className="block text-sm font-medium text-stone-800 mb-1.5">
              Email Address
            </label>
            <input
              id="auth-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-stone-300 rounded-lg text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[#1E40AF] focus:ring-1 focus:ring-[#1E40AF]"
            />
          </div>

          <div>
            <label
              htmlFor="auth-password"
              className="block text-sm font-medium text-stone-800 mb-1.5"
            >
              Password
            </label>
            <input
              id="auth-password"
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={mode === 'register' ? 'Minimum 8 characters' : 'Enter your password'}
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-stone-300 rounded-lg text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[#1E40AF] focus:ring-1 focus:ring-[#1E40AF]"
            />
          </div>

          {mode === 'register' ? (
            <div>
              <label htmlFor="auth-bio" className="block text-sm font-medium text-stone-800 mb-1.5">
                Short Author Bio <span className="text-stone-400 font-normal">(optional)</span>
              </label>
              <textarea
                id="auth-bio"
                rows={2}
                maxLength={280}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Architect, essayist, or curious reader..."
                className="w-full px-3.5 py-2 text-sm bg-white border border-stone-300 rounded-lg text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[#1E40AF] focus:ring-1 focus:ring-[#1E40AF]"
              />
            </div>
          ) : null}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 px-4 text-sm font-medium text-white bg-[#141413] hover:bg-[#1E40AF] disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
          >
            {submitting
              ? mode === 'login'
                ? 'Signing in...'
                : 'Creating account...'
              : mode === 'login'
                ? 'Sign In'
                : 'Create Account'}
          </button>
        </form>
      </div>
    </div>
  );
}
