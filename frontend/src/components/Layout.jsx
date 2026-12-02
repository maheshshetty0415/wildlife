import React, { useEffect, useRef, useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  ChevronDown,
  Menu,
  PawPrint,
  Search,
  User,
  X,
} from 'lucide-react';
import NotificationCenter from './NotificationCenter';

const ALL_NAV_LINKS = [
  { to: '/', label: 'Dashboard' },
  { to: '/wildlife', label: 'Wildlife Data' },
  { to: '/species', label: 'Species Analysis' },
  { to: '/migration', label: 'Migration Patterns' },
  { to: '/geographic', label: 'Geographic Analysis' },
  { to: '/patterns', label: 'Pattern Discovery' },
  { to: '/data-management', label: 'Data Management' },
  { to: '/hbase', label: 'HBase Explorer' },
  { to: '/reports', label: 'Reports' },
  { to: '/about', label: 'About Project' },
];

const ANALYTICS_GROUP = [
  { to: '/species', label: 'Species Analysis' },
  { to: '/migration', label: 'Migration Patterns' },
  { to: '/geographic', label: 'Geographic Analysis' },
  { to: '/patterns', label: 'Pattern Discovery' },
];

const PLATFORM_GROUP = [
  { to: '/data-management', label: 'Data Management' },
  { to: '/hbase', label: 'HBase Explorer' },
];

