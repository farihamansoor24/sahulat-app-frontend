import { ArrowLeft, MapPin, Search, ShieldCheck, Star } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api, { getErrorMessage } from '../api/axios.js';
import SahulatLogo, { BrandAccentBar } from '../components/SahulatLogo.jsx';
import StatusTimeline, { getStatusBadgeClass } from '../components/StatusTimeline.jsx';

export default function TrackBookingPage() {
  const { trackingNumber } = useParams();
  const navigate = useNavigate();

  const [queryInput, setQueryInput] = useState(trackingNumber || 'SH-2026-0001');
  const [tracking, setTracking] = useState(null);
  const [loading, setLoading] = useState(Boolean(trackingNumber));
  const [error, setError] = useState('');

  useEffect(() => {
    if (!trackingNumber) return;
    setQueryInput(trackingNumber);
    let active = true;

    async function fetchTracking() {
      setLoading(true);
      setError('');
      try {
        const { data } = await api.get(`/bookings/track/${encodeURIComponent(trackingNumber)}`);
        if (active) setTracking(data.tracking);
      } catch (err) {
        if (active) {
          setTracking(null);
          setError(getErrorMessage(err, 'Tracking number not found.'));
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    fetchTracking();
    return () => {
      active = false;
    };
  }, [trackingNumber]);

  const handleLookup = (e) => {
    e.preventDefault();
    const cleaned = queryInput.trim().toUpperCase();
    if (!cleaned) return;
    navigate(`/track/${encodeURIComponent(cleaned)}`);
  };

  return (
    <div className="min-h-screen bg-[#F4F8FB] p-4 sm:p-8">
      <div className="max-w-2xl mx-auto space-y-5">
        <div className="flex items-center justify-between">
          <Link
            to="/login"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white text-[#14263A] text-xs font-semibold border border-[#DCE6F0] hover:border-[#2B6CB0]"
          >
            <ArrowLeft className="w-4 h-4" />
            Sign In / Dashboard
          </Link>

          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#14263A]">
            <ShieldCheck className="w-4 h-4 text-[#1E7A3E]" />
            Privacy-Safe Public Tracker
          </span>
        </div>

        {/* Search Box */}
        <div className="bg-white rounded-3xl shadow-xl border border-[#DCE6F0] overflow-hidden">
          <BrandAccentBar />
          <div className="p-6 sm:p-8 space-y-4">
            <SahulatLogo showSubtitle />
            <div>
              <h1 className="font-display text-2xl font-bold text-[#14263A]">
                Track Sahulat Booking
              </h1>
              <p className="text-xs text-[#475569] mt-1">
                Enter your tracking code (e.g., SH-2026-0001) to view live service progress.
              </p>
            </div>

            <form onSubmit={handleLookup} className="flex flex-col sm:flex-row gap-2.5">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={queryInput}
                  onChange={(e) => setQueryInput(e.target.value)}
                  placeholder="SH-2026-0001"
                  className="w-full pl-10 pr-4 py-2.5 text-sm font-mono uppercase rounded-xl border border-[#DCE6F0] bg-[#F4F8FB] focus:outline-none focus:border-[#2B6CB0]"
                />
              </div>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-[#1E7A3E] hover:bg-[#2E8B57] text-white text-xs font-semibold transition-colors whitespace-nowrap"
              >
                Track Now
              </button>
            </form>
          </div>
        </div>

        {/* Tracking Result */}
        {loading ? (
          <div className="bg-white rounded-3xl border border-[#DCE6F0] p-10 text-center text-sm text-[#475569]">
            Fetching live booking status...
          </div>
        ) : error ? (
          <div className="bg-white rounded-3xl border border-red-200 p-8 text-center text-sm text-red-700">
            {error}
          </div>
        ) : tracking ? (
          <div className="bg-white rounded-3xl shadow-xl border border-[#DCE6F0] p-6 sm:p-8 space-y-6">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#F4F8FB] pb-4">
              <div>
                <span className="font-mono tabular-nums text-xs font-bold text-[#14263A] bg-[#F4F8FB] px-2.5 py-1 rounded-lg border border-[#DCE6F0]">
                  {tracking.trackingNumber}
                </span>
                <h2 className="font-display text-xl font-bold text-[#14263A] mt-2">
                  {tracking.serviceTitle}
                </h2>
                <p className="text-xs text-[#475569] mt-1 inline-flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[#2B6CB0]" />
                  {tracking.category} · {tracking.area} ·{' '}
                  <span className="font-mono tabular-nums">
                    {tracking.slotDate} at {tracking.slotTime}
                  </span>
                </p>
              </div>

              <div className="text-left sm:text-right space-y-1">
                <span
                  className={`inline-block text-xs font-semibold px-3 py-1 rounded-xl ${getStatusBadgeClass(
                    tracking.status
                  )}`}
                >
                  {tracking.status}
                </span>
                <p className="text-xs text-[#475569]">
                  Payment: <strong className="text-[#14263A]">{tracking.paymentStatus}</strong>
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between text-xs bg-[#EAF4EE]/60 px-4 py-3 rounded-2xl border border-[#1E7A3E]/20">
              <span>
                Assigned Provider:{' '}
                <strong className="text-[#14263A]">{tracking.providerName}</strong>
              </span>
              <span className="inline-flex items-center gap-1 font-mono tabular-nums font-semibold text-[#1E7A3E]">
                <Star className="w-3.5 h-3.5 fill-[#1E7A3E] text-[#1E7A3E]" />
                {tracking.providerRating > 0
                  ? Number(tracking.providerRating).toFixed(1)
                  : 'Verified'}
              </span>
            </div>

            <div>
              <h3 className="text-xs font-bold text-[#14263A] mb-3">
                Verified Milestone Timeline
              </h3>
              <StatusTimeline statusHistory={tracking.statusHistory} />
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
