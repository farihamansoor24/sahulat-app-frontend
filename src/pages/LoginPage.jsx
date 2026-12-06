import gsap from 'gsap';
import { ArrowRight, Lock, Mail, Search } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { getErrorMessage } from '../api/axios.js';
import SahulatLogo, { BrandAccentBar } from '../components/SahulatLogo.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export default function LoginPage() {
  const { login, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const cardRef = useRef(null);

  useEffect(() => {
    if (isAuthenticated) {
      navigate('/dashboard', { replace: true });
    }
  }, [isAuthenticated, navigate]);

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return undefined;
    const ctx = gsap.context(() => {
      gsap.from(cardRef.current, {
        y: 20,
        opacity: 0,
        duration: 0.45,
        ease: 'power2.out',
      });
    });
    return () => ctx.revert();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await login({ email: email.trim(), password });
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to sign in. Please check your credentials.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F8FB] flex items-center justify-center p-4 sm:p-6">
      <div
        ref={cardRef}
        className="max-w-4xl w-full bg-white rounded-3xl shadow-xl border border-[#DCE6F0] overflow-hidden"
      >
        <BrandAccentBar />
        <div className="grid grid-cols-1 lg:grid-cols-12">
          {/* Brand Panel */}
          <div className="lg:col-span-5 bg-[#14263A] text-white p-8 flex flex-col justify-between">
            <div>
              <div className="inline-flex bg-white rounded-2xl px-4 py-3 shadow-sm">
                <SahulatLogo showSubtitle />
              </div>

              <h1 className="font-display text-2xl sm:text-3xl font-bold mt-8 leading-tight text-balance">
                Trusted Home &amp; Health Services at Your Doorstep
              </h1>
              <p className="text-sm text-[#94A3B8] mt-3 leading-relaxed">
                Book verified professionals across Karachi, follow live arrival milestones, and pay
                with Sahulat Wallet.
              </p>
            </div>

            <div className="mt-8 pt-6 border-t border-white/10 space-y-3">
              <Link
                to="/track/SH-2026-0001"
                className="inline-flex items-center gap-2 text-xs font-semibold text-[#86EFAC] hover:text-white transition-colors"
              >
                <Search className="w-4 h-4" />
                Track an existing booking (SH-2026-XXXX)
              </Link>
            </div>
          </div>

          {/* Form Panel */}
          <div className="lg:col-span-7 p-8 sm:p-10 flex flex-col justify-center">
            <div className="mb-6">
              <h2 className="font-display text-2xl font-bold text-[#14263A]">Sign In</h2>
              <p className="text-xs text-[#475569] mt-1">
                Access your Customer, Provider, or Admin workspace
              </p>
            </div>

            {error && (
              <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#14263A] mb-1.5">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    placeholder="name@sahulat.pk"
                    className="w-full pl-10 pr-4 py-2.5 text-sm rounded-xl border border-[#DCE6F0] bg-[#F4F8FB] focus:outline-none focus:border-[#2B6CB0]"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold text-[#14263A]">Password</label>
                  <Link
                    to="/forgot-password"
                    className="text-xs font-semibold text-[#2B6CB0] hover:underline"
                  >
                    Forgot password?
                  </Link>
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    placeholder="Enter your password"
                    className="w-full pl-10 pr-4 py-2.5 text-sm rounded-xl border border-[#DCE6F0] bg-[#F4F8FB] focus:outline-none focus:border-[#2B6CB0]"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-[#1E7A3E] hover:bg-[#2E8B57] text-white text-sm font-semibold transition-colors disabled:opacity-50"
              >
                <span>{submitting ? 'Signing in...' : 'Sign In to Sahulat'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            <p className="mt-6 text-center text-xs text-[#475569]">
              New to Sahulat?{' '}
              <Link to="/register" className="font-bold text-[#2B6CB0] hover:underline">
                Create an account
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
