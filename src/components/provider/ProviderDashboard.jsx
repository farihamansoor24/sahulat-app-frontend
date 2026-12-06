import gsap from 'gsap';
import {
  BadgeCheck,
  Briefcase,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  FileCheck2,
  Plus,
  Search,
  Star,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import api, { getErrorMessage, resolveAssetUrl } from '../../api/axios.js';
import AnalyticsCharts from '../AnalyticsCharts.jsx';
import Pagination, { paginateItems } from '../Pagination.jsx';
import PoliciesFaqTab from '../PoliciesFaqTab.jsx';
import StatusTimeline, { getStatusBadgeClass } from '../StatusTimeline.jsx';

const WEEKDAYS = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
];

const NEXT_ACTIONS = {
  Requested: [
    { label: 'Accept Job', status: 'Accepted', primary: true },
    { label: 'Decline', status: 'Cancelled', primary: false },
  ],
  Accepted: [
    { label: 'On the way', status: 'On the way', primary: true },
    { label: 'Cancel', status: 'Cancelled', primary: false },
  ],
  'On the way': [
    { label: 'Start Work', status: 'In Progress', primary: true },
    { label: 'Cancel', status: 'Cancelled', primary: false },
  ],
  'In Progress': [{ label: 'Mark Completed', status: 'Completed', primary: true }],
  Completed: [],
  Cancelled: [],
};

