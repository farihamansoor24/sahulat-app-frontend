import {
  Briefcase,
  CalendarClock,
  CalendarRange,
  FileCheck2,
  HelpCircle,
  LayoutDashboard,
  ShieldCheck,
  Sparkles,
  Wallet,
} from 'lucide-react';
import { useCallback, useMemo, useState } from 'react';
import DashboardLayout from '../components/DashboardLayout.jsx';
import AdminDashboard from '../components/admin/AdminDashboard.jsx';
import CustomerDashboard from '../components/customer/CustomerDashboard.jsx';
import ProviderDashboard from '../components/provider/ProviderDashboard.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import useRealtimeUpdates from '../hooks/useRealtimeUpdates.js';

const ROLE_NAV = {
  customer: [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'services', label: 'Book Service', icon: Sparkles },
    { id: 'bookings', label: 'My Bookings', icon: CalendarRange },
    { id: 'wallet', label: 'Sahulat Wallet', icon: Wallet },
    { id: 'faqs', label: 'Policies & FAQ', icon: HelpCircle },
  ],
  provider: [
    { id: 'overview', label: 'Jobs Queue', icon: Briefcase },
    { id: 'verification', label: 'Verification & Docs', icon: FileCheck2 },
    { id: 'availability', label: 'Availability Slots', icon: CalendarClock },
    { id: 'services', label: 'My Services', icon: Sparkles },
    { id: 'faqs', label: 'Policies & FAQ', icon: HelpCircle },
  ],
  admin: [
    { id: 'overview', label: 'Analytics Overview', icon: LayoutDashboard },
    { id: 'approvals', label: 'Provider Approvals', icon: ShieldCheck },
    { id: 'bookings', label: 'All Bookings', icon: CalendarRange },
    { id: 'faqs', label: 'Policies & FAQ', icon: HelpCircle },
  ],
};

const TAB_TITLES = {
  customer: {
    overview: ['Customer Dashboard', 'Track your active bookings, wallet balance, and services'],
    services: ['Book Service', 'Browse verified Home & Health services and schedule a visit'],
    bookings: ['My Bookings', 'Follow live arrival milestones, pay via wallet, and rate visits'],
    wallet: ['Sahulat Wallet', 'Manage balance, top-ups, and idempotent payment receipts'],
    faqs: ['Policies & FAQ', 'Booking rules, wallet safeguards, and safety guidelines'],
  },
  provider: {
    overview: ['Provider Workspace', 'Accept incoming jobs and update live arrival statuses'],
    verification: ['Verification & Documents', 'Submit CNIC and credentials for admin approval'],
    availability: ['Availability Manager', 'Configure conflict-free weekly service windows'],
    services: ['Service Offerings', 'Manage your Home & Health service catalog'],
    faqs: ['Policies & FAQ', 'Provider guidelines, payouts, and safety policies'],
  },
  admin: {
    overview: ['Admin Command Center', 'Marketplace revenue, area metrics, and verification queue'],
    approvals: ['Provider Approvals', 'Inspect onboarding documents and verify providers'],
    bookings: ['Marketplace Bookings', 'Search, filter, audit timelines, and export CSV reports'],
    faqs: ['Policies & FAQ', 'Platform governance rules and service standards'],
  },
};

export default function DashboardPage() {
  const { user, token, logout, refreshUser, updateUserState } = useAuth();
  const [activeTab, setActiveTab] = useState('overview');
  const [syncVersion, setSyncVersion] = useState(0);

  const handleDataSync = useCallback(() => {
    setSyncVersion((v) => v + 1);
  }, []);

  const {
    notifications,
    unreadCount,
    toasts,
    dismissToast,
    pushToast,
    markAsRead,
    markAllAsRead,
  } = useRealtimeUpdates({
    token,
    user,
    onDataSync: handleDataSync,
  });

  const role = user?.role || 'customer';
  const navItems = useMemo(() => ROLE_NAV[role] || ROLE_NAV.customer, [role]);

  const [sectionTitle, sectionSubtitle] = useMemo(() => {
    const map = TAB_TITLES[role] || TAB_TITLES.customer;
    return map[activeTab] || map.overview;
  }, [role, activeTab]);

  return (
    <DashboardLayout
      user={user}
      navItems={navItems}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      sectionTitle={sectionTitle}
      sectionSubtitle={sectionSubtitle}
      notifications={notifications}
      unreadCount={unreadCount}
      onMarkRead={markAsRead}
      onMarkAllRead={markAllAsRead}
      toasts={toasts}
      onDismissToast={dismissToast}
      onLogout={logout}
    >
      {role === 'customer' && (
        <CustomerDashboard
          activeTab={activeTab}
          onTabChange={setActiveTab}
          user={user}
          updateUserState={updateUserState}
          syncVersion={syncVersion}
          onToast={pushToast}
        />
      )}

      {role === 'provider' && (
        <ProviderDashboard
          activeTab={activeTab}
          user={user}
          refreshUser={refreshUser}
          syncVersion={syncVersion}
        />
      )}

      {role === 'admin' && (
        <AdminDashboard activeTab={activeTab} syncVersion={syncVersion} />
      )}
    </DashboardLayout>
  );
}
