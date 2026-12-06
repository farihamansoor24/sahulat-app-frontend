import gsap from 'gsap';
import { Calendar, Clock, MapPin, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import api, { getErrorMessage } from '../../api/axios.js';
import { BrandAccentBar } from '../SahulatLogo.jsx';

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

function getWeekdayName(dateStr) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return '';
  const [y, m, d] = dateStr.split('-').map(Number);
  return WEEKDAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
}

function generateHourlySlots(startHHMM, endHHMM) {
  const [sh] = startHHMM.split(':').map(Number);
  const [eh, em] = endHHMM.split(':').map(Number);
  const lastHour = em > 0 ? eh : eh - 1;
  const times = [];
  for (let h = sh; h <= lastHour; h += 1) {
    times.push(`${String(h).padStart(2, '0')}:00`);
  }
  return times;
}

export default function BookServiceModal({ service, defaultArea, onClose, onBooked }) {
  const tomorrowStr = useMemo(() => {
    const d = new Date(Date.now() + 86400000);
    return d.toISOString().slice(0, 10);
  }, []);

  const [slotDate, setSlotDate] = useState(tomorrowStr);
  const [slotTime, setSlotTime] = useState('');
  const [address, setAddress] = useState('');
  const [area, setArea] = useState(service?.area || defaultArea || '');
  const [notes, setNotes] = useState('');
  const [providerSlots, setProviderSlots] = useState([]);
  const [loadingSlots, setLoadingSlots] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const modalRef = useRef(null);

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return undefined;
    const ctx = gsap.context(() => {
      gsap.from(modalRef.current, {
        y: 18,
        opacity: 0,
        scale: 0.98,
        duration: 0.24,
        ease: 'power2.out',
      });
    });
    return () => ctx.revert();
  }, []);

  useEffect(() => {
    let active = true;
    async function loadProviderAvailability() {
      const providerId = service?.providerId?._id || service?.providerId;
      if (!providerId) {
        setLoadingSlots(false);
        return;
      }
      try {
        const { data } = await api.get(`/providers/${providerId}`);
        if (active) {
          setProviderSlots(data?.provider?.providerProfile?.availabilitySlots || []);
        }
      } catch {
        // Fallback to standard slots if fetch fails
      } finally {
        if (active) setLoadingSlots(false);
      }
    }
    loadProviderAvailability();
    return () => {
      active = false;
    };
  }, [service]);

  const availableTimes = useMemo(() => {
    const weekday = getWeekdayName(slotDate);
    if (!weekday) return [];

    if (!providerSlots || providerSlots.length === 0) {
      return generateHourlySlots('09:00', '18:00');
    }

    const matchingDaySlots = providerSlots.filter(
      (slot) => slot.isAvailable && slot.day === weekday
    );
    const set = new Set();
    for (const s of matchingDaySlots) {
      for (const t of generateHourlySlots(s.startTime, s.endTime)) {
        set.add(t);
      }
    }
    return Array.from(set).sort();
  }, [slotDate, providerSlots]);

  useEffect(() => {
    if (availableTimes.length > 0 && !availableTimes.includes(slotTime)) {
      setSlotTime(availableTimes[0]);
    } else if (availableTimes.length === 0) {
      setSlotTime('');
    }
  }, [availableTimes, slotTime]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!slotDate || !slotTime || !address.trim()) {
      setError('Please select an available date, time slot, and enter your full address.');
      return;
    }

    setSubmitting(true);
    try {
      const { data } = await api.post('/bookings', {
        serviceId: service._id,
        slotDate,
        slotTime,
        address: address.trim(),
        area: area.trim() || service.area,
        notes: notes.trim(),
      });
      onBooked?.(data.booking);
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to create booking.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#14263A]/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div
        ref={modalRef}
        className="bg-white rounded-3xl border border-[#DCE6F0] shadow-2xl max-w-lg w-full overflow-hidden"
      >
        <BrandAccentBar />
        <div className="px-6 py-4 bg-[#14263A] text-white flex items-center justify-between">
          <div>
            <h2 className="font-display text-lg font-bold">Book Service</h2>
            <p className="text-xs text-[#86EFAC] mt-0.5">{service?.title}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#94A3B8] hover:text-white hover:bg-white/10"
            aria-label="Close booking modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="flex items-center justify-between text-xs bg-[#F4F8FB] rounded-xl px-4 py-3 border border-[#DCE6F0]">
            <div>
              <p className="font-semibold text-[#14263A]">
                {service?.providerId?.name || 'Verified Provider'}
              </p>
              <p className="text-[#475569]">
                {service?.category} · {service?.durationMinutes || 60} mins
              </p>
            </div>
            <p className="font-mono tabular-nums text-sm font-bold text-[#1E7A3E]">
              PKR {Number(service?.basePrice || 0).toLocaleString()}
            </p>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#14263A] mb-1">
                <Calendar className="w-3.5 h-3.5 inline mr-1 text-[#2B6CB0]" />
                Appointment Date
              </label>
              <input
                type="date"
                value={slotDate}
                min={new Date().toISOString().slice(0, 10)}
                onChange={(e) => setSlotDate(e.target.value)}
                required
                className="w-full px-3 py-2 text-sm rounded-xl border border-[#DCE6F0] focus:outline-none focus:border-[#2B6CB0]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#14263A] mb-1">
                <MapPin className="w-3.5 h-3.5 inline mr-1 text-[#2B6CB0]" />
                Service Area
              </label>
              <input
                type="text"
                value={area}
                onChange={(e) => setArea(e.target.value)}
                required
                className="w-full px-3 py-2 text-sm rounded-xl border border-[#DCE6F0] focus:outline-none focus:border-[#2B6CB0]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#14263A] mb-1.5">
              <Clock className="w-3.5 h-3.5 inline mr-1 text-[#1E7A3E]" />
              Available Time Slots ({getWeekdayName(slotDate) || 'Select Date'})
            </label>

            {loadingSlots ? (
              <p className="text-xs text-[#64748B]">Checking provider schedule...</p>
            ) : availableTimes.length === 0 ? (
              <p className="text-xs text-red-700 bg-red-50 rounded-xl p-2.5">
                Provider has no available slots on {getWeekdayName(slotDate)}. Please choose another day.
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {availableTimes.map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setSlotTime(t)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-mono tabular-nums font-medium border transition-colors ${
                      slotTime === t
                        ? 'bg-[#2B6CB0] text-white border-[#2B6CB0]'
                        : 'bg-[#F4F8FB] text-[#14263A] border-[#DCE6F0] hover:border-[#2B6CB0]'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#14263A] mb-1">
              Street Address / Apartment Details
            </label>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="e.g., House 14-B, Block 4, Clifton, Karachi"
              required
              className="w-full px-3 py-2 text-sm rounded-xl border border-[#DCE6F0] focus:outline-none focus:border-[#2B6CB0]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#14263A] mb-1">
              Notes for Provider (Optional)
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Access instructions, symptoms, or equipment details..."
              className="w-full px-3 py-2 text-sm rounded-xl border border-[#DCE6F0] focus:outline-none focus:border-[#2B6CB0]"
            />
          </div>

          <div className="pt-2 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-[#475569] hover:bg-[#F4F8FB]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || !slotTime}
              className="px-5 py-2.5 rounded-xl text-xs font-semibold bg-[#1E7A3E] text-white hover:bg-[#2E8B57] disabled:opacity-50 transition-colors"
            >
              {submitting ? 'Confirming...' : 'Confirm Booking'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
