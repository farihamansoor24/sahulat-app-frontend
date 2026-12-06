import gsap from 'gsap';
import { Star, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import api, { getErrorMessage } from '../../api/axios.js';
import { BrandAccentBar } from '../SahulatLogo.jsx';

export default function ReviewModal({ booking, onClose, onSubmitted }) {
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const modalRef = useRef(null);

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return undefined;
    const ctx = gsap.context(() => {
      gsap.from(modalRef.current, {
        y: 16,
        opacity: 0,
        scale: 0.98,
        duration: 0.22,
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
      const { data } = await api.post('/reviews', {
        bookingId: booking._id,
        rating,
        comment: comment.trim(),
      });
      onSubmitted?.(data.review);
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to submit review.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#14263A]/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div
        ref={modalRef}
        className="bg-white rounded-3xl border border-[#DCE6F0] shadow-2xl max-w-md w-full overflow-hidden"
      >
        <BrandAccentBar />
        <div className="px-6 py-4 bg-[#14263A] text-white flex items-center justify-between">
          <div>
            <h2 className="font-display text-lg font-bold">Leave a Review</h2>
            <p className="text-xs text-[#86EFAC] font-mono">{booking?.trackingNumber}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#94A3B8] hover:text-white"
            aria-label="Close review modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="text-xs text-[#475569]">
            Rating service <strong className="text-[#14263A]">{booking?.serviceId?.title}</strong> by{' '}
            <strong className="text-[#14263A]">{booking?.providerId?.name}</strong>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-[#14263A] mb-2">
              Your Rating ({rating} / 5)
            </label>
            <div className="flex items-center gap-2">
              {[1, 2, 3, 4, 5].map((num) => (
                <button
                  key={num}
                  type="button"
                  onClick={() => setRating(num)}
                  className="p-2 rounded-xl border border-[#DCE6F0] hover:border-[#1E7A3E] transition-colors"
                  aria-label={`Rate ${num} stars`}
                >
                  <Star
                    className={`w-5 h-5 ${
                      num <= rating ? 'fill-[#1E7A3E] text-[#1E7A3E]' : 'text-[#94A3B8]'
                    }`}
                  />
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#14263A] mb-1">
              Comment
            </label>
            <textarea
              rows={3}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Share punctuality, service quality, and professionalism..."
              className="w-full px-3 py-2 text-sm rounded-xl border border-[#DCE6F0] focus:outline-none focus:border-[#2B6CB0]"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-[#475569] hover:bg-[#F4F8FB]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2.5 rounded-xl text-xs font-semibold bg-[#1E7A3E] text-white hover:bg-[#2E8B57] disabled:opacity-50 transition-colors"
            >
              {submitting ? 'Submitting...' : 'Submit Review'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
