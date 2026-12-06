import { ArrowLeft, Mail, Send } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import api, { getErrorMessage } from '../api/axios.js';
import SahulatLogo, { BrandAccentBar } from '../components/SahulatLogo.jsx';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState({ type: '', text: '' });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatus({ type: '', text: '' });
    setSubmitting(true);
    try {
      const { data } = await api.post('/auth/forgot-password', { email: email.trim() });
      setStatus({
        type: 'success',
        text: data.message || 'If your email is registered, a reset link has been sent.',
      });
    } catch (err) {
      setStatus({ type: 'error', text: getErrorMessage(err) });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F8FB] flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-3xl shadow-xl border border-[#DCE6F0] overflow-hidden">
        <BrandAccentBar />
        <div className="p-8 space-y-5">
          <div className="flex items-center justify-between gap-2">
            <SahulatLogo showSubtitle={false} compact />
            <Link
              to="/login"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2B6CB0] hover:text-[#1D4ED8]"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to Sign In
            </Link>
          </div>

          <div>
            <h1 className="font-display text-2xl font-bold text-[#14263A]">
              Forgot Password
            </h1>
            <p className="text-xs text-[#475569] mt-1">
              Enter your registered email to receive a 15-minute password reset link.
            </p>
          </div>

          {status.text && (
            <div
              className={`p-3.5 rounded-xl text-xs border ${
                status.type === 'success'
                  ? 'bg-[#EAF4EE] border-[#1E7A3E]/30 text-[#1E7A3E]'
                  : 'bg-red-50 border-red-200 text-red-700'
              }`}
            >
              {status.text}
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

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-[#1E7A3E] hover:bg-[#2E8B57] text-white text-sm font-semibold transition-colors disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
              {submitting ? 'Sending Reset Link...' : 'Send Reset Link'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
