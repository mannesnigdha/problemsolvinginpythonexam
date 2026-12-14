import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowLeftRight,
  CalendarCheck,
  ChevronDown,
  Coins,
  Compass,
  Dna,
  GraduationCap,
  Infinity as InfinityIcon,
  LayoutDashboard,
  Menu,
  RotateCcw,
  Sparkles,
  Trophy,
  Wallet,
  X,
} from 'lucide-react';
import { useSkillSwap } from '../context/SkillSwapContext';
import { SkillOffer, WorkspaceTab } from '../types';
import { Avatar } from './Avatar';
import { BookingModal } from './BookingModal';
import { ToastBanner, ToastNotice } from './ToastBanner';
import { VedhaDrawer } from './VedhaDrawer';
import { CreditWalletView } from './views/CreditWalletView';
import { DashboardView } from './views/DashboardView';
import { DiscoverSkillsView } from './views/DiscoverSkillsView';
import { FindMatchView } from './views/FindMatchView';
import { LeaderboardView } from './views/LeaderboardView';
import { MentorDeskView } from './views/MentorDeskView';
import { MySessionsView } from './views/MySessionsView';
import { SkillDnaView } from './views/SkillDnaView';

interface WorkspaceShellProps {
  activeTab: WorkspaceTab;
  onTabChange: (tab: WorkspaceTab) => void;
  onBackToLanding: () => void;
  vedhaOpen: boolean;
  setVedhaOpen: (open: boolean) => void;
  vedhaPrompt?: string;
  setVedhaPrompt: (p?: string) => void;
}

const NAV_ITEMS: Array<{
  id: WorkspaceTab;
  label: string;
  icon: typeof LayoutDashboard;
}> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'discover', label: 'Discover Skills', icon: Compass },
  { id: 'match', label: 'Find My Match', icon: ArrowLeftRight },
  { id: 'dna', label: 'My Skill DNA', icon: Dna },
  { id: 'wallet', label: 'Credit Wallet', icon: Wallet },
  { id: 'sessions', label: 'My Sessions', icon: CalendarCheck },
  { id: 'mentor', label: 'Mentor Desk', icon: GraduationCap },
  { id: 'leaderboard', label: 'Leaderboard', icon: Trophy },
];