export default function Layout({ children, systemStatus, onRefreshStatus }) {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openDropdown, setOpenDropdown] = useState(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [notifOpen, setNotifOpen] = useState(false);

  const navRef = useRef(null);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setOpenDropdown(null);
    setMobileOpen(false);
    setNotifOpen(false);
    if (location.hash) {
      const targetId = location.hash.slice(1);
      window.setTimeout(() => {
        document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 120);
    } else {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
    if (onRefreshStatus) onRefreshStatus();
  }, [location.pathname, location.hash, location.search]);

  useEffect(() => {
    const handleOutside = (e) => {
      if (navRef.current && !navRef.current.contains(e.target)) {
        setOpenDropdown(null);
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const q = searchQuery.trim();
    setSearchOpen(false);
    navigate(q ? `/wildlife?search=${encodeURIComponent(q)}` : '/wildlife');
  };

  const activeMode = systemStatus?.active_mode || 'demo';
  const hbaseConnected = Boolean(systemStatus?.hbase_verified);

  const isGroupActive = (group) => group.some((item) => item.to === location.pathname);

  const renderStatusPill = (forceLightBg = false) => {
    const useLight = scrolled || forceLightBg;
    if (activeMode === 'hbase' && hbaseConnected) {
      return (
        <button
          onClick={() => navigate('/hbase')}
          className={`inline-flex shrink-0 whitespace-nowrap items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
            useLight
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
              : 'border-emerald-400/40 bg-emerald-500/20 text-emerald-100 backdrop-blur-sm hover:bg-emerald-500/30'
          }`}
          title="Verified Apache HBase Thrift Connection"
        >
          <span className="h-2 w-2 rounded-full bg-emerald-400" />
          <span>HBase Mode (Live)</span>
        </button>
      );
    }
    if (activeMode === 'hbase' && !hbaseConnected) {
      return (
        <button
          onClick={() => navigate('/hbase')}
          className={`inline-flex shrink-0 whitespace-nowrap items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
            useLight
              ? 'border-orange-200 bg-orange-50 text-orange-800 hover:bg-orange-100'
              : 'border-orange-300/60 bg-orange-500/25 text-orange-100 hover:bg-orange-500/35'
          }`}
          title="HBase Mode selected but Thrift server is unreachable"
        >
          <span className="h-2 w-2 rounded-full bg-orange-400" />
          <span>HBase Disconnected</span>
        </button>
      );
    }
    return (
      <button
        onClick={() => navigate('/hbase')}
        className={`inline-flex shrink-0 whitespace-nowrap items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
          useLight
            ? 'border-yellow-300 bg-[#FEF9C3] text-[#1F2937] hover:bg-[#FACC15]/50'
            : 'border-[#FACC15]/50 bg-[#FACC15]/20 text-[#FEF9C3] backdrop-blur-sm hover:bg-[#FACC15]/30'
        }`}
        title="Running on synthetic demonstration dataset"
      >
        <span className="h-2 w-2 rounded-full bg-[#FACC15]" />
        <span>Demo Mode</span>
      </button>
    );
  };

  const navLinkCls = (isActive) =>
    `whitespace-nowrap px-2.5 py-1.5 rounded-lg text-xs font-semibold tracking-wide transition-colors ${
      scrolled
        ? isActive
          ? 'bg-[#FEF9C3] text-[#1F2937] ring-1 ring-[#FACC15]'
          : 'text-[#6B7280] hover:bg-[#FFFBEB] hover:text-[#1F2937]'
        : isActive
        ? 'bg-[#FACC15] text-[#1F2937]'
        : 'text-gray-200 hover:bg-white/10 hover:text-white'
    }`;

  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#1F2937]">
      {/* Minimal Top Editorial Navigation Bar */}
      <header
        ref={navRef}
        className={`no-print fixed inset-x-0 top-0 z-40 transition-all duration-300 ${
          scrolled
            ? 'border-b border-gray-200/90 bg-[#FFFFFF]/95 text-[#1F2937] shadow-sm backdrop-blur-md'
            : 'border-b border-white/10 bg-[#14171C]/70 text-white backdrop-blur-md'
        }`}
      >
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          {/* Logo */}
          <NavLink to="/" className="flex shrink-0 items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FACC15] shadow-sm">
              <PawPrint className="h-4.5 w-4.5 text-[#1F2937]" />
            </div>
            <div className="leading-tight">
              <span
                className={`block text-sm font-extrabold tracking-tight ${
                  scrolled ? 'text-[#1F2937]' : 'text-white'
                }`}
              >
                Wildlife Analytics
              </span>
              <span
                className={`block text-[10px] font-medium ${
                  scrolled ? 'text-[#6B7280]' : 'text-gray-300'
                }`}
              >
                Apache HBase Conservation
              </span>
            </div>
          </NavLink>

          {/* Desktop Navigation (organized cleanly across all 10 routes) */}
          <nav className="hidden items-center gap-1 lg:flex" aria-label="Primary Navigation">
            <NavLink to="/" end className={({ isActive }) => navLinkCls(isActive)}>
              Dashboard
            </NavLink>
            <NavLink to="/wildlife" className={({ isActive }) => navLinkCls(isActive)}>
              Wildlife Data
            </NavLink>

            {/* Analytics Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setOpenDropdown((p) => (p === 'analytics' ? null : 'analytics'))}
                className={`inline-flex items-center gap-1 ${navLinkCls(isGroupActive(ANALYTICS_GROUP))}`}
              >
                <span>Analytics</span>
                <ChevronDown className="h-3.5 w-3.5" />
              </button>
              {openDropdown === 'analytics' && (
                <div className="absolute left-0 mt-2 w-52 rounded-xl border border-gray-200 bg-[#FFFFFF] p-1.5 text-[#1F2937] shadow-xl">
                  {ANALYTICS_GROUP.map((item) => (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      onClick={() => setOpenDropdown(null)}
                      className={({ isActive }) =>
                        `block rounded-lg px-3 py-2 text-xs font-medium transition-colors ${
                          isActive
                            ? 'bg-[#FEF9C3] font-bold text-[#1F2937]'
                            : 'text-[#6B7280] hover:bg-[#FFFBEB] hover:text-[#1F2937]'
                        }`
                      }
                    >
                      {item.label}
                    </NavLink>
                  ))}
                </div>
              )}
            </div>

            {/* Data & HBase Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setOpenDropdown((p) => (p === 'platform' ? null : 'platform'))}
                className={`inline-flex items-center gap-1 ${navLinkCls(isGroupActive(PLATFORM_GROUP))}`}
              >
                <span>Data &amp; HBase</span>
                <ChevronDown className="h-3.5 w-3.5" />
              </button>
              {openDropdown === 'platform' && (
                <div className="absolute left-0 mt-2 w-48 rounded-xl border border-gray-200 bg-[#FFFFFF] p-1.5 text-[#1F2937] shadow-xl">
                  {PLATFORM_GROUP.map((item) => (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      onClick={() => setOpenDropdown(null)}
                      className={({ isActive }) =>
                        `block rounded-lg px-3 py-2 text-xs font-medium transition-colors ${
                          isActive
                            ? 'bg-[#FEF9C3] font-bold text-[#1F2937]'
                            : 'text-[#6B7280] hover:bg-[#FFFBEB] hover:text-[#1F2937]'
                        }`
                      }
                    >
                      {item.label}
                    </NavLink>
                  ))}
                </div>
              )}
            </div>

            <NavLink to="/reports" className={({ isActive }) => navLinkCls(isActive)}>
              Reports
            </NavLink>
            <NavLink to="/about" className={({ isActive }) => navLinkCls(isActive)}>
              About Project
            </NavLink>
          </nav>

          {/* Right Controls: Search, HBase Status, Notifications, Admin, Mobile Menu */}
          <div className="flex items-center gap-2 sm:gap-2.5">
            <div className="hidden sm:block">{renderStatusPill()}</div>

            {/* Compact Search Toggle */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setSearchOpen((p) => !p)}
                aria-label="Search observations"
                className={`rounded-lg border p-2 transition-colors ${
                  scrolled
                    ? 'border-gray-200 bg-white text-[#6B7280] hover:bg-[#FFFBEB] hover:text-[#1F2937]'
                    : 'border-white/20 bg-white/10 text-white hover:bg-white/20'
                }`}
              >
                <Search className="h-4 w-4" />
              </button>
              {searchOpen && (
                <form
                  onSubmit={handleSearchSubmit}
                  className="absolute right-0 mt-2 flex w-72 items-center gap-2 rounded-xl border border-gray-200 bg-white p-2 shadow-xl"
                >
                  <input
                    type="text"
                    autoFocus
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search species, region, ID..."
                    className="w-full rounded-lg border border-gray-200 px-3 py-1.5 text-xs text-[#1F2937] focus:border-[#FACC15] focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="shrink-0 rounded-lg bg-[#FACC15] px-3 py-1.5 text-xs font-bold text-[#1F2937] hover:bg-[#EAB308]"
                  >
                    Go
                  </button>
                </form>
              )}
            </div>

            {/* Notification Bell & Center */}
            <NotificationCenter
              scrolled={scrolled}
              open={notifOpen}
              onToggle={() => {
                setOpenDropdown(null);
                setSearchOpen(false);
                setNotifOpen((prev) => !prev);
              }}
              onClose={() => setNotifOpen(false)}
              activeMode={activeMode}
            />

            {/* Admin Badge */}
            <div
              className={`hidden items-center gap-2 border-l pl-2.5 2xl:flex ${
                scrolled ? 'border-gray-200' : 'border-white/20'
              }`}
            >
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#FEF9C3] ring-1 ring-[#FACC15]">
                <User className="h-4 w-4 text-amber-800" />
              </div>
              <div className="whitespace-nowrap leading-tight">
                <p className={`text-[11px] font-bold ${scrolled ? 'text-[#1F2937]' : 'text-white'}`}>
                  Project Admin
                </p>
                <p className={`text-[10px] ${scrolled ? 'text-[#6B7280]' : 'text-gray-300'}`}>
                  Academic Administrator
                </p>
              </div>
            </div>

            {/* Mobile Menu Button */}
            <button
              type="button"
              onClick={() => setMobileOpen((p) => !p)}
              aria-label="Open navigation"
              className={`rounded-lg border p-2 lg:hidden ${
                scrolled
                  ? 'border-gray-200 bg-white text-[#1F2937]'
                  : 'border-white/20 bg-white/10 text-white'
              }`}
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Full 10-Route Drawer */}
        {mobileOpen && (
          <div className="border-t border-gray-200 bg-[#FFFFFF] px-4 py-4 text-[#1F2937] shadow-xl lg:hidden">
            <div className="mb-3 flex items-center justify-between">
              {renderStatusPill(true)}
              <button
                onClick={onRefreshStatus}
                className="rounded-lg border border-gray-200 px-2.5 py-1 text-[11px] font-semibold text-[#1F2937] hover:bg-[#FFFBEB]"
              >
                Verify HBase
              </button>
            </div>
            <div className="grid grid-cols-1 gap-1 sm:grid-cols-2">
              {ALL_NAV_LINKS.map((link) => (
                <NavLink
                  key={link.to}
                  to={link.to}
                  end={link.to === '/'}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `rounded-xl px-3 py-2 text-xs font-semibold ${
                      isActive
                        ? 'bg-[#FEF9C3] text-[#1F2937] ring-1 ring-[#FACC15]'
                        : 'text-[#6B7280] hover:bg-[#FFFBEB] hover:text-[#1F2937]'
                    }`
                  }
                >
                  {link.label}
                </NavLink>
              ))}
            </div>
          </div>
        )}
      </header>

      {/* Full-bleed Page Body */}
      <main className="w-full">
        <div key={location.pathname} className="animate-page-enter">
          {children}
        </div>
      </main>
    </div>
  );
}
