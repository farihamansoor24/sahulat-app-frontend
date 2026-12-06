import { ArrowLeft, BadgeCheck, Printer, QrCode } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api, { getErrorMessage } from '../api/axios.js';
import SahulatLogo, { BrandAccentBar } from '../components/SahulatLogo.jsx';

export default function ReceiptPage() {
  const { bookingId } = useParams();
  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function loadReceipt() {
      try {
        const { data } = await api.get(`/bookings/${bookingId}`);
        if (active) setBooking(data.booking);
      } catch (err) {
        if (active) setError(getErrorMessage(err, 'Unable to load booking receipt.'));
      } finally {
        if (active) setLoading(false);
      }
    }
    loadReceipt();
    return () => {
      active = false;
    };
  }, [bookingId]);

  const trackingUrl = booking
    ? `${window.location.origin}/track/${booking.trackingNumber}`
    : '';

  return (
    <div className="min-h-screen bg-[#F4F8FB] p-4 sm:p-8">
      <div className="max-w-2xl mx-auto space-y-4">
        <div className="no-print flex items-center justify-between">
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white text-[#14263A] text-xs font-semibold border border-[#DCE6F0] hover:border-[#2B6CB0]"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Dashboard
          </Link>

          {booking && (
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#1E7A3E] text-white text-xs font-semibold hover:bg-[#2E8B57] transition-colors"
            >
              <Printer className="w-4 h-4" />
              Print Receipt
            </button>
          )}
        </div>

        {loading ? (
          <div className="bg-white rounded-3xl border border-[#DCE6F0] p-10 text-center text-sm text-[#475569]">
            Loading receipt...
          </div>
        ) : error || !booking ? (
          <div className="bg-white rounded-3xl border border-red-200 p-10 text-center text-sm text-red-700">
            {error || 'Booking receipt not found.'}
          </div>
        ) : (
          <article className="bg-white rounded-3xl shadow-xl border border-[#DCE6F0] overflow-hidden">
            <BrandAccentBar />

            {/* Receipt Brand Bar */}
            <div className="px-6 sm:px-8 py-4 bg-white border-b border-[#DCE6F0] flex flex-wrap items-center justify-between gap-3">
              <SahulatLogo showSubtitle />
              <span className="font-mono tabular-nums text-xs font-bold text-[#2B6CB0] bg-[#EFF6FF] px-3 py-1 rounded-lg">
                {booking.trackingNumber}
              </span>
            </div>

            {/* Header */}
            <div className="bg-[#14263A] text-white p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="text-xs text-[#86EFAC] font-semibold">Official Service Receipt</p>
                <h1 className="font-display text-2xl font-bold mt-1">
                  {booking.serviceId?.title || 'Sahulat Service'}
                </h1>
              </div>

              <div className="text-left sm:text-right">
                <span
                  className={`inline-block px-3 py-1 rounded-xl text-xs font-bold ${
                    booking.paymentStatus === 'Paid'
                      ? 'bg-[#1E7A3E] text-white'
                      : 'bg-[#2B6CB0] text-white'
                  }`}
                >
                  {booking.paymentStatus}
                </span>
                <p className="text-xs text-[#DCE6F0] mt-2">Status: {booking.status}</p>
              </div>
            </div>

            {/* Body */}
            <div className="p-6 sm:p-8 space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="p-4 rounded-2xl bg-[#F4F8FB] border border-[#DCE6F0] space-y-1">
                  <p className="text-[#64748B] font-semibold">Customer</p>
                  <p className="text-sm font-bold text-[#14263A]">{booking.customerId?.name}</p>
                  <p className="text-[#475569]">{booking.customerId?.email}</p>
                  <p className="text-[#475569]">{booking.address}</p>
                </div>

                <div className="p-4 rounded-2xl bg-[#F4F8FB] border border-[#DCE6F0] space-y-1">
                  <p className="text-[#64748B] font-semibold">Service Provider</p>
                  <p className="text-sm font-bold text-[#14263A] inline-flex items-center gap-1">
                    {booking.providerId?.name}
                    <BadgeCheck className="w-4 h-4 text-[#1E7A3E]" />
                  </p>
                  <p className="text-[#475569]">
                    {booking.category} · {booking.area}
                  </p>
                  <p className="font-mono tabular-nums text-[#475569]">
                    Slot: {booking.slotDate} at {booking.slotTime}
                  </p>
                </div>
              </div>

              <div className="border-t border-b border-[#DCE6F0] py-4 flex items-center justify-between">
                <div>
                  <p className="text-xs text-[#475569]">Total Service Amount</p>
                  <p className="font-display text-base font-bold text-[#14263A]">
                    {booking.serviceId?.title}
                  </p>
                </div>
                <p className="font-display text-xl font-bold font-mono tabular-nums text-[#1E7A3E]">
                  PKR {Number(booking.amount).toLocaleString()}
                </p>
              </div>

              {/* QR Code for Public Tracking */}
              <div className="flex flex-col sm:flex-row items-center justify-between gap-6 bg-[#EAF4EE]/60 p-5 rounded-2xl border border-[#1E7A3E]/20">
                <div className="space-y-1.5 text-center sm:text-left">
                  <p className="inline-flex items-center gap-1.5 text-xs font-bold text-[#14263A]">
                    <QrCode className="w-4 h-4 text-[#1E7A3E]" />
                    Scan to Track Live Status
                  </p>
                  <p className="text-xs text-[#475569] max-w-xs">
                    Anyone with this QR code can view limited, non-personal live progress for{' '}
                    <span className="font-mono font-semibold text-[#14263A]">
                      {booking.trackingNumber}
                    </span>
                    .
                  </p>
                  <Link
                    to={`/track/${booking.trackingNumber}`}
                    className="no-print inline-block text-xs font-semibold text-[#2B6CB0] underline pt-1"
                  >
                    Open Public Tracking Page
                  </Link>
                </div>

                <div className="p-3 bg-white rounded-2xl border border-[#DCE6F0] shrink-0">
                  <QRCodeSVG
                    value={trackingUrl}
                    size={112}
                    fgColor="#14263A"
                    bgColor="#FFFFFF"
                    level="M"
                  />
                </div>
              </div>
            </div>
          </article>
        )}
      </div>
    </div>
  );
}
