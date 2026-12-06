import {
  BadgeCheck,
  Bell,
  CheckCheck,
  LogOut,
  Menu,
  Search,
  Wallet,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import SahulatLogo, { BrandAccentBar } from './SahulatLogo.jsx';

export default function DashboardLayout({
  user,
  navItems,
  activeTab,
  onTabChange,
  sectionTitle,
  sectionSubtitle,
  notifications = [],
  unreadCount = 0,
  onMarkRead,
  onMarkAllRead,
  toasts = [],
  onDismissToast,
  onLogout,
  children,
}) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const notifRef = useRef(null);

  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (notifRef.current && !notifRef.current.contains(event.target)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const isVerifiedProvider =
    user?.role === 'provider' && user?.providerProfile?.verificationStatus === 'verified';

  const roleLabel =
    user?.role === 'admin'
      ? 'Administrator'
      : user?.role === 'provider'
        ? 'Service Provider'
        : 'Customer';

  return (
    <div className="min-h-screen bg-[#F4F8FB] p-2 sm:p-4 lg:p-6">
      {/* Live Toast Notifications */}
      {toasts.length > 0 && (
        <div className="fixed top-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none">
          {toasts.map((toast) => (
            <div
              key={toast.id}
              className="pointer-events-auto bg-[#14263A] text-white rounded-2xl p-4 shadow-xl border border-[#2B6CB0]/40 flex items-start justify-between gap-3"
            >
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#86EFAC] truncate">{toast.title}</p>
                <p className="text-xs text-[#DCE6F0] mt-1 leading-relaxed">{toast.message}</p>
              </div>
              <button
                type="button"
                onClick={() => onDismissToast?.(toast.id)}
                className="p-1 rounded-lg text-[#94A3B8] hover:text-white hover:bg-white/10 transition-colors shrink-0"
                aria-label="Dismiss notification"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Main Elevated Frame */}
      <div className="max-w-[1440px] mx-auto bg-[#F4F8FB] rounded-3xl shadow-lg border border-[#DCE6F0] overflow-hidden flex flex-col min-h-[calc(100vh-3rem)]">
        {/* Dual-Tone Top Accent Bar (Sahulat Green Left, Sahulat Blue Right) */}
        <BrandAccentBar />

        <div className="flex flex-1 min-h-0">
          {/* Mobile Sidebar Backdrop */}
          {mobileMenuOpen && (
            <div
              className="fixed inset-0 z-40 bg-[#14263A]/50 lg:hidden"
              onClick={() => setMobileMenuOpen(false)}
            />
          )}

          {/* Left Sidebar (#14263A Deep Navy Surface + Crisp White Brand Header) */}
          <aside
            className={`fixed inset-y-0 left-0 z-50 w-64 bg-[#14263A] text-white flex flex-col justify-between transition-transform duration-200 lg:static lg:translate-x-0 shrink-0 ${
              mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
            }`}
          >
            <div>
              {/* Crisp White Sahulat Brand Header */}
              <div className="bg-white px-5 py-4 flex items-center justify-between border-b border-[#DCE6F0]">
                <SahulatLogo showSubtitle />
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  className="lg:hidden p-1.5 rounded-lg text-[#475569] hover:text-[#14263A]"
                  aria-label="Close navigation menu"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* User Summary Card */}
              <div className="px-5 py-5 border-b border-white/10">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#2B6CB0] text-white font-display font-bold flex items-center justify-center shrink-0">
                    {user?.name?.charAt(0)?.toUpperCase() || 'S'}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-white truncate">{user?.name}</p>
                    <p className="text-xs text-[#94A3B8] truncate">
                      {roleLabel} · {user?.area}
                    </p>
                  </div>
                </div>

                {user?.role === 'provider' && (
                  <div className="mt-3 flex items-center gap-1.5 text-xs">
                    {isVerifiedProvider ? (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#EAF4EE] text-[#1E7A3E] font-semibold">
                        <BadgeCheck className="w-3.5 h-3.5 text-[#1E7A3E]" />
                        Verified Provider
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/10 text-[#DCE6F0] font-medium capitalize">
                        Status: {user?.providerProfile?.verificationStatus || 'unverified'}
                      </span>
                    )}
                  </div>
                )}
              </div>

              {/* Navigation Links */}
              <nav className="px-3 py-4 space-y-1" aria-label="Dashboard Navigation">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        onTabChange(item.id);
                        setMobileMenuOpen(false);
                      }}
                      className={`w-full flex items-center justify-between gap-3 px-4 py-2.5 rounded-xl text-sm font-medium transition-colors whitespace-nowrap ${
                        isActive
                          ? 'bg-[#1E7A3E] text-white font-semibold shadow-sm'
                          : 'text-[#DCE6F0] hover:bg-[#2E8B57]/20 hover:text-white'
                      }`}
                    >
                      <span className="flex items-center gap-3 min-w-0">
                        <Icon className="w-4 h-4 shrink-0" />
                        <span className="truncate">{item.label}</span>
                      </span>
                      {typeof item.badge === 'number' && item.badge > 0 && (
                        <span
                          className={`text-xs font-mono tabular-nums px-2 py-0.5 rounded-md ${
                            isActive
                              ? 'bg-white text-[#1E7A3E]'
                              : 'bg-[#2B6CB0] text-white'
                          }`}
                        >
                          {item.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </nav>
            </div>

            {/* Sidebar Footer */}
            <div className="p-4 border-t border-white/10 space-y-2">
              <Link
                to="/track/SH-2026-0001"
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-[#94A3B8] hover:text-white hover:bg-white/10 transition-colors whitespace-nowrap"
              >
                <Search className="w-3.5 h-3.5 shrink-0" />
                <span>Public Tracking Lookup</span>
              </Link>
              <button
                type="button"
                onClick={onLogout}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-[#DCE6F0] hover:bg-white/10 transition-colors whitespace-nowrap"
              >
                <LogOut className="w-3.5 h-3.5 shrink-0" />
                <span>Sign Out</span>
              </button>
            </div>
          </aside>

          {/* Main Content Workspace */}
          <div className="flex-1 flex flex-col min-w-0">
            {/* Top Header */}
            <header className="bg-white border-b border-[#DCE6F0] px-4 sm:px-8 py-4 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3 min-w-0">
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(true)}
                  className="lg:hidden p-2 rounded-xl border border-[#DCE6F0] text-[#14263A] hover:bg-[#F4F8FB]"
                  aria-label="Open navigation menu"
                >
                  <Menu className="w-5 h-5" />
                </button>
                <div className="min-w-0">
                  <h1 className="font-display text-lg sm:text-2xl font-bold text-[#14263A] truncate">
                    {sectionTitle}
                  </h1>
                  {sectionSubtitle && (
                    <p className="text-xs sm:text-sm text-[#475569] truncate">{sectionSubtitle}</p>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                {/* Customer Wallet Balance Pill */}
                {user?.role === 'customer' && (
                  <button
                    type="button"
                    onClick={() => onTabChange('wallet')}
                    className="hidden sm:inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#EAF4EE] border border-[#1E7A3E]/25 hover:border-[#1E7A3E] text-[#14263A] text-xs font-semibold transition-colors whitespace-nowrap"
                  >
                    <Wallet className="w-4 h-4 text-[#1E7A3E]" />
                    <span className="font-mono tabular-nums">
                      PKR {(user?.walletBalance ?? 0).toLocaleString()}
                    </span>
                  </button>
                )}

                {/* Live Notification Bell */}
                <div className="relative" ref={notifRef}>
                  <button
                    type="button"
                    onClick={() => setNotifOpen((prev) => !prev)}
                    className="relative p-2.5 rounded-xl bg-white border border-[#DCE6F0] text-[#14263A] hover:border-[#2B6CB0] transition-colors"
                    aria-label="Notifications"
                  >
                    <Bell className="w-4 h-4" />
                    {unreadCount > 0 && (
                      <span className="absolute -top-1.5 -right-1.5 min-w-5 h-5 px-1 rounded-full bg-[#2B6CB0] text-white text-[11px] font-mono font-semibold flex items-center justify-center tabular-nums">
                        {unreadCount > 99 ? '99+' : unreadCount}
                      </span>
                    )}
                  </button>

                  {notifOpen && (
                    <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-2xl shadow-2xl border border-[#DCE6F0] z-40 overflow-hidden">
                      <div className="px-4 py-3 bg-[#F4F8FB] border-b border-[#DCE6F0] flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-[#14263A]">
                          Notifications ({unreadCount} unread)
                        </span>
                        {unreadCount > 0 && (
                          <button
                            type="button"
                            onClick={onMarkAllRead}
                            className="inline-flex items-center gap-1 text-xs font-medium text-[#2B6CB0] hover:text-[#1D4ED8] transition-colors whitespace-nowrap"
                          >
                            <CheckCheck className="w-3.5 h-3.5" />
                            Mark All Read
                          </button>
                        )}
                      </div>
                      <div className="max-h-80 overflow-y-auto divide-y divide-[#F4F8FB]">
                        {notifications.length === 0 ? (
                          <p className="px-4 py-8 text-center text-xs text-[#475569]">
                            No notifications yet. Live updates will appear here.
                          </p>
                        ) : (
                          notifications.map((notif) => (
                            <div
                              key={notif._id}
                              className={`px-4 py-3 transition-colors ${
                                notif.isRead ? 'bg-white' : 'bg-[#EAF4EE]/60'
                              }`}
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0">
                                  <p className="text-xs font-semibold text-[#14263A]">
                                    {notif.title}
                                  </p>
                                  <p className="text-xs text-[#475569] mt-0.5 leading-relaxed">
                                    {notif.message}
                                  </p>
                                  <p className="text-[11px] text-[#64748B] mt-1 font-mono tabular-nums">
                                    {new Date(notif.createdAt).toLocaleString()}
                                  </p>
                                </div>
                                {!notif.isRead && (
                                  <button
                                    type="button"
                                    onClick={() => onMarkRead?.(notif._id)}
                                    className="text-[11px] font-medium text-[#1E7A3E] hover:underline whitespace-nowrap shrink-0"
                                  >
                                    Mark as Read
                                  </button>
                                )}
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* Header Logout CTA */}
                <button
                  type="button"
                  onClick={onLogout}
                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#14263A] text-white text-xs font-semibold hover:bg-[#2B6CB0] transition-colors whitespace-nowrap shrink-0"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Logout</span>
                </button>
              </div>
            </header>

            {/* Main Dashboard Scroll Area */}
            <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-y-auto bg-[#F4F8FB]">
              {children}
            </main>
          </div>
        </div>
      </div>
    </div>
  );
}