export default function ProviderDashboard({
  activeTab,
  user,
  refreshUser,
  syncVersion,
}) {
  const [bookings, setBookings] = useState([]);
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedBookingId, setExpandedBookingId] = useState(null);
  const [updatingBookingId, setUpdatingBookingId] = useState(null);
  const [banner, setBanner] = useState({ type: '', text: '' });

  // Pagination states
  const [jobsPage, setJobsPage] = useState(1);
  const [jobsPageSize, setJobsPageSize] = useState(5);
  const [servicesPage, setServicesPage] = useState(1);
  const [servicesPageSize, setServicesPageSize] = useState(4);

  // Onboarding Form State
  const [onboardCategory, setOnboardCategory] = useState(
    user?.providerProfile?.category || 'Home'
  );
  const [experienceYears, setExperienceYears] = useState(
    user?.providerProfile?.experienceYears ?? 2
  );
  const [bio, setBio] = useState(user?.providerProfile?.bio || '');
  const [area, setArea] = useState(user?.area || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [onboardSubmitting, setOnboardSubmitting] = useState(false);

  // Availability Slots State
  const [availabilitySlots, setAvailabilitySlots] = useState(() => {
    const existing = user?.providerProfile?.availabilitySlots || [];
    if (existing.length > 0) return existing;
    return [
      { day: 'Monday', startTime: '09:00', endTime: '18:00', isAvailable: true },
      { day: 'Tuesday', startTime: '09:00', endTime: '18:00', isAvailable: true },
      { day: 'Wednesday', startTime: '09:00', endTime: '18:00', isAvailable: true },
      { day: 'Thursday', startTime: '09:00', endTime: '18:00', isAvailable: true },
      { day: 'Friday', startTime: '09:00', endTime: '18:00', isAvailable: true },
    ];
  });
  const [savingSlots, setSavingSlots] = useState(false);

  // Create Service Form State
  const [newService, setNewService] = useState({
    title: '',
    category: user?.providerProfile?.category || 'Home',
    description: '',
    basePrice: '',
    durationMinutes: '60',
    area: user?.area || '',
  });
  const [creatingService, setCreatingService] = useState(false);

  const containerRef = useRef(null);

  const loadProviderData = useCallback(async () => {
    try {
      const [bookingsRes, servicesRes] = await Promise.all([
        api.get('/bookings'),
        api.get('/services', { params: { providerId: user?._id } }),
      ]);
      setBookings(bookingsRes.data?.bookings || []);
      setServices(servicesRes.data?.services || []);
    } catch (err) {
      setBanner({ type: 'error', text: getErrorMessage(err) });
    } finally {
      setLoading(false);
    }
  }, [user?._id]);

  useEffect(() => {
    loadProviderData();
  }, [loadProviderData, syncVersion]);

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

  const metrics = useMemo(() => {
    const pendingRequests = bookings.filter((b) => b.status === 'Requested').length;
    const activeJobs = bookings.filter((b) =>
      ['Accepted', 'On the way', 'In Progress'].includes(b.status)
    ).length;
    const completedJobs = bookings.filter((b) => b.status === 'Completed').length;
    const earnings = bookings
      .filter((b) => b.paymentStatus === 'Paid')
      .reduce((sum, b) => sum + (b.amount || 0), 0);
    return { pendingRequests, activeJobs, completedJobs, earnings };
  }, [bookings]);

  const statusDonutData = useMemo(() => {
    const counts = {};
    for (const b of bookings) {
      counts[b.status] = (counts[b.status] || 0) + 1;
    }
    return Object.entries(counts).map(([name, value]) => ({ name, value }));
  }, [bookings]);

  const weeklySlotBarData = useMemo(() => {
    const counts = {};
    for (const day of WEEKDAYS) {
      counts[day.slice(0, 3)] = 0;
    }
    for (const slot of availabilitySlots) {
      if (slot.isAvailable) {
        const shortDay = slot.day.slice(0, 3);
        const [sh, sm] = slot.startTime.split(':').map(Number);
        const [eh, em] = slot.endTime.split(':').map(Number);
        const hours = Math.max(0, (eh * 60 + em - (sh * 60 + sm)) / 60);
        counts[shortDay] = Math.round((counts[shortDay] + hours) * 10) / 10;
      }
    }
    return Object.entries(counts).map(([name, value]) => ({ name, value }));
  }, [availabilitySlots]);

  const filteredBookings = useMemo(() => {
    return bookings.filter((b) => {
      if (statusFilter !== 'All' && b.status !== statusFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const hit =
          b.trackingNumber?.toLowerCase().includes(q) ||
          b.customerId?.name?.toLowerCase().includes(q) ||
          b.serviceId?.title?.toLowerCase().includes(q) ||
          b.area?.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [bookings, statusFilter, searchQuery]);

  useEffect(() => {
    setJobsPage(1);
  }, [statusFilter, searchQuery]);

  const paginatedBookings = useMemo(
    () => paginateItems(filteredBookings, jobsPage, jobsPageSize),
    [filteredBookings, jobsPage, jobsPageSize]
  );

  const paginatedServices = useMemo(
    () => paginateItems(services, servicesPage, servicesPageSize),
    [services, servicesPage, servicesPageSize]
  );

  const handleStatusUpdate = async (booking, nextStatus) => {
    setBanner({ type: '', text: '' });
    setUpdatingBookingId(booking._id);
    try {
      await api.patch(`/bookings/${booking._id}/status`, {
        status: nextStatus,
        note: `Provider updated job to ${nextStatus}`,
      });
      setBanner({
        type: 'success',
        text: `Booking ${booking.trackingNumber} updated to ${nextStatus}.`,
      });
      await loadProviderData();
    } catch (err) {
      setBanner({ type: 'error', text: getErrorMessage(err) });
    } finally {
      setUpdatingBookingId(null);
    }
  };

  const handleOnboardSubmit = async (e) => {
    e.preventDefault();
    setBanner({ type: '', text: '' });
    setOnboardSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('category', onboardCategory);
      formData.append('experienceYears', String(experienceYears));
      formData.append('bio', bio);
      formData.append('area', area);
      formData.append('phone', phone);
      for (const file of selectedFiles) {
        formData.append('documents', file);
      }

      const { data } = await api.post('/providers/onboard', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      setBanner({ type: 'success', text: data.message });
      setSelectedFiles([]);
      await refreshUser();
    } catch (err) {
      setBanner({ type: 'error', text: getErrorMessage(err) });
    } finally {
      setOnboardSubmitting(false);
    }
  };

  const handleAddSlot = () => {
    setAvailabilitySlots((prev) => [
      ...prev,
      { day: 'Saturday', startTime: '10:00', endTime: '16:00', isAvailable: true },
    ]);
  };

  const handleSlotChange = (index, field, value) => {
    setAvailabilitySlots((prev) =>
      prev.map((slot, idx) => (idx === index ? { ...slot, [field]: value } : slot))
    );
  };

  const handleRemoveSlot = (index) => {
    setAvailabilitySlots((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleSaveAvailability = async (e) => {
    e.preventDefault();
    setBanner({ type: '', text: '' });
    setSavingSlots(true);
    try {
      const { data } = await api.put('/providers/availability', { availabilitySlots });
      setAvailabilitySlots(data.availabilitySlots || availabilitySlots);
      setBanner({ type: 'success', text: data.message });
      await refreshUser();
    } catch (err) {
      setBanner({ type: 'error', text: getErrorMessage(err) });
    } finally {
      setSavingSlots(false);
    }
  };

  const handleCreateService = async (e) => {
    e.preventDefault();
    setBanner({ type: '', text: '' });
    setCreatingService(true);
    try {
      await api.post('/services', {
        title: newService.title,
        category: newService.category,
        description: newService.description,
        basePrice: Number(newService.basePrice),
        durationMinutes: Number(newService.durationMinutes),
        area: newService.area || user?.area,
      });
      setNewService({
        title: '',
        category: user?.providerProfile?.category || 'Home',
        description: '',
        basePrice: '',
        durationMinutes: '60',
        area: user?.area || '',
      });
      setBanner({ type: 'success', text: 'Service listing published.' });
      await loadProviderData();
    } catch (err) {
      setBanner({ type: 'error', text: getErrorMessage(err) });
    } finally {
      setCreatingService(false);
    }
  };

  if (activeTab === 'faqs') {
    return (
      <div ref={containerRef}>
        <PoliciesFaqTab />
      </div>
    );
  }

  const verificationStatus = user?.providerProfile?.verificationStatus || 'unverified';
  const existingDocs = user?.providerProfile?.documentUrls || [];

  return (
    <div ref={containerRef} className="space-y-6">
      {banner.text && (
        <div
          className={`rounded-2xl px-4 py-3 text-xs sm:text-sm border flex items-center justify-between gap-3 ${
            banner.type === 'success'
              ? 'bg-[#EAF4EE] border-[#1E7A3E]/30 text-[#1E7A3E]'
              : 'bg-red-50 border-red-200 text-red-700'
          }`}
        >
          <span>{banner.text}</span>
          <button
            type="button"
            onClick={() => setBanner({ type: '', text: '' })}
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
            <span className="text-xs font-medium text-[#475569]">New Job Requests</span>
            <Clock className="w-4 h-4 text-[#2B6CB0]" />
          </div>
          <p className="font-display text-2xl font-bold text-[#14263A] mt-2 tabular-nums">
            {metrics.pendingRequests}
          </p>
          <p className="text-xs text-[#64748B] mt-1">Awaiting your acceptance</p>
        </div>

        <div className="gsap-card bg-white rounded-2xl border border-[#DCE6F0] p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#475569]">Active Jobs</span>
            <Briefcase className="w-4 h-4 text-[#14263A]" />
          </div>
          <p className="font-display text-2xl font-bold text-[#14263A] mt-2 tabular-nums">
            {metrics.activeJobs}
          </p>
          <p className="text-xs text-[#64748B] mt-1">Accepted, en route, or ongoing</p>
        </div>

        <div className="gsap-card bg-white rounded-2xl border border-[#DCE6F0] p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#475569]">Completed &amp; Paid</span>
            <CheckCircle2 className="w-4 h-4 text-[#1E7A3E]" />
          </div>
          <p className="font-display text-2xl font-bold text-[#14263A] mt-2 font-mono tabular-nums">
            PKR {metrics.earnings.toLocaleString()}
          </p>
          <p className="text-xs text-[#64748B] mt-1">{metrics.completedJobs} completed jobs</p>
        </div>

        <div className="gsap-card bg-white rounded-2xl border border-[#DCE6F0] p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#475569]">Rating &amp; Trust</span>
            <Star className="w-4 h-4 fill-[#1E7A3E] text-[#1E7A3E]" />
          </div>
          <p className="font-display text-2xl font-bold text-[#14263A] mt-2 font-mono tabular-nums">
            {(user?.providerProfile?.ratingAvg || 0).toFixed(1)} / 5.0
          </p>
          <p className="text-xs text-[#64748B] mt-1 capitalize">
            {user?.providerProfile?.ratingCount || 0} reviews · {verificationStatus}
          </p>
        </div>
      </div>

      {/* Jobs Queue & Overview */}
      {activeTab === 'overview' && (
        <>
          <AnalyticsCharts
            donutTitle="Jobs by Lifecycle Status"
            donutData={statusDonutData}
            barTitle="Configured Weekly Hours"
            barData={weeklySlotBarData}
            highlightsTitle="Provider Standing"
            highlights={[
              { label: 'Verification', value: verificationStatus.toUpperCase() },
              { label: 'Specialty', value: user?.providerProfile?.category || 'Unset' },
              { label: 'Active Services', value: services.length },
              { label: 'Wallet Balance', value: `PKR ${(user?.walletBalance ?? 0).toLocaleString()}` },
            ]}
          />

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
                    onClick={() => setStatusFilter(st)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap ${
                      statusFilter === st
                        ? 'bg-[#1E7A3E] text-white'
                        : 'bg-[#F4F8FB] text-[#475569] hover:bg-[#EAF4EE] hover:text-[#1E7A3E]'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>

              <div className="relative w-full lg:w-72">
                <Search className="w-3.5 h-3.5 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search tracking #, customer, area..."
                  className="w-full pl-8 pr-3 py-2 text-xs rounded-xl border border-[#DCE6F0] bg-[#F4F8FB] focus:outline-none focus:border-[#2B6CB0]"
                />
              </div>
            </div>

            {filteredBookings.length === 0 ? (
              <div className="bg-white rounded-2xl border border-[#DCE6F0] p-10 text-center">
                <p className="text-sm font-semibold text-[#14263A]">
                  No jobs match the selected filter
                </p>
                <p className="text-xs text-[#475569] mt-1">
                  New customer requests will appear automatically via live alerts.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {paginatedBookings.map((job) => {
                  const actions = NEXT_ACTIONS[job.status] || [];
                  const isExpanded = expandedBookingId === job._id;

                  return (
                    <div
                      key={job._id}
                      className="gsap-card bg-white rounded-2xl border border-[#DCE6F0] p-5 shadow-sm"
                    >
                      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                        <div className="space-y-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono tabular-nums text-xs font-bold text-[#14263A] bg-[#F4F8FB] px-2.5 py-1 rounded-lg border border-[#DCE6F0]">
                              {job.trackingNumber}
                            </span>
                            <span
                              className={`text-xs font-semibold px-2.5 py-1 rounded-lg ${getStatusBadgeClass(
                                job.status
                              )}`}
                            >
                              {job.status}
                            </span>
                            <span className="text-xs text-[#475569] font-medium">
                              {job.paymentStatus}
                            </span>
                          </div>

                          <h3 className="font-display text-base font-bold text-[#14263A]">
                            {job.serviceId?.title || 'Service Job'}
                          </h3>
                          <p className="text-xs text-[#475569]">
                            Customer: <strong className="text-[#14263A]">{job.customerId?.name}</strong>{' '}
                            · {job.address} ·{' '}
                            <span className="font-mono tabular-nums">
                              {job.slotDate} {job.slotTime}
                            </span>
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <span className="font-mono tabular-nums text-sm font-bold text-[#14263A] mr-2">
                            PKR {Number(job.amount).toLocaleString()}
                          </span>

                          {actions.map((act) => (
                            <button
                              key={act.status}
                              type="button"
                              disabled={updatingBookingId === job._id}
                              onClick={() => handleStatusUpdate(job, act.status)}
                              className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors disabled:opacity-50 whitespace-nowrap ${
                                act.primary
                                  ? 'bg-[#1E7A3E] hover:bg-[#2E8B57] text-white'
                                  : 'border border-[#DCE6F0] text-red-700 hover:bg-red-50'
                              }`}
                            >
                              {act.label}
                            </button>
                          ))}

                          <button
                            type="button"
                            onClick={() =>
                              setExpandedBookingId(isExpanded ? null : job._id)
                            }
                            className="inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-semibold text-[#475569] hover:bg-[#F4F8FB]"
                          >
                            History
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
                          <StatusTimeline statusHistory={job.statusHistory} />
                        </div>
                      )}
                    </div>
                  );
                })}

                <Pagination
                  currentPage={jobsPage}
                  totalItems={filteredBookings.length}
                  pageSize={jobsPageSize}
                  onPageChange={setJobsPage}
                  onPageSizeChange={setJobsPageSize}
                  pageSizeOptions={[3, 5, 10, 15]}
                />
              </div>
            )}
          </section>
        </>
      )}

      {/* Verification & Documents Tab */}
      {activeTab === 'verification' && (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="gsap-card lg:col-span-5 bg-white rounded-2xl border border-[#DCE6F0] p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-[#14263A]">
                Verification Status
              </h2>
              {verificationStatus === 'verified' ? (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#1E7A3E] bg-[#EAF4EE] px-3 py-1 rounded-xl">
                  <BadgeCheck className="w-4 h-4" />
                  Verified
                </span>
              ) : (
                <span className="text-xs font-semibold capitalize text-[#2B6CB0] bg-[#EFF6FF] px-3 py-1 rounded-xl border border-[#2B6CB0]/25">
                  {verificationStatus}
                </span>
              )}
            </div>

            {verificationStatus === 'rejected' && user?.providerProfile?.rejectionReason && (
              <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
                <strong>Rejection Reason:</strong> {user.providerProfile.rejectionReason}
              </div>
            )}

            <div className="text-xs text-[#475569] space-y-1.5">
              <p>
                Submit your CNIC and trade/medical license to unlock public catalog visibility and
                earn the Verified Provider badge.
              </p>
            </div>

            <div>
              <h3 className="text-xs font-bold text-[#14263A] mb-2">
                Uploaded Documents ({existingDocs.length})
              </h3>
              {existingDocs.length === 0 ? (
                <p className="text-xs text-[#64748B]">No documents uploaded yet.</p>
              ) : (
                <ul className="space-y-2">
                  {existingDocs.map((docUrl, index) => {
                    const resolved = resolveAssetUrl(docUrl);
                    return (
                      <li
                        key={`${docUrl}-${index}`}
                        className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#F4F8FB] border border-[#DCE6F0] text-xs"
                      >
                        <span className="inline-flex items-center gap-2 text-[#14263A] truncate">
                          <FileCheck2 className="w-4 h-4 text-[#1E7A3E] shrink-0" />
                          Document #{index + 1}
                        </span>
                        <a
                          href={resolved}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-semibold text-[#2B6CB0] hover:text-[#1D4ED8] underline shrink-0"
                        >
                          View
                        </a>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>

          <form
            onSubmit={handleOnboardSubmit}
            className="gsap-card lg:col-span-7 bg-white rounded-2xl border border-[#DCE6F0] p-6 shadow-sm space-y-4"
          >
            <h2 className="font-display text-lg font-bold text-[#14263A]">
              Submit Onboarding Documents
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#14263A] mb-1">
                  Service Category
                </label>
                <select
                  value={onboardCategory}
                  onChange={(e) => setOnboardCategory(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-xl border border-[#DCE6F0] bg-white focus:outline-none focus:border-[#2B6CB0]"
                >
                  <option value="Home">Home Services</option>
                  <option value="Health">Health Services</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#14263A] mb-1">
                  Experience (Years)
                </label>
                <input
                  type="number"
                  min={0}
                  max={60}
                  value={experienceYears}
                  onChange={(e) => setExperienceYears(e.target.value)}
                  required
                  className="w-full px-3 py-2 text-sm rounded-xl border border-[#DCE6F0] focus:outline-none focus:border-[#2B6CB0]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#14263A] mb-1">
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

              <div>
                <label className="block text-xs font-semibold text-[#14263A] mb-1">
                  Phone Number
                </label>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+92-300-XXXXXXX"
                  className="w-full px-3 py-2 text-sm rounded-xl border border-[#DCE6F0] focus:outline-none focus:border-[#2B6CB0]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#14263A] mb-1">
                Professional Bio &amp; Credentials
              </label>
              <textarea
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                required
                placeholder="Describe your certifications, specialties, and coverage areas..."
                className="w-full px-3 py-2 text-sm rounded-xl border border-[#DCE6F0] focus:outline-none focus:border-[#2B6CB0]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#14263A] mb-1.5">
                Upload CNIC / License / Certificates (JPG, PNG, WEBP, PDF · Max 5 files)
              </label>
              <label className="flex flex-col items-center justify-center border-2 border-dashed border-[#DCE6F0] hover:border-[#1E7A3E] rounded-2xl p-6 cursor-pointer bg-[#F4F8FB]/70 transition-colors">
                <UploadCloud className="w-7 h-7 text-[#2B6CB0] mb-2" />
                <span className="text-xs font-semibold text-[#14263A]">
                  {selectedFiles.length > 0
                    ? `${selectedFiles.length} file(s) selected`
                    : 'Click to select verification documents'}
                </span>
                <input
                  type="file"
                  multiple
                  accept=".jpg,.jpeg,.png,.webp,.pdf"
                  onChange={(e) => setSelectedFiles(Array.from(e.target.files || []))}
                  className="hidden"
                />
              </label>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={onboardSubmitting}
                className="px-5 py-2.5 rounded-xl bg-[#1E7A3E] hover:bg-[#2E8B57] text-white text-xs font-semibold transition-colors disabled:opacity-50"
              >
                {onboardSubmitting ? 'Uploading...' : 'Submit for Admin Verification'}
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Availability Slots Manager */}
      {activeTab === 'availability' && (
        <section className="gsap-card bg-white rounded-2xl border border-[#DCE6F0] p-6 shadow-sm space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold text-[#14263A]">
                Weekly Availability Schedule
              </h2>
              <p className="text-xs text-[#475569]">
                Overlapping slots and changes conflicting with active bookings are automatically
                blocked.
              </p>
            </div>

            <button
              type="button"
              onClick={handleAddSlot}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#F4F8FB] border border-[#DCE6F0] hover:border-[#2B6CB0] text-[#14263A] text-xs font-semibold whitespace-nowrap"
            >
              <Plus className="w-4 h-4 text-[#2B6CB0]" />
              Add Time Window
            </button>
          </div>

          <form onSubmit={handleSaveAvailability} className="space-y-3">
            {availabilitySlots.map((slot, index) => (
              <div
                key={`${slot.day}-${index}`}
                className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center bg-[#F4F8FB] p-3.5 rounded-2xl border border-[#DCE6F0]"
              >
                <div className="sm:col-span-3">
                  <select
                    value={slot.day}
                    onChange={(e) => handleSlotChange(index, 'day', e.target.value)}
                    className="w-full px-3 py-2 text-xs font-semibold rounded-xl border border-[#DCE6F0] bg-white"
                  >
                    {WEEKDAYS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-3">
                  <input
                    type="time"
                    value={slot.startTime}
                    onChange={(e) => handleSlotChange(index, 'startTime', e.target.value)}
                    className="w-full px-3 py-2 text-xs font-mono rounded-xl border border-[#DCE6F0] bg-white"
                  />
                </div>

                <div className="sm:col-span-3">
                  <input
                    type="time"
                    value={slot.endTime}
                    onChange={(e) => handleSlotChange(index, 'endTime', e.target.value)}
                    className="w-full px-3 py-2 text-xs font-mono rounded-xl border border-[#DCE6F0] bg-white"
                  />
                </div>

                <div className="sm:col-span-2 flex items-center gap-2">
                  <input
                    id={`avail-${index}`}
                    type="checkbox"
                    checked={slot.isAvailable}
                    onChange={(e) =>
                      handleSlotChange(index, 'isAvailable', e.target.checked)
                    }
                    className="accent-[#1E7A3E]"
                  />
                  <label htmlFor={`avail-${index}`} className="text-xs text-[#14263A]">
                    Active
                  </label>
                </div>

                <div className="sm:col-span-1 flex justify-end">
                  <button
                    type="button"
                    onClick={() => handleRemoveSlot(index)}
                    className="p-2 rounded-xl text-red-600 hover:bg-red-50"
                    aria-label="Remove slot"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}

            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                disabled={savingSlots}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#2B6CB0] hover:bg-[#1D4ED8] text-white text-xs font-semibold transition-colors disabled:opacity-50"
              >
                <CalendarClock className="w-4 h-4" />
                {savingSlots ? 'Saving...' : 'Save Availability Schedule'}
              </button>
            </div>
          </form>
        </section>
      )}

      {/* My Services Tab */}
      {activeTab === 'services' && (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <form
            onSubmit={handleCreateService}
            className="gsap-card lg:col-span-5 bg-white rounded-2xl border border-[#DCE6F0] p-6 shadow-sm space-y-4"
          >
            <h2 className="font-display text-lg font-bold text-[#14263A]">
              Publish New Service
            </h2>
            {verificationStatus !== 'verified' && (
              <p className="text-xs text-red-700 bg-red-50 border border-red-200 p-3 rounded-xl">
                Only verified providers can publish services. Complete Verification first.
              </p>
            )}

            <div>
              <label className="block text-xs font-semibold text-[#14263A] mb-1">
                Service Title
              </label>
              <input
                type="text"
                value={newService.title}
                onChange={(e) => setNewService((p) => ({ ...p, title: e.target.value }))}
                required
                placeholder="e.g., Split AC Jet Wash & Inspection"
                className="w-full px-3 py-2 text-sm rounded-xl border border-[#DCE6F0]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#14263A] mb-1">
                  Category
                </label>
                <select
                  value={newService.category}
                  onChange={(e) => setNewService((p) => ({ ...p, category: e.target.value }))}
                  className="w-full px-3 py-2 text-sm rounded-xl border border-[#DCE6F0] bg-white"
                >
                  <option value="Home">Home</option>
                  <option value="Health">Health</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#14263A] mb-1">
                  Price (PKR)
                </label>
                <input
                  type="number"
                  min={100}
                  value={newService.basePrice}
                  onChange={(e) => setNewService((p) => ({ ...p, basePrice: e.target.value }))}
                  required
                  className="w-full px-3 py-2 text-sm rounded-xl border border-[#DCE6F0]"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#14263A] mb-1">
                  Area
                </label>
                <input
                  type="text"
                  value={newService.area}
                  onChange={(e) => setNewService((p) => ({ ...p, area: e.target.value }))}
                  required
                  className="w-full px-3 py-2 text-sm rounded-xl border border-[#DCE6F0]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#14263A] mb-1">
                  Duration (Mins)
                </label>
                <input
                  type="number"
                  min={15}
                  max={480}
                  value={newService.durationMinutes}
                  onChange={(e) =>
                    setNewService((p) => ({ ...p, durationMinutes: e.target.value }))
                  }
                  className="w-full px-3 py-2 text-sm rounded-xl border border-[#DCE6F0]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#14263A] mb-1">
                Description
              </label>
              <textarea
                rows={3}
                value={newService.description}
                onChange={(e) =>
                  setNewService((p) => ({ ...p, description: e.target.value }))
                }
                required
                className="w-full px-3 py-2 text-sm rounded-xl border border-[#DCE6F0]"
              />
            </div>

            <button
              type="submit"
              disabled={creatingService || verificationStatus !== 'verified'}
              className="w-full py-2.5 rounded-xl bg-[#1E7A3E] hover:bg-[#2E8B57] text-white text-xs font-semibold transition-colors disabled:opacity-50"
            >
              {creatingService ? 'Publishing...' : 'Publish Service'}
            </button>
          </form>

          <div className="gsap-card lg:col-span-7 bg-white rounded-2xl border border-[#DCE6F0] p-6 shadow-sm space-y-3">
            <h2 className="font-display text-lg font-bold text-[#14263A]">
              Your Listed Services ({services.length})
            </h2>
            {services.length === 0 ? (
              <p className="text-xs text-[#475569] py-8 text-center">
                No services published yet.
              </p>
            ) : (
              <div className="space-y-3">
                {paginatedServices.map((svc) => (
                  <div
                    key={svc._id}
                    className="p-4 rounded-2xl bg-[#F4F8FB] border border-[#DCE6F0] flex items-center justify-between gap-4"
                  >
                    <div className="min-w-0">
                      <p className="text-xs text-[#2B6CB0] font-semibold">
                        {svc.category} · {svc.area} · {svc.durationMinutes} min
                      </p>
                      <h3 className="font-display text-sm font-bold text-[#14263A] truncate">
                        {svc.title}
                      </h3>
                      <p className="text-xs text-[#475569] line-clamp-1">{svc.description}</p>
                    </div>
                    <span className="font-mono tabular-nums text-sm font-bold text-[#14263A] shrink-0">
                      PKR {Number(svc.basePrice).toLocaleString()}
                    </span>
                  </div>
                ))}

                <Pagination
                  currentPage={servicesPage}
                  totalItems={services.length}
                  pageSize={servicesPageSize}
                  onPageChange={setServicesPage}
                  onPageSizeChange={setServicesPageSize}
                  pageSizeOptions={[3, 4, 8, 12]}
                />
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
