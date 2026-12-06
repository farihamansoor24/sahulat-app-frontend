import gsap from 'gsap';
import {
  BadgeCheck,
  CalendarCheck,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  CreditCard,
  PlusCircle,
  Receipt,
  Search,
  Sparkles,
  Star,
  Wallet,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { getErrorMessage } from '../../api/axios.js';
import AnalyticsCharts from '../AnalyticsCharts.jsx';
import Pagination, { paginateItems } from '../Pagination.jsx';
import PoliciesFaqTab from '../PoliciesFaqTab.jsx';
import StatusTimeline, { getStatusBadgeClass } from '../StatusTimeline.jsx';
import BookServiceModal from './BookServiceModal.jsx';
import ReviewModal from './ReviewModal.jsx';

export default function CustomerDashboard({
  activeTab,
  onTabChange,
  user,
  updateUserState,
  syncVersion,
  onToast,
}) {
  const [services, setServices] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [walletBalance, setWalletBalance] = useState(user?.walletBalance ?? 0);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [areaFilter, setAreaFilter] = useState('');
  const [serviceSearch, setServiceSearch] = useState('');
  const [bookingStatusFilter, setBookingStatusFilter] = useState('All');
  const [bookingSearch, setBookingSearch] = useState('');

  // Modals & Interactive States
  const [selectedService, setSelectedService] = useState(null);
  const [reviewBooking, setReviewBooking] = useState(null);
  const [expandedBookingId, setExpandedBookingId] = useState(null);
  const [payingBookingId, setPayingBookingId] = useState(null);
  const [idempotencyKeys, setIdempotencyKeys] = useState({});
  const [topUpAmount, setTopUpAmount] = useState('1500');
  const [topUpLoading, setTopUpLoading] = useState(false);
  const [reviewedBookingIds, setReviewedBookingIds] = useState(() => new Set());
  const [bannerMessage, setBannerMessage] = useState({ type: '', text: '' });

  // Pagination states
  const [servicesPage, setServicesPage] = useState(1);
  const [servicesPageSize, setServicesPageSize] = useState(6);
  const [bookingsPage, setBookingsPage] = useState(1);
  const [bookingsPageSize, setBookingsPageSize] = useState(5);
  const [txPage, setTxPage] = useState(1);
  const [txPageSize, setTxPageSize] = useState(6);

  const containerRef = useRef(null);

  const loadCustomerData = useCallback(async () => {
    try {
      const [servicesRes, bookingsRes, walletRes] = await Promise.all([
        api.get('/services'),
        api.get('/bookings'),
        api.get('/wallet'),
      ]);

      setServices(servicesRes.data?.services || []);
      setBookings(bookingsRes.data?.bookings || []);
      const nextBalance = walletRes.data?.walletBalance ?? 0;
      setWalletBalance(nextBalance);
      setTransactions(walletRes.data?.transactions || []);
      updateUserState((prev) => (prev ? { ...prev, walletBalance: nextBalance } : prev));
    } catch (err) {
      setBannerMessage({ type: 'error', text: getErrorMessage(err) });
    } finally {
      setLoading(false);
    }
  }, [updateUserState]);

  useEffect(() => {
    loadCustomerData();
  }, [loadCustomerData, syncVersion]);

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || loading) return undefined;
    const ctx = gsap.context(() => {
      gsap.from('.gsap-card', {
        y: 16,
        opacity: 0,
        duration: 0.4,
        stagger: 0.06,
        ease: 'power2.out',
        clearProps: 'transform,opacity',
      });
    }, containerRef);
    return () => ctx.revert();
  }, [activeTab, loading]);

  const filteredServices = useMemo(() => {
    return services.filter((svc) => {
      if (categoryFilter !== 'All' && svc.category !== categoryFilter) return false;
      if (areaFilter && !svc.area?.toLowerCase().includes(areaFilter.toLowerCase())) return false;
      if (serviceSearch.trim()) {
        const q = serviceSearch.toLowerCase();
        const matchesTitle = svc.title?.toLowerCase().includes(q);
        const matchesProvider = svc.providerId?.name?.toLowerCase().includes(q);
        const matchesDesc = svc.description?.toLowerCase().includes(q);
        if (!matchesTitle && !matchesProvider && !matchesDesc) return false;
      }
      return true;
    });
  }, [services, categoryFilter, areaFilter, serviceSearch]);

  const filteredBookings = useMemo(() => {
    return bookings.filter((b) => {
      if (bookingStatusFilter !== 'All' && b.status !== bookingStatusFilter) return false;
      if (bookingSearch.trim()) {
        const q = bookingSearch.toLowerCase();
        const hit =
          b.trackingNumber?.toLowerCase().includes(q) ||
          b.serviceId?.title?.toLowerCase().includes(q) ||
          b.providerId?.name?.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [bookings, bookingStatusFilter, bookingSearch]);

  useEffect(() => {
    setServicesPage(1);
  }, [categoryFilter, areaFilter, serviceSearch]);

  useEffect(() => {
    setBookingsPage(1);
  }, [bookingStatusFilter, bookingSearch]);

  const paginatedServices = useMemo(
    () => paginateItems(filteredServices, servicesPage, servicesPageSize),
    [filteredServices, servicesPage, servicesPageSize]
  );

  const paginatedBookings = useMemo(
    () => paginateItems(filteredBookings, bookingsPage, bookingsPageSize),
    [filteredBookings, bookingsPage, bookingsPageSize]
  );

  const paginatedTransactions = useMemo(
    () => paginateItems(transactions, txPage, txPageSize),
    [transactions, txPage, txPageSize]
  );

  const metrics = useMemo(() => {
    const activeCount = bookings.filter((b) =>
      ['Requested', 'Accepted', 'On the way', 'In Progress'].includes(b.status)
    ).length;
    const completedCount = bookings.filter((b) => b.status === 'Completed').length;
    const totalSpent = bookings
      .filter((b) => b.paymentStatus === 'Paid')
      .reduce((sum, b) => sum + (b.amount || 0), 0);
    return { activeCount, completedCount, totalSpent };
  }, [bookings]);

  const statusDonutData = useMemo(() => {
    const counts = {};
    for (const b of bookings) {
      counts[b.status] = (counts[b.status] || 0) + 1;
    }
    return Object.entries(counts).map(([name, value]) => ({ name, value }));
  }, [bookings]);

  const categoryBarData = useMemo(() => {
    const counts = { Home: 0, Health: 0 };
    for (const b of bookings) {
      if (counts[b.category] !== undefined) counts[b.category] += 1;
    }
    return Object.entries(counts).map(([name, value]) => ({ name, value }));
  }, [bookings]);

  const handlePayWithWallet = async (booking) => {
    setBannerMessage({ type: '', text: '' });
    setPayingBookingId(booking._id);

    // Reuse existing Idempotency-Key for this booking retry so double charges never occur
    let key = idempotencyKeys[booking._id];
    if (!key) {
      key = `pay-${booking._id}-${crypto.randomUUID()}`;
      setIdempotencyKeys((prev) => ({ ...prev, [booking._id]: key }));
    }

    try {
      const { data } = await api.post(
        '/wallet/pay',
        { bookingId: booking._id },
        { headers: { 'Idempotency-Key': key } }
      );

      setBannerMessage({
        type: 'success',
        text: `Payment confirmed for ${booking.trackingNumber}. Receipt: ${data.transaction?.receiptCode}`,
      });
      onToast?.({
        type: 'status',
        title: `Paid ${booking.trackingNumber}`,
        message: `Receipt ${data.transaction?.receiptCode} generated.`,
      });

      setIdempotencyKeys((prev) => {
        const next = { ...prev };
        delete next[booking._id];
        return next;
      });

      await loadCustomerData();
    } catch (err) {
      setBannerMessage({
        type: 'error',
        text: getErrorMessage(err, 'Wallet payment failed. You can safely retry with the same key.'),
      });
    } finally {
      setPayingBookingId(null);
    }
  };

  const handleCancelBooking = async (booking) => {
    setBannerMessage({ type: '', text: '' });
    try {
      await api.patch(`/bookings/${booking._id}/status`, {
        status: 'Cancelled',
        note: 'Cancelled by customer',
      });
      setBannerMessage({
        type: 'success',
        text: `Booking ${booking.trackingNumber} has been cancelled.`,
      });
      await loadCustomerData();
    } catch (err) {
      setBannerMessage({ type: 'error', text: getErrorMessage(err) });
    }
  };

  const handleTopUp = async (e) => {
    e.preventDefault();
    const numeric = Number(topUpAmount);
    if (Number.isNaN(numeric) || numeric < 100 || numeric > 100000) {
      setBannerMessage({
        type: 'error',
        text: 'Enter a top-up amount between PKR 100 and PKR 100,000.',
      });
      return;
    }

    setTopUpLoading(true);
    setBannerMessage({ type: '', text: '' });
    try {
      const { data } = await api.post(
        '/wallet/topup',
        { amount: numeric },
        { headers: { 'Idempotency-Key': `topup-${crypto.randomUUID()}` } }
      );
      setBannerMessage({ type: 'success', text: data.message });
      await loadCustomerData();
    } catch (err) {
      setBannerMessage({ type: 'error', text: getErrorMessage(err) });
    } finally {
      setTopUpLoading(false);
    }
  };

  if (activeTab === 'faqs') {
    return (
      <div ref={containerRef}>
        <PoliciesFaqTab />
      </div>
    );
  }

  return (
    <div ref={containerRef} className="space-y-6">
      {bannerMessage.text && (
        <div
          className={`rounded-2xl px-4 py-3 text-xs sm:text-sm border flex items-center justify-between gap-3 ${
            bannerMessage.type === 'success'
              ? 'bg-[#EAF4EE] border-[#1E7A3E]/30 text-[#1E7A3E]'
              : 'bg-red-50 border-red-200 text-red-700'
          }`}
        >
          <span>{bannerMessage.text}</span>
          <button
            type="button"
            onClick={() => setBannerMessage({ type: '', text: '' })}
            className="text-xs font-semibold underline shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="gsap-card bg-white rounded-2xl border border-[#DCE6F0] p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#475569]">Active Bookings</span>
            <Clock className="w-4 h-4 text-[#2B6CB0]" />
          </div>
          <p className="font-display text-2xl font-bold text-[#14263A] mt-2 tabular-nums">
            {metrics.activeCount}
          </p>
          <p className="text-xs text-[#64748B] mt-1">In progress or scheduled</p>
        </div>

        <div className="gsap-card bg-white rounded-2xl border border-[#DCE6F0] p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#475569]">Completed Services</span>
            <CheckCircle2 className="w-4 h-4 text-[#1E7A3E]" />
          </div>
          <p className="font-display text-2xl font-bold text-[#14263A] mt-2 tabular-nums">
            {metrics.completedCount}
          </p>
          <p className="text-xs text-[#64748B] mt-1">Verified visits finished</p>
        </div>

        <div className="gsap-card bg-white rounded-2xl border border-[#DCE6F0] p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#475569]">Sahulat Wallet</span>
            <Wallet className="w-4 h-4 text-[#1E7A3E]" />
          </div>
          <p className="font-display text-2xl font-bold text-[#14263A] mt-2 font-mono tabular-nums">
            PKR {walletBalance.toLocaleString()}
          </p>
          <p className="text-xs text-[#64748B] mt-1">Available instant balance</p>
        </div>

        <button
          type="button"
          onClick={() => onTabChange?.('services')}
          className="gsap-card text-left bg-white rounded-2xl border border-[#DCE6F0] hover:border-[#1E7A3E] p-5 shadow-sm transition-colors"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#475569]">Verified Offerings</span>
            <Sparkles className="w-4 h-4 text-[#2B6CB0]" />
          </div>
          <p className="font-display text-2xl font-bold text-[#14263A] mt-2 tabular-nums">
            {services.length}
          </p>
          <p className="text-xs text-[#1E7A3E] font-semibold mt-1">
            Browse &amp; book services →
          </p>
        </button>
      </div>

      {/* Overview Charts & Quick Book CTA */}
      {activeTab === 'overview' && (
        <>
          <div className="gsap-card bg-[#14263A] text-white rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border border-[#DCE6F0]">
            <div>
              <h2 className="font-display text-base sm:text-lg font-bold">
                Need a Home Technician or Doctor Visit?
              </h2>
              <p className="text-xs text-[#94A3B8] mt-0.5">
                {services.length > 0
                  ? `${services.length} verified Home & Health services ready to book in your area.`
                  : 'Explore available Home & Health categories or refresh the catalog.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onTabChange?.('services')}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#1E7A3E] hover:bg-[#2E8B57] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              <CalendarCheck className="w-4 h-4" />
              Book Service
            </button>
          </div>

          <AnalyticsCharts
            donutTitle="Your Bookings by Status"
            donutData={statusDonutData}
            barTitle="Bookings by Service Category"
            barData={categoryBarData}
            highlightsTitle="Account Snapshot"
            highlights={[
              { label: 'Total Bookings', value: bookings.length },
              { label: 'Total Paid', value: `PKR ${metrics.totalSpent.toLocaleString()}` },
              { label: 'Wallet Transactions', value: transactions.length },
              { label: 'Preferred Area', value: user?.area || 'Karachi' },
            ]}
          />
        </>
      )}

      {/* Browse Home & Health Services (shown on both 'services' and 'overview' tabs) */}
      {(activeTab === 'services' || activeTab === 'overview') && (
        <section className="space-y-4">
          <div className="bg-white rounded-2xl border border-[#DCE6F0] p-5 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-lg font-bold text-[#14263A]">
                Browse Verified Home &amp; Health Services
              </h2>
              <p className="text-xs text-[#475569]">
                Book trusted professionals vetted by Sahulat administration
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {['All', 'Home', 'Health'].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap ${
                    categoryFilter === cat
                      ? 'bg-[#1E7A3E] text-white'
                      : 'bg-[#F4F8FB] text-[#475569] hover:bg-[#EAF4EE] hover:text-[#1E7A3E]'
                  }`}
                >
                  {cat}
                </button>
              ))}

              <input
                type="text"
                value={areaFilter}
                onChange={(e) => setAreaFilter(e.target.value)}
                placeholder="Filter area (e.g. Clifton)"
                className="px-3 py-2 text-xs rounded-xl border border-[#DCE6F0] bg-[#F4F8FB] focus:outline-none focus:border-[#2B6CB0]"
              />

              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={serviceSearch}
                  onChange={(e) => setServiceSearch(e.target.value)}
                  placeholder="Search service or provider..."
                  className="pl-8 pr-3 py-2 text-xs rounded-xl border border-[#DCE6F0] bg-[#F4F8FB] focus:outline-none focus:border-[#2B6CB0]"
                />
              </div>
            </div>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="h-52 bg-white/70 rounded-2xl border border-[#DCE6F0] animate-pulse"
                />
              ))}
            </div>
          ) : services.length === 0 ? (
            <div className="bg-white rounded-2xl border border-[#DCE6F0] p-10 text-center space-y-2">
              <p className="text-sm font-semibold text-[#14263A]">
                No verified services found in the database yet
              </p>
              <p className="text-xs text-[#475569] max-w-md mx-auto leading-relaxed">
                Only services created by Admin-verified providers appear here. Run{' '}
                <code className="font-mono bg-[#F4F8FB] px-1.5 py-0.5 rounded">
                  npm run seed
                </code>{' '}
                in <code className="font-mono bg-[#F4F8FB] px-1.5 py-0.5 rounded">server/</code>{' '}
                to load sample Home &amp; Health services, or verify a Provider in Admin and publish a service.
              </p>
              <button
                type="button"
                onClick={loadCustomerData}
                className="mt-2 px-4 py-2 rounded-xl text-xs font-semibold bg-[#1E7A3E] text-white hover:bg-[#2E8B57] transition-colors"
              >
                Refresh Services
              </button>
            </div>
          ) : filteredServices.length === 0 ? (
            <div className="bg-white rounded-2xl border border-[#DCE6F0] p-10 text-center">
              <p className="text-sm font-semibold text-[#14263A]">
                No services match your current filters
              </p>
              <button
                type="button"
                onClick={() => {
                  setCategoryFilter('All');
                  setAreaFilter('');
                  setServiceSearch('');
                }}
                className="mt-3 px-4 py-2 rounded-xl text-xs font-semibold bg-[#2B6CB0] hover:bg-[#1D4ED8] text-white"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {paginatedServices.map((svc) => {
                  const isVerified =
                    svc.providerId?.providerProfile?.verificationStatus === 'verified';
                  const ratingAvg = svc.providerId?.providerProfile?.ratingAvg || 0;
                  const ratingCount = svc.providerId?.providerProfile?.ratingCount || 0;

                  return (
                    <article
                      key={svc._id}
                      className="gsap-card bg-white rounded-2xl border border-[#DCE6F0] p-5 shadow-sm flex flex-col justify-between gap-4"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 text-xs text-[#475569]">
                          <span>
                            {svc.category} · {svc.area}
                          </span>
                          <span className="font-mono tabular-nums">{svc.durationMinutes} min</span>
                        </div>

                        <h3 className="font-display text-base font-bold text-[#14263A] mt-2">
                          {svc.title}
                        </h3>
                        <p className="text-xs text-[#475569] mt-1.5 leading-relaxed line-clamp-2">
                          {svc.description}
                        </p>
                      </div>

                      <div className="pt-3 border-t border-[#F4F8FB] space-y-3">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span className="font-semibold text-[#14263A] truncate">
                              {svc.providerId?.name || 'Provider'}
                            </span>
                            {isVerified && (
                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1E7A3E] bg-[#EAF4EE] px-2 py-0.5 rounded-md shrink-0">
                                <BadgeCheck className="w-3.5 h-3.5 text-[#1E7A3E]" />
                                Verified
                              </span>
                            )}
                          </div>
                          <span className="inline-flex items-center gap-1 font-mono tabular-nums text-[#14263A] shrink-0">
                            <Star className="w-3.5 h-3.5 fill-[#2B6CB0] text-[#2B6CB0]" />
                            {ratingAvg > 0 ? `${ratingAvg.toFixed(1)} (${ratingCount})` : 'New'}
                          </span>
                        </div>

                        <div className="flex items-center justify-between gap-3">
                          <span className="font-mono tabular-nums text-base font-bold text-[#14263A]">
                            PKR {Number(svc.basePrice).toLocaleString()}
                          </span>
                          <button
                            type="button"
                            onClick={() => setSelectedService(svc)}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1E7A3E] hover:bg-[#2E8B57] text-white text-xs font-semibold transition-colors whitespace-nowrap"
                          >
                            <CalendarCheck className="w-3.5 h-3.5" />
                            Book Service
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>

              <Pagination
                currentPage={servicesPage}
                totalItems={filteredServices.length}
                pageSize={servicesPageSize}
                onPageChange={setServicesPage}
                onPageSizeChange={setServicesPageSize}
                pageSizeOptions={[3, 6, 9, 12]}
              />
            </>
          )}
        </section>
      )}

      {/* My Bookings Tab */}
      {activeTab === 'bookings' && (
        <section className="space-y-4">
          <div className="bg-white rounded-2xl border border-[#DCE6F0] p-5 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-1.5">
              {[
                'All',
                'Requested',
                'Accepted',
                'On the way',
                'In Progress',
                'Completed',
                'Cancelled',
              ].map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setBookingStatusFilter(st)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap ${
                    bookingStatusFilter === st
                      ? 'bg-[#1E7A3E] text-white'
                      : 'bg-[#F4F8FB] text-[#475569] hover:bg-[#EAF4EE] hover:text-[#1E7A3E]'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>

            <div className="relative w-full lg:w-64">
              <Search className="w-3.5 h-3.5 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={bookingSearch}
                onChange={(e) => setBookingSearch(e.target.value)}
                placeholder="Search SH-2026-..."
                className="w-full pl-8 pr-3 py-2 text-xs rounded-xl border border-[#DCE6F0] bg-[#F4F8FB] focus:outline-none focus:border-[#2B6CB0]"
              />
            </div>
          </div>

          {filteredBookings.length === 0 ? (
            <div className="bg-white rounded-2xl border border-[#DCE6F0] p-10 text-center">
              <p className="text-sm font-semibold text-[#14263A]">No bookings found</p>
              <p className="text-xs text-[#475569] mt-1">
                Explore Home &amp; Health services to schedule your first doorstep booking.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {paginatedBookings.map((booking) => {
                const isExpanded = expandedBookingId === booking._id;
                const canPay =
                  booking.paymentStatus === 'Unpaid' && booking.status !== 'Cancelled';
                const canCancel = ['Requested', 'Accepted'].includes(booking.status);
                const canReview =
                  booking.status === 'Completed' && !reviewedBookingIds.has(booking._id);

                return (
                  <div
                    key={booking._id}
                    className="gsap-card bg-white rounded-2xl border border-[#DCE6F0] p-5 shadow-sm"
                  >
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono tabular-nums text-xs font-bold text-[#14263A] bg-[#F4F8FB] px-2.5 py-1 rounded-lg border border-[#DCE6F0]">
                            {booking.trackingNumber}
                          </span>
                          <span
                            className={`text-xs font-semibold px-2.5 py-1 rounded-lg ${getStatusBadgeClass(
                              booking.status
                            )}`}
                          >
                            {booking.status}
                          </span>
                          <span
                            className={`text-xs font-semibold px-2.5 py-1 rounded-lg ${
                              booking.paymentStatus === 'Paid'
                                ? 'bg-[#EAF4EE] text-[#1E7A3E]'
                                : 'bg-amber-50 text-amber-800'
                            }`}
                          >
                            {booking.paymentStatus}
                          </span>
                        </div>

                        <h3 className="font-display text-base font-bold text-[#14263A]">
                          {booking.serviceId?.title || 'Sahulat Service'}
                        </h3>
                        <p className="text-xs text-[#475569]">
                          Provider: <strong className="text-[#14263A]">{booking.providerId?.name}</strong> ·{' '}
                          <span className="font-mono tabular-nums">
                            {booking.slotDate} at {booking.slotTime}
                          </span>{' '}
                          · {booking.area}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <span className="font-mono tabular-nums text-sm font-bold text-[#14263A] mr-2">
                          PKR {Number(booking.amount).toLocaleString()}
                        </span>

                        {canPay && (
                          <button
                            type="button"
                            disabled={payingBookingId === booking._id}
                            onClick={() => handlePayWithWallet(booking)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#1E7A3E] hover:bg-[#2E8B57] text-white text-xs font-semibold transition-colors disabled:opacity-50 whitespace-nowrap"
                          >
                            <CreditCard className="w-3.5 h-3.5" />
                            {payingBookingId === booking._id
                              ? 'Processing...'
                              : idempotencyKeys[booking._id]
                                ? 'Retry Wallet Pay'
                                : 'Pay with Sahulat Wallet'}
                          </button>
                        )}

                        <Link
                          to={`/receipt/${booking._id}`}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#DCE6F0] bg-[#F4F8FB] hover:border-[#2B6CB0] text-[#14263A] text-xs font-semibold transition-colors whitespace-nowrap"
                        >
                          <Receipt className="w-3.5 h-3.5 text-[#2B6CB0]" />
                          Receipt
                        </Link>

                        {canReview && (
                          <button
                            type="button"
                            onClick={() => setReviewBooking(booking)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#EFF6FF] hover:bg-[#DBEAFE] text-[#2B6CB0] text-xs font-semibold transition-colors whitespace-nowrap"
                          >
                            <Star className="w-3.5 h-3.5" />
                            Leave Review
                          </button>
                        )}

                        {canCancel && (
                          <button
                            type="button"
                            onClick={() => handleCancelBooking(booking)}
                            className="px-3 py-2 rounded-xl text-xs font-semibold text-red-700 hover:bg-red-50 transition-colors whitespace-nowrap"
                          >
                            Cancel
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() =>
                            setExpandedBookingId(isExpanded ? null : booking._id)
                          }
                          className="inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-semibold text-[#475569] hover:bg-[#F4F8FB]"
                        >
                          Timeline
                          {isExpanded ? (
                            <ChevronUp className="w-3.5 h-3.5" />
                          ) : (
                            <ChevronDown className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="mt-4 pt-4 border-t border-[#F4F8FB]">
                        <div className="flex items-center justify-between mb-3">
                          <h4 className="text-xs font-bold text-[#14263A]">
                            Immutable Status History
                          </h4>
                          <Link
                            to={`/track/${booking.trackingNumber}`}
                            className="text-xs font-semibold text-[#2B6CB0] hover:underline"
                          >
                            Open Public Tracker
                          </Link>
                        </div>
                        <StatusTimeline statusHistory={booking.statusHistory} />
                      </div>
                    )}
                  </div>
                );
              })}

              <Pagination
                currentPage={bookingsPage}
                totalItems={filteredBookings.length}
                pageSize={bookingsPageSize}
                onPageChange={setBookingsPage}
                onPageSizeChange={setBookingsPageSize}
                pageSizeOptions={[3, 5, 10, 15]}
              />
            </div>
          )}
        </section>
      )}

      {/* Sahulat Wallet Tab */}
      {activeTab === 'wallet' && (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="gsap-card lg:col-span-5 bg-white rounded-2xl border border-[#DCE6F0] p-6 shadow-sm space-y-5">
            <div className="bg-[#14263A] text-white rounded-2xl p-5">
              <p className="text-xs text-[#94A3B8]">Current Sahulat Wallet Balance</p>
              <p className="font-display text-3xl font-bold font-mono tabular-nums mt-1">
                PKR {walletBalance.toLocaleString()}
              </p>
              <p className="text-xs text-[#86EFAC] mt-2">
                Protected by Idempotency-Key payment safeguards
              </p>
            </div>

            <form onSubmit={handleTopUp} className="space-y-3">
              <h3 className="font-display text-sm font-bold text-[#14263A]">
                Simulated Wallet Top-Up
              </h3>
              <div className="flex flex-wrap gap-2">
                {[500, 1500, 3000, 5000].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setTopUpAmount(String(preset))}
                    className={`px-3 py-1.5 rounded-xl text-xs font-mono tabular-nums font-semibold border transition-colors ${
                      Number(topUpAmount) === preset
                        ? 'bg-[#EAF4EE] text-[#1E7A3E] border-[#1E7A3E]'
                        : 'bg-[#F4F8FB] text-[#475569] border-[#DCE6F0]'
                    }`}
                  >
                    + PKR {preset.toLocaleString()}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={100}
                  max={100000}
                  value={topUpAmount}
                  onChange={(e) => setTopUpAmount(e.target.value)}
                  className="flex-1 px-3 py-2 text-sm font-mono tabular-nums rounded-xl border border-[#DCE6F0] focus:outline-none focus:border-[#2B6CB0]"
                />
                <button
                  type="submit"
                  disabled={topUpLoading}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#1E7A3E] hover:bg-[#2E8B57] text-white text-xs font-semibold transition-colors disabled:opacity-50 whitespace-nowrap"
                >
                  <PlusCircle className="w-4 h-4" />
                  {topUpLoading ? 'Adding...' : 'Add Funds'}
                </button>
              </div>
            </form>
          </div>

          <div className="gsap-card lg:col-span-7 bg-white rounded-2xl border border-[#DCE6F0] p-6 shadow-sm">
            <h3 className="font-display text-base font-bold text-[#14263A] mb-4">
              Transaction History
            </h3>

            {transactions.length === 0 ? (
              <p className="text-xs text-[#475569] py-8 text-center">
                No wallet transactions recorded yet.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#DCE6F0] text-[#475569]">
                      <th className="py-2.5 pr-3 font-semibold">Receipt</th>
                      <th className="py-2.5 pr-3 font-semibold">Description</th>
                      <th className="py-2.5 pr-3 font-semibold">Date</th>
                      <th className="py-2.5 text-right font-semibold">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F4F8FB]">
                    {paginatedTransactions.map((tx) => (
                      <tr key={tx._id} className="hover:bg-[#F4F8FB]/70">
                        <td className="py-3 pr-3 font-mono tabular-nums font-semibold text-[#14263A] whitespace-nowrap">
                          {tx.receiptCode}
                        </td>
                        <td className="py-3 pr-3 text-[#475569]">{tx.description}</td>
                        <td className="py-3 pr-3 font-mono tabular-nums text-[#64748B] whitespace-nowrap">
                          {new Date(tx.createdAt).toLocaleDateString()}
                        </td>
                        <td
                          className={`py-3 text-right font-mono tabular-nums font-bold whitespace-nowrap ${
                            tx.type === 'credit' ? 'text-[#1E7A3E]' : 'text-[#2B6CB0]'
                          }`}
                        >
                          {tx.type === 'credit' ? '+' : '-'} PKR{' '}
                          {Number(tx.amount).toLocaleString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {transactions.length > 0 && (
              <div className="mt-4">
                <Pagination
                  currentPage={txPage}
                  totalItems={transactions.length}
                  pageSize={txPageSize}
                  onPageChange={setTxPage}
                  onPageSizeChange={setTxPageSize}
                  pageSizeOptions={[5, 6, 10, 20]}
                />
              </div>
            )}
          </div>
        </section>
      )}

      {/* Modals */}
      {selectedService && (
        <BookServiceModal
          service={selectedService}
          defaultArea={user?.area}
          onClose={() => setSelectedService(null)}
          onBooked={async (created) => {
            setSelectedService(null);
            setBannerMessage({
              type: 'success',
              text: `Booking ${created.trackingNumber} requested! Track it live in My Bookings.`,
            });
            await loadCustomerData();
          }}
        />
      )}

      {reviewBooking && (
        <ReviewModal
          booking={reviewBooking}
          onClose={() => setReviewBooking(null)}
          onSubmitted={async () => {
            setReviewedBookingIds((prev) => new Set(prev).add(reviewBooking._id));
            setReviewBooking(null);
            setBannerMessage({
              type: 'success',
              text: 'Thank you! Your review has been published.',
            });
            await loadCustomerData();
          }}
        />
      )}
    </div>
  );
}