export function WorkspaceShell({
  activeTab,
  onTabChange,
  onBackToLanding,
  vedhaOpen,
  setVedhaOpen,
  vedhaPrompt,
  setVedhaPrompt,
}: WorkspaceShellProps) {
  const { state, activeMember, switchMember, resetDemo } = useSkillSwap();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [selectedOffer, setSelectedOffer] = useState<SkillOffer | null>(null);
  const [dnaInspectId, setDnaInspectId] = useState<string | undefined>(undefined);
  const [toast, setToast] = useState<ToastNotice | null>(null);

  const notify = (
    type: 'success' | 'error' | 'info',
    title: string,
    detail?: string
  ) => {
    const id = `${Date.now()}`;
    setToast({ id, type, title, detail });
    setTimeout(() => {
      setToast((curr) => (curr?.id === id ? null : curr));
    }, 5200);
  };

  const handleOpenVedha = (prompt?: string) => {
    setVedhaPrompt(prompt);
    setVedhaOpen(true);
  };

  const handleResetDemo = () => {
    resetDemo();
    setDnaInspectId(undefined);
    notify(
      'info',
      'Demo data reset to initial state',
      'All member credits, sample bookings, and slots have been restored.'
    );
  };

  const activeNavItem = NAV_ITEMS.find((n) => n.id === activeTab)!;

  return (
    <div className="min-h-screen flex bg-[#F4F5FB] text-slate-900">
      {/* Persistent Midnight Navy Desktop Sidebar */}
      <aside className="hidden lg:flex w-[264px] shrink-0 flex-col justify-between bg-[#0B1026] text-white border-r border-indigo-950/60 sticky top-0 h-screen">
        <div className="p-5 space-y-6 overflow-y-auto">
          {/* Brand */}
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={onBackToLanding}
              className="flex items-center gap-2.5 font-display font-bold text-lg tracking-tight text-white cursor-pointer"
            >
              <InfinityIcon size={22} strokeWidth={1.7} className="text-indigo-400" />
              <span>SkillSwap</span>
            </button>
          </div>

          {/* Active Member & Credit Balance Card */}
          <div className="liquid-glass rounded-2xl p-3.5 space-y-3">
            <div className="flex items-center gap-2.5">
              <Avatar
                src={activeMember.avatarUrl}
                name={activeMember.name}
                size="sm"
              />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-white truncate">
                  {activeMember.name}
                </p>
                <p className="text-[11px] text-indigo-200/80 truncate">
                  {activeMember.handle}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2.5 border-t border-white/10 text-xs">
              <span className="text-indigo-200/80">Credit Balance</span>
              <span className="font-mono tabular-nums font-bold text-white flex items-center gap-1">
                <Coins className="w-3.5 h-3.5 text-indigo-300" />
                {activeMember.credits}
              </span>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="space-y-1" aria-label="Workspace Navigation">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    if (item.id === 'dna') setDnaInspectId(undefined);
                    onTabChange(item.id);
                  }}
                  className={`relative w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                    isActive
                      ? 'text-white'
                      : 'text-indigo-100/65 hover:text-white hover:bg-white/5'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="sidebar-active-pill"
                      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                      className="absolute inset-0 rounded-xl bg-gradient-to-r from-indigo-600/90 to-violet-600/85 shadow-md"
                    />
                  )}
                  <Icon className="w-4 h-4 relative z-10 shrink-0" />
                  <span className="relative z-10 whitespace-nowrap">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Actions */}
        <div className="p-4 border-t border-white/10 space-y-2">
          <button
            type="button"
            onClick={() => handleOpenVedha()}
            className="w-full liquid-glass py-2.5 px-3.5 rounded-xl text-xs font-semibold text-white flex items-center justify-center gap-2 hover:bg-white/10 transition-colors cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 text-indigo-300" />
            <span>Ask Vedha Advisor</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onBackToLanding}
              className="flex-1 py-2 px-2.5 rounded-xl text-[11px] font-medium text-indigo-200/80 hover:text-white hover:bg-white/5 flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3 h-3" />
              <span>Landing</span>
            </button>
            <button
              type="button"
              onClick={handleResetDemo}
              className="flex-1 py-2 px-2.5 rounded-xl text-[11px] font-medium text-indigo-200/80 hover:text-white hover:bg-white/5 flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset Demo</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Frosted Liquid-Glass Top Bar */}
        <header className="sticky top-0 z-30 liquid-glass-surface border-b border-slate-200/75 px-4 sm:px-8 py-3.5">
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileNavOpen(true)}
                aria-label="Open navigation drawer"
                className="lg:hidden p-2 rounded-xl bg-white border border-slate-200 text-slate-700 cursor-pointer"
              >
                <Menu className="w-4 h-4" />
              </button>

              <div className="min-w-0">
                <p className="text-[11px] text-slate-500 font-medium hidden sm:block">
                  SkillSwap Workspace / {activeNavItem.label}
                </p>
                <p className="font-display font-bold text-sm sm:hidden text-slate-900 truncate">
                  {activeNavItem.label}
                </p>
              </div>
            </div>

            {/* Demo Member Switcher + Balance + Vedha Trigger */}
            <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
              <div className="relative flex items-center">
                <label htmlFor="member-switcher" className="sr-only">
                  Switch Demo Member
                </label>
                <select
                  id="member-switcher"
                  value={activeMember.id}
                  onChange={(e) => {
                    switchMember(e.target.value);
                    const next = state.members.find((m) => m.id === e.target.value);
                    if (next) {
                      notify(
                        'info',
                        `Switched demo account to ${next.name}`,
                        `Available balance: ${next.credits} time credits`
                      );
                    }
                  }}
                  className="appearance-none pl-3 pr-8 py-2 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-800 hover:border-indigo-300 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 cursor-pointer"
                >
                  {state.members.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} ({m.credits} cr)
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-slate-500 absolute right-2.5 pointer-events-none" />
              </div>

              <div className="hidden sm:flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#0B1026] text-white text-xs font-mono tabular-nums font-bold">
                <Coins className="w-3.5 h-3.5 text-indigo-300" />
                <span>{activeMember.credits}</span>
              </div>

              <button
                type="button"
                onClick={() => handleOpenVedha()}
                className="px-3.5 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Vedha AI</span>
              </button>
            </div>
          </div>
        </header>

        {/* Smooth Page Transition Viewport */}
        <main className="flex-1 px-4 sm:px-8 py-6 sm:py-8 max-w-7xl w-full mx-auto">
          <AnimatePresence mode="wait">
            <motion.div
              key={`${activeTab}-${activeMember.id}`}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            >
              {activeTab === 'dashboard' && (
                <DashboardView
                  onNavigate={onTabChange}
                  onSelectOffer={setSelectedOffer}
                  onOpenVedha={handleOpenVedha}
                />
              )}
              {activeTab === 'discover' && (
                <DiscoverSkillsView
                  onSelectOffer={setSelectedOffer}
                  onOpenVedha={handleOpenVedha}
                />
              )}
              {activeTab === 'match' && (
                <FindMatchView
                  onNotify={notify}
                  onSelectOffer={setSelectedOffer}
                />
              )}
              {activeTab === 'dna' && (
                <SkillDnaView initialMemberId={dnaInspectId} />
              )}
              {activeTab === 'wallet' && <CreditWalletView />}
              {activeTab === 'sessions' && <MySessionsView onNotify={notify} />}
              {activeTab === 'mentor' && <MentorDeskView onNotify={notify} />}
              {activeTab === 'leaderboard' && (
                <LeaderboardView
                  onInspectDna={(id) => {
                    setDnaInspectId(id);
                    onTabChange('dna');
                  }}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      {/* Mobile Sidebar Drawer */}
      <AnimatePresence>
        {mobileNavOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileNavOpen(false)}
              className="fixed inset-0 bg-[#070B1E]/60 backdrop-blur-xs"
            />
            <motion.div
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="relative z-10 w-72 bg-[#0B1026] text-white h-full p-5 flex flex-col justify-between"
            >
              <div className="space-y-5 overflow-y-auto">
                <div className="flex items-center justify-between">
                  <span className="font-display font-bold text-lg flex items-center gap-2">
                    <InfinityIcon size={20} className="text-indigo-400" />
                    <span>SkillSwap</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setMobileNavOpen(false)}
                    aria-label="Close navigation menu"
                    className="p-1.5 rounded-lg text-white/75 hover:bg-white/10"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <nav className="space-y-1">
                  {NAV_ITEMS.map((item) => {
                    const Icon = item.icon;
                    const isActive = activeTab === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          if (item.id === 'dna') setDnaInspectId(undefined);
                          onTabChange(item.id);
                          setMobileNavOpen(false);
                        }}
                        className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium ${
                          isActive
                            ? 'bg-indigo-600 text-white'
                            : 'text-indigo-100/75 hover:bg-white/5'
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </nav>
              </div>

              <div className="pt-4 border-t border-white/10 flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setMobileNavOpen(false);
                    onBackToLanding();
                  }}
                  className="flex-1 py-2 rounded-xl bg-white/10 text-xs font-medium"
                >
                  Landing Page
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileNavOpen(false);
                    handleResetDemo();
                  }}
                  className="flex-1 py-2 rounded-xl bg-white/10 text-xs font-medium"
                >
                  Reset Demo
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Multi-step Booking Modal */}
      <BookingModal
        offer={selectedOffer}
        onClose={() => setSelectedOffer(null)}
        onBooked={(_id, message) => notify('success', 'Session Booked', message)}
      />

      {/* Vedha AI Drawer */}
      <VedhaDrawer
        open={vedhaOpen}
        initialPrompt={vedhaPrompt}
        onClose={() => setVedhaOpen(false)}
        onSelectOffer={setSelectedOffer}
        onNavigateTab={onTabChange}
      />

      <ToastBanner toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
