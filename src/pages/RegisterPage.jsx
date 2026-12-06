import gsap from 'gsap';
import { ArrowRight, KeyRound, Lock, Mail, MapPin, Phone, User } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { getErrorMessage } from '../api/axios.js';
import SahulatLogo, { BrandAccentBar } from '../components/SahulatLogo.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const KARACHI_AREAS = [
  'Clifton, Karachi',
  'DHA Phase 6, Karachi',
  'Gulshan-e-Iqbal, Karachi',
  'PECHS, Karachi',
  'North Nazimabad, Karachi',
  'Bahadurabad, Karachi',
  'Saddar, Karachi',
];

export default function RegisterPage() {
  const { register, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [role, setRole] = useState('customer');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [area, setArea] = useState(KARACHI_AREAS[0]);
  const [category, setCategory] = useState('Home');
  const [inviteCode, setInviteCode] = useState('');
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
      const payload = {
        name: name.trim(),
        email: email.trim(),
        password,
        phone: phone.trim(),
        area,
        role,
      };
      if (role === 'provider') {
        payload.category = category;
      }
      if (role === 'admin') {
        payload.adminInviteCode = inviteCode.trim();
      }

      await register(payload);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, 'Registration failed.'));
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
          {/* Left Brand Panel */}
          <div className="lg:col-span-4 bg-[#14263A] text-white p-8 flex flex-col justify-between">
            <div>
              <div className="inline-flex bg-white rounded-2xl px-3.5 py-2.5 shadow-sm">
                <SahulatLogo showSubtitle compact />
              </div>

              <h1 className="font-display text-2xl font-bold mt-8 leading-snug">
                Join Pakistan’s Trusted Service Network
              </h1>
              <p className="text-xs text-[#94A3B8] mt-3 leading-relaxed">
                Customers start with PKR 5,000 Sahulat Wallet credit. Providers can submit
                verification documents right after sign-up.
              </p>
            </div>

            <div className="mt-8 pt-6 border-t border-white/10 text-xs text-[#86EFAC]">
              Already registered?{' '}
              <Link to="/login" className="font-bold text-white underline">
                Sign in here
              </Link>
            </div>
          </div>

          {/* Registration Form */}
          <div className="lg:col-span-8 p-6 sm:p-9">
            <h2 className="font-display text-2xl font-bold text-[#14263A]">Create Account</h2>
            <p className="text-xs text-[#475569] mt-1 mb-5">
              Choose your role and Karachi service neighborhood
            </p>

            {/* Role Selector */}
            <div className="grid grid-cols-3 gap-2 p-1.5 bg-[#F4F8FB] rounded-2xl border border-[#DCE6F0] mb-5">
              {[
                { id: 'customer', label: 'Customer' },
                { id: 'provider', label: 'Provider' },
                { id: 'admin', label: 'Admin' },
              ].map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setRole(item.id)}
                  className={`py-2 rounded-xl text-xs font-semibold transition-colors ${
                    role === item.id
                      ? 'bg-[#1E7A3E] text-white shadow-sm'
                      : 'text-[#475569] hover:text-[#14263A]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            {error && (
              <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-[#14263A] mb-1">
                    Full Name
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      required
                      placeholder="Ayesha Raza"
                      className="w-full pl-9 pr-3 py-2 text-sm rounded-xl border border-[#DCE6F0] bg-[#F4F8FB] focus:outline-none focus:border-[#2B6CB0]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#14263A] mb-1">
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      placeholder="you@example.com"
                      className="w-full pl-9 pr-3 py-2 text-sm rounded-xl border border-[#DCE6F0] bg-[#F4F8FB] focus:outline-none focus:border-[#2B6CB0]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#14263A] mb-1">
                    Password (min 6 chars)
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="password"
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      placeholder="Create a strong password"
                      className="w-full pl-9 pr-3 py-2 text-sm rounded-xl border border-[#DCE6F0] bg-[#F4F8FB] focus:outline-none focus:border-[#2B6CB0]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#14263A] mb-1">
                    Phone Number
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+92-300-XXXXXXX"
                      className="w-full pl-9 pr-3 py-2 text-sm rounded-xl border border-[#DCE6F0] bg-[#F4F8FB] focus:outline-none focus:border-[#2B6CB0]"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-[#14263A] mb-1">
                    <MapPin className="w-3.5 h-3.5 inline mr-1 text-[#2B6CB0]" />
                    Neighborhood / Area
                  </label>
                  <select
                    value={area}
                    onChange={(e) => setArea(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-xl border border-[#DCE6F0] bg-white focus:outline-none focus:border-[#2B6CB0]"
                  >
                    {KARACHI_AREAS.map((a) => (
                      <option key={a} value={a}>
                        {a}
                      </option>
                    ))}
                  </select>
                </div>

                {role === 'provider' && (
                  <div>
                    <label className="block text-xs font-semibold text-[#14263A] mb-1">
                      Primary Service Category
                    </label>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="w-full px-3 py-2 text-sm rounded-xl border border-[#DCE6F0] bg-white focus:outline-none focus:border-[#2B6CB0]"
                    >
                      <option value="Home">Home Services</option>
                      <option value="Health">Health Services</option>
                    </select>
                  </div>
                )}

                {role === 'admin' && (
                  <div>
                    <label className="block text-xs font-semibold text-[#14263A] mb-1">
                      <KeyRound className="w-3.5 h-3.5 inline mr-1 text-[#2B6CB0]" />
                      Admin Invite Code
                    </label>
                    <input
                      type="password"
                      value={inviteCode}
                      onChange={(e) => setInviteCode(e.target.value)}
                      required
                      placeholder="Enter server ADMIN_INVITE_CODE"
                      className="w-full px-3 py-2 text-sm rounded-xl border border-[#DCE6F0] bg-[#F4F8FB] focus:outline-none focus:border-[#2B6CB0]"
                    />
                  </div>
                )}
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-[#1E7A3E] hover:bg-[#2E8B57] text-white text-sm font-semibold transition-colors disabled:opacity-50 mt-2"
              >
                <span>{submitting ? 'Creating account...' : 'Create Sahulat Account'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
