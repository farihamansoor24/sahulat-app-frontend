import gsap from 'gsap';
import {
  BadgeCheck,
  Banknote,
  CalendarRange,
  Check,
  Database,
  Download,
  ExternalLink,
  Search,
  ShieldAlert,
  Users,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { getErrorMessage, resolveAssetUrl } from '../../api/axios.js';
import AnalyticsCharts from '../AnalyticsCharts.jsx';
import Pagination, { paginateItems } from '../Pagination.jsx';
import PoliciesFaqTab from '../PoliciesFaqTab.jsx';
import StatusTimeline, { getStatusBadgeClass } from '../StatusTimeline.jsx';

export default function AdminDashboard({ activeTab, syncVersion }) {
  const [overview, setOverview] = useState(null);
  const [providers, setProviders] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [statusFilter, setStatusFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [areaFilter, setAreaFilter] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [providerFilter, setProviderFilter] = useState('pending');

  // Modals / Actions
  const [rejectingProvider, setRejectingProvider] = useState(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [actionLoadingId, setActionLoadingId] = useState(null);
  const [expandedBookingId, setExpandedBookingId] = useState(null);
  const [exportingCsv, setExportingCsv] = useState(false);
  const [seedingDemo, setSeedingDemo] = useState(false);
  const [banner, setBanner] = useState({ type: '', text: '' });

  // Pagination states
  const [providersPage, setProvidersPage] = useState(1);
  const [providersPageSize, setProvidersPageSize] = useState(4);
  const [bookingsPage, setBookingsPage] = useState(1);
  const [bookingsPageSize, setBookingsPageSize] = useState(6);

  const containerRef = useRef(null);

  const loadAdminData = useCallback(async () => {
    try {
      const params = {};
      if (statusFilter) params.status = statusFilter;
      if (categoryFilter) params.category = categoryFilter;
      if (areaFilter.trim()) params.area = areaFilter.trim();

      const [overviewRes, providersRes] = await Promise.all([
        api.get('/admin/overview', { params }),
        api.get('/providers'),
      ]);

      setOverview(overviewRes.data);
      setProviders(providersRes.data?.providers || []);
    } catch (err) {
      setBanner({ type: 'error', text: getErrorMessage(err) });
    } finally {
      setLoading(false);
    }
  }, [statusFilter, categoryFilter, areaFilter]);

  useEffect(() => {
    loadAdminData();
  }, [loadAdminData, syncVersion]);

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

  const summary = overview?.summary || {};
  const bookings = overview?.bookings || [];

  const filteredBookings = useMemo(() => {
    if (!searchTerm.trim()) return bookings;
    const q = searchTerm.toLowerCase();
    return bookings.filter(
      (b) =>
        b.trackingNumber?.toLowerCase().includes(q) ||
        b.customerId?.name?.toLowerCase().includes(q) ||
        b.providerId?.name?.toLowerCase().includes(q) ||
        b.serviceId?.title?.toLowerCase().includes(q) ||
        b.area?.toLowerCase().includes(q)
    );
  }, [bookings, searchTerm]);

  const filteredProviders = useMemo(() => {
    if (providerFilter === 'all') return providers;
    return providers.filter(
      (p) => (p.providerProfile?.verificationStatus || 'unverified') === providerFilter
    );
  }, [providers, providerFilter]);

  useEffect(() => {
    setProvidersPage(1);
  }, [providerFilter]);

  useEffect(() => {
    setBookingsPage(1);
  }, [statusFilter, categoryFilter, areaFilter, searchTerm]);

  const paginatedProviders = useMemo(
    () => paginateItems(filteredProviders, providersPage, providersPageSize),
    [filteredProviders, providersPage, providersPageSize]
  );

  const paginatedBookings = useMemo(
    () => paginateItems(filteredBookings, bookingsPage, bookingsPageSize),
    [filteredBookings, bookingsPage, bookingsPageSize]
  );

  const donutData = useMemo(
    () =>
      (overview?.countsByStatus || []).map((item) => ({
        name: item.status,
        value: item.count,
      })),
    [overview]
  );

  const areaBarData = useMemo(
    () =>
      (overview?.countsByArea || []).slice(0, 6).map((item) => ({
        name: (item.area || 'Unknown').split(',')[0],
        value: item.count,
      })),
    [overview]
  );

  const handleVerifyProvider = async (providerId, status, reason = '') => {
    setBanner({ type: '', text: '' });
    setActionLoadingId(providerId);
    try {
      const { data } = await api.patch(`/providers/${providerId}/verify`, {
        status,
        ...(status === 'rejected' ? { rejectionReason: reason } : {}),
      });
      setBanner({ type: 'success', text: data.message });
      setRejectingProvider(null);
      setRejectionReason('');
      await loadAdminData();
    } catch (err) {
      setBanner({ type: 'error', text: getErrorMessage(err) });
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleExportCsv = async () => {
    setExportingCsv(true);
    setBanner({ type: '', text: '' });
    try {
      const params = { export: 'csv' };
      if (statusFilter) params.status = statusFilter;
      if (categoryFilter) params.category = categoryFilter;
      if (areaFilter.trim()) params.area = areaFilter.trim();

      const response = await api.get('/admin/overview', {
        params,
        responseType: 'blob',
      });

      const blob = new Blob([response.data], { type: 'text/csv;charset=utf-8;' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'sahulat-bookings-report.csv');
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setBanner({ type: 'error', text: getErrorMessage(err, 'CSV export failed.') });
    } finally {
      setExportingCsv(false);
    }
  };

  const handleSeedDemoData = async () => {
    setSeedingDemo(true);
    setBanner({ type: '', text: '' });
    try {
      const { data } = await api.post('/admin/seed');
      setBanner({
        type: 'success',
        text: data?.message || 'Sample marketplace data loaded successfully.',
      });
      await loadAdminData();
    } catch (err) {
      setBanner({ type: 'error', text: getErrorMessage(err, 'Failed to load sample data.') });
    } finally {
      setSeedingDemo(false);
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

      {!loading && (!overview || summary.totalServices === 0 || summary.totalBookings === 0) && (
        <div className="gsap-card bg-white rounded-2xl border border-[#DCE6F0] p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#EAF4EE] text-[#1E7A3E] flex items-center justify-center shrink-0">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-sm sm:text-base font-bold text-[#14263A]">
                Initialize Sample Marketplace Data
              </h2>
              <p className="text-xs text-[#475569] mt-0.5">
                Load Sahulat Home &amp; Health services, verified &amp; pending providers, sample
                bookings, wallet ledger entries, and Policies &amp; FAQ items without removing your
                existing accounts.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleSeedDemoData}
            disabled={seedingDemo}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#1E7A3E] hover:bg-[#2E8B57] text-white text-xs font-semibold transition-colors disabled:opacity-50 shrink-0 whitespace-nowrap"
          >
            <Database className="w-4 h-4" />
            {seedingDemo ? 'Loading Sample Data...' : 'Load Sample Data'}
          </button>
        </div>
      )}

      {/* KPI Cards Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="gsap-card bg-white rounded-2xl border border-[#DCE6F0] p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#475569]">Simulated Revenue</span>
            <Banknote className="w-4 h-4 text-[#1E7A3E]" />
          </div>
          <p className="font-display text-2xl font-bold text-[#14263A] mt-2 font-mono tabular-nums">
            PKR {Number(summary.totalRevenue || 0).toLocaleString()}
          </p>
          <p className="text-xs text-[#64748B] mt-1">
            From {summary.paidBookings || 0} paid bookings
          </p>
        </div>

        <div className="gsap-card bg-white rounded-2xl border border-[#DCE6F0] p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#475569]">Total Bookings</span>
            <CalendarRange className="w-4 h-4 text-[#2B6CB0]" />
          </div>
          <p className="font-display text-2xl font-bold text-[#14263A] mt-2 tabular-nums">
            {summary.totalBookings || 0}
          </p>
          <p className="text-xs text-[#64748B] mt-1">
            {summary.completedBookings || 0} completed visits
          </p>
        </div>

        <div className="gsap-card bg-white rounded-2xl border border-[#DCE6F0] p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#475569]">Pending Approvals</span>
            <ShieldAlert className="w-4 h-4 text-amber-600" />
          </div>
          <p className="font-display text-2xl font-bold text-[#14263A] mt-2 tabular-nums">
            {summary.pendingProviders || 0}
          </p>
          <p className="text-xs text-[#64748B] mt-1">Providers awaiting verification</p>
        </div>

        <div className="gsap-card bg-white rounded-2xl border border-[#DCE6F0] p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#475569]">Marketplace Supply</span>
            <Users className="w-4 h-4 text-[#2B6CB0]" />
          </div>
          <p className="font-display text-2xl font-bold text-[#14263A] mt-2 tabular-nums">
            {summary.verifiedProviders || 0} / {summary.totalCustomers || 0}
          </p>
          <p className="text-xs text-[#64748B] mt-1">Verified providers / Customers</p>
        </div>
      </div>

      {/* Overview Analytics */}
      {activeTab === 'overview' && (
        <AnalyticsCharts
          donutTitle="Bookings by Status"
          donutData={donutData}
          barTitle="Bookings by Karachi Area"
          barData={areaBarData}
          highlightsTitle="Category Revenue Split"
          highlights={[
            ...(overview?.countsByCategory || []).map((cat) => ({
              label: `${cat.category} (${cat.count} jobs)`,
              value: `PKR ${Number(cat.revenue || 0).toLocaleString()}`,
            })),
            { label: 'Active Catalog Services', value: summary.totalServices || 0 },
            { label: 'Verified Providers', value: summary.verifiedProviders || 0 },
          ]}
        />
      )}

      {/* Provider Approvals Tab */}
      {(activeTab === 'approvals' || activeTab === 'overview') && (
        <section className="space-y-4">
          <div className="bg-white rounded-2xl border border-[#DCE6F0] p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-lg font-bold text-[#14263A]">
                Provider Verification Queue
              </h2>
              <p className="text-xs text-[#475569]">
                Review uploaded CNIC and license documents before approving marketplace access
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {['pending', 'verified', 'rejected', 'all'].map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setProviderFilter(st)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold capitalize transition-colors whitespace-nowrap ${
                    providerFilter === st
                      ? 'bg-[#1E7A3E] text-white'
                      : 'bg-[#F4F8FB] text-[#475569] hover:bg-[#EAF4EE] hover:text-[#1E7A3E]'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          {filteredProviders.length === 0 ? (
            <div className="bg-white rounded-2xl border border-[#DCE6F0] p-8 text-center text-xs text-[#475569]">
              No providers in the <strong>{providerFilter}</strong> queue.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {paginatedProviders.map((prov) => {
                const status = prov.providerProfile?.verificationStatus || 'unverified';
                const docs = prov.providerProfile?.documentUrls || [];

                return (
                  <div
                    key={prov._id}
                    className="gsap-card bg-white rounded-2xl border border-[#DCE6F0] p-5 shadow-sm space-y-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="font-display text-base font-bold text-[#14263A]">
                            {prov.name}
                          </h3>
                          {status === 'verified' && (
                            <BadgeCheck className="w-4 h-4 text-[#1E7A3E]" />
                          )}
                        </div>
                        <p className="text-xs text-[#475569]">
                          {prov.email} · {prov.providerProfile?.category || 'General'} ·{' '}
                          {prov.area}
                        </p>
                      </div>

                      <span
                        className={`text-xs font-semibold capitalize px-2.5 py-1 rounded-lg ${
                          status === 'verified'
                            ? 'bg-[#EAF4EE] text-[#1E7A3E]'
                            : status === 'rejected'
                              ? 'bg-red-50 text-red-700'
                              : 'bg-[#EFF6FF] text-[#2B6CB0]'
                        }`}
                      >
                        {status}
                      </span>
                    </div>

                    {prov.providerProfile?.bio && (
                      <p className="text-xs text-[#475569] leading-relaxed">
                        {prov.providerProfile.bio}
                      </p>
                    )}

                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="text-[#64748B]">
                        Experience: {prov.providerProfile?.experienceYears || 0} yrs
                      </span>
                      {docs.map((url, idx) => (
                        <a
                          key={`${url}-${idx}`}
                          href={resolveAssetUrl(url)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#F4F8FB] text-[#2B6CB0] hover:text-[#1D4ED8] font-medium border border-[#DCE6F0]"
                        >
                          Doc {idx + 1}
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      ))}
                    </div>

                    {status === 'rejected' && prov.providerProfile?.rejectionReason && (
                      <p className="text-xs text-red-700 bg-red-50 px-3 py-2 rounded-xl">
                        Reason: {prov.providerProfile.rejectionReason}
                      </p>
                    )}

                    <div className="pt-2 border-t border-[#F4F8FB] flex items-center justify-end gap-2">
                      {status !== 'verified' && (
                        <button
                          type="button"
                          disabled={actionLoadingId === prov._id}
                          onClick={() => handleVerifyProvider(prov._id, 'verified')}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#1E7A3E] hover:bg-[#2E8B57] text-white text-xs font-semibold disabled:opacity-50"
                        >
                          <Check className="w-3.5 h-3.5" />
                          Verify Provider
                        </button>
                      )}
                      {status !== 'rejected' && (
                        <button
                          type="button"
                          disabled={actionLoadingId === prov._id}
                          onClick={() => {
                            setRejectingProvider(prov);
                            setRejectionReason('');
                          }}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#DCE6F0] text-red-700 hover:bg-red-50 text-xs font-semibold disabled:opacity-50"
                        >
                          <X className="w-3.5 h-3.5" />
                          Reject
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {filteredProviders.length > 0 && (
            <Pagination
              currentPage={providersPage}
              totalItems={filteredProviders.length}
              pageSize={providersPageSize}
              onPageChange={setProvidersPage}
              onPageSizeChange={setProvidersPageSize}
              pageSizeOptions={[2, 4, 8, 12]}
            />
          )}
        </section>
      )}

      {/* All Bookings & CSV Export */}
      {(activeTab === 'bookings' || activeTab === 'overview') && (
        <section className="gsap-card bg-white rounded-2xl border border-[#DCE6F0] p-5 shadow-sm space-y-4">
          <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-lg font-bold text-[#14263A]">
                Marketplace Bookings Ledger
              </h2>
              <p className="text-xs text-[#475569]">
                Filter by status, category, or Karachi area and export reports
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search tracking, user..."
                  className="pl-8 pr-3 py-2 text-xs rounded-xl border border-[#DCE6F0] bg-[#F4F8FB] focus:outline-none focus:border-[#2B6CB0]"
                />
              </div>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3 py-2 text-xs rounded-xl border border-[#DCE6F0] bg-white"
              >
                <option value="">All Statuses</option>
                <option value="Requested">Requested</option>
                <option value="Accepted">Accepted</option>
                <option value="On the way">On the way</option>
                <option value="In Progress">In Progress</option>
                <option value="Completed">Completed</option>
                <option value="Cancelled">Cancelled</option>
              </select>

              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="px-3 py-2 text-xs rounded-xl border border-[#DCE6F0] bg-white"
              >
                <option value="">All Categories</option>
                <option value="Home">Home</option>
                <option value="Health">Health</option>
              </select>

              <input
                type="text"
                value={areaFilter}
                onChange={(e) => setAreaFilter(e.target.value)}
                placeholder="Area filter..."
                className="px-3 py-2 text-xs rounded-xl border border-[#DCE6F0] bg-[#F4F8FB] focus:outline-none focus:border-[#2B6CB0]"
              />

              <button
                type="button"
                onClick={handleSeedDemoData}
                disabled={seedingDemo}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#1E7A3E] text-[#1E7A3E] hover:bg-[#EAF4EE] text-xs font-semibold transition-colors disabled:opacity-50 whitespace-nowrap"
              >
                <Database className="w-3.5 h-3.5" />
                {seedingDemo ? 'Seeding...' : 'Load Sample Data'}
              </button>

              <button
                type="button"
                onClick={handleExportCsv}
                disabled={exportingCsv}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#2B6CB0] hover:bg-[#1D4ED8] text-white text-xs font-semibold transition-colors disabled:opacity-50 whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                {exportingCsv ? 'Exporting...' : 'Export CSV'}
              </button>
            </div>
          </div>

          {filteredBookings.length === 0 ? (
            <p className="text-xs text-[#475569] py-8 text-center">
              No bookings match the selected filters.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#DCE6F0] text-[#475569]">
                    <th className="py-3 pr-3 font-semibold">Tracking</th>
                    <th className="py-3 pr-3 font-semibold">Service</th>
                    <th className="py-3 pr-3 font-semibold">Customer</th>
                    <th className="py-3 pr-3 font-semibold">Provider</th>
                    <th className="py-3 pr-3 font-semibold">Area &amp; Slot</th>
                    <th className="py-3 pr-3 font-semibold">Status</th>
                    <th className="py-3 pr-3 text-right font-semibold">Amount</th>
                    <th className="py-3 text-right font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F4F8FB]">
                  {paginatedBookings.map((b) => (
                    <tr key={b._id} className="hover:bg-[#F4F8FB]/70">
                      <td className="py-3 pr-3 font-mono tabular-nums font-bold text-[#14263A] whitespace-nowrap">
                        {b.trackingNumber}
                      </td>
                      <td className="py-3 pr-3">
                        <p className="font-semibold text-[#14263A]">
                          {b.serviceId?.title || 'Service'}
                        </p>
                        <p className="text-[11px] text-[#64748B]">{b.category}</p>
                      </td>
                      <td className="py-3 pr-3 text-[#475569]">{b.customerId?.name}</td>
                      <td className="py-3 pr-3 text-[#475569]">{b.providerId?.name}</td>
                      <td className="py-3 pr-3 text-[#475569] whitespace-nowrap">
                        <p>{b.area}</p>
                        <p className="font-mono tabular-nums text-[11px] text-[#64748B]">
                          {b.slotDate} {b.slotTime}
                        </p>
                      </td>
                      <td className="py-3 pr-3 whitespace-nowrap">
                        <span
                          className={`px-2 py-1 rounded-lg font-semibold ${getStatusBadgeClass(
                            b.status
                          )}`}
                        >
                          {b.status}
                        </span>
                      </td>
                      <td className="py-3 pr-3 text-right font-mono tabular-nums font-bold text-[#14263A] whitespace-nowrap">
                        PKR {Number(b.amount).toLocaleString()}
                        <span className="block text-[10px] font-normal text-[#64748B]">
                          {b.paymentStatus}
                        </span>
                      </td>
                      <td className="py-3 text-right whitespace-nowrap space-x-2">
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedBookingId(
                              expandedBookingId === b._id ? null : b._id
                            )
                          }
                          className="text-xs font-semibold text-[#2B6CB0] hover:text-[#1D4ED8] underline"
                        >
                          History
                        </button>
                        <Link
                          to={`/receipt/${b._id}`}
                          className="text-xs font-semibold text-[#1E7A3E] hover:underline"
                        >
                          Receipt
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {filteredBookings.length > 0 && (
            <Pagination
              currentPage={bookingsPage}
              totalItems={filteredBookings.length}
              pageSize={bookingsPageSize}
              onPageChange={setBookingsPage}
              onPageSizeChange={setBookingsPageSize}
              pageSizeOptions={[3, 6, 10, 20]}
            />
          )}

          {expandedBookingId && (
            <div className="p-4 rounded-2xl bg-[#F4F8FB] border border-[#DCE6F0]">
              <div className="flex items-center justify-between mb-3">
                <h4 className="text-xs font-bold text-[#14263A]">
                  Booking Audit Trail
                </h4>
                <button
                  type="button"
                  onClick={() => setExpandedBookingId(null)}
                  className="text-xs font-semibold text-[#2B6CB0] hover:underline"
                >
                  Close
                </button>
              </div>
              <StatusTimeline
                statusHistory={
                  bookings.find((item) => item._id === expandedBookingId)?.statusHistory || []
                }
              />
            </div>
          )}
        </section>
      )}

      {/* Reject Provider Modal */}
      {rejectingProvider && (
        <div className="fixed inset-0 z-50 bg-[#14263A]/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-[#DCE6F0] shadow-2xl max-w-md w-full p-6 space-y-4">
            <h3 className="font-display text-lg font-bold text-[#14263A]">
              Reject Verification — {rejectingProvider.name}
            </h3>
            <p className="text-xs text-[#475569]">
              Provide a clear reason so the provider can resubmit valid documentation.
            </p>
            <textarea
              rows={3}
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              placeholder="e.g., CNIC image is blurry or license expired..."
              className="w-full px-3 py-2 text-sm rounded-xl border border-[#DCE6F0] focus:outline-none focus:border-[#2B6CB0]"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRejectingProvider(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-[#475569] hover:bg-[#F4F8FB]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!rejectionReason.trim() || actionLoadingId === rejectingProvider._id}
                onClick={() =>
                  handleVerifyProvider(
                    rejectingProvider._id,
                    'rejected',
                    rejectionReason.trim()
                  )
                }
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-red-600 text-white hover:bg-red-700 disabled:opacity-50"
              >
                Confirm Rejection
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
