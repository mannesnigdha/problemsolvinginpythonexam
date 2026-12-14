import {
  ArrowRight,
  Award,
  BookOpen,
  Calendar,
  Clock,
  Coins,
  Flame,
  Sparkles,
  Star,
  Users,
} from 'lucide-react';
import { useSkillSwap } from '../../context/SkillSwapContext';
import { SkillOffer, WorkspaceTab } from '../../types';
import {
  computePersonalizedRecommendations,
  getMentorAverageRating,
  getOfferAverageRating,
} from '../../utils/skillSwapEngine';
import { Avatar } from '../Avatar';

interface DashboardViewProps {
  onNavigate: (tab: WorkspaceTab) => void;
  onSelectOffer: (offer: SkillOffer) => void;
  onOpenVedha: (prompt?: string) => void;
}

const BADGE_NAMES: Record<string, string> = {
  top_mentor: 'Top Mentor',
  consistent_learner: 'Consistent Learner',
  knowledge_sharer: 'Knowledge Sharer',
  ten_sessions: '10 Sessions Completed',
};

export function DashboardView({
  onNavigate,
  onSelectOffer,
  onOpenVedha,
}: DashboardViewProps) {
  const { state, activeMember } = useSkillSwap();

  const upcomingSessions = state.bookings
    .filter((b) => b.learnerId === activeMember.id && b.status === 'upcoming')
    .sort((a, b) => new Date(a.startISO).getTime() - new Date(b.startISO).getTime());

  const recentTx = state.transactions
    .filter((t) => t.memberId === activeMember.id)
    .slice(0, 4);

  const recommendations = computePersonalizedRecommendations(
    activeMember,
    state.members,
    state.offers,
    state.bookings
  ).slice(0, 3);

  const mentorRating = getMentorAverageRating(activeMember.id, state.offers);

  const totalLearnedWeek = activeMember.weeklyActivity.reduce(
    (sum, d) => sum + d.learnedHrs,
    0
  );
  const totalTaughtWeek = activeMember.weeklyActivity.reduce(
    (sum, d) => sum + d.taughtHrs,
    0
  );
  const maxDayHours = Math.max(
    ...activeMember.weeklyActivity.map((d) => Math.max(d.learnedHrs, d.taughtHrs)),
    2.5
  );

  return (
    <div className="space-y-6">
      {/* Midnight Navy Liquid Glass Hero Banner */}
      <section className="liquid-glass-navy rounded-2xl p-6 sm:p-8 text-white">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="max-w-2xl">
            <div className="flex flex-wrap items-center gap-2 text-xs text-indigo-200 font-medium mb-2">
              <span>{activeMember.major}</span>
              <span aria-hidden="true">·</span>
              <span>{activeMember.year}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{activeMember.weeklyStreak}-week streak</span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
              Welcome back, {activeMember.name.split(' ')[0]}
            </h1>
            <p className="text-sm text-indigo-100/80 mt-2 leading-relaxed">
              Teach one hour, learn one hour. You currently hold{' '}
              <span className="font-mono tabular-nums font-semibold text-white">
                {activeMember.credits} time credits
              </span>{' '}
              and have{' '}
              <span className="font-mono tabular-nums font-semibold text-white">
                {upcomingSessions.length} upcoming
              </span>{' '}
              peer session{upcomingSessions.length === 1 ? '' : 's'}.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('discover')}
              className="px-4 py-2.5 rounded-xl bg-white text-slate-950 text-xs sm:text-sm font-semibold hover:bg-indigo-50 transition-colors whitespace-nowrap cursor-pointer"
            >
              Discover Skills
            </button>
            <button
              type="button"
              onClick={() => onNavigate('match')}
              className="liquid-glass px-4 py-2.5 rounded-xl text-white text-xs sm:text-sm font-medium hover:bg-white/10 transition-colors whitespace-nowrap cursor-pointer"
            >
              Find a Match
            </button>
            <button
              type="button"
              onClick={() => onNavigate('mentor')}
              className="liquid-glass px-4 py-2.5 rounded-xl text-white text-xs sm:text-sm font-medium hover:bg-white/10 transition-colors whitespace-nowrap cursor-pointer"
            >
              Teach a Skill
            </button>
          </div>
        </div>
      </section>

      {/* 4-Column Tabular KPI Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5">
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
            <span>Credit Balance</span>
            <Coins className="w-4 h-4 text-indigo-600" />
          </div>
          <p className="font-display text-2xl font-bold text-slate-900 mt-2 font-mono tabular-nums">
            {activeMember.credits}
          </p>
          <p className="text-xs text-slate-500 mt-1">10 starting · 1–5 per hour</p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-5">
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
            <span>Active Bookings</span>
            <Calendar className="w-4 h-4 text-violet-600" />
          </div>
          <p className="font-display text-2xl font-bold text-slate-900 mt-2 font-mono tabular-nums">
            {upcomingSessions.length} / 3
          </p>
          <p className="text-xs text-slate-500 mt-1">Max 3 active learner slots</p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-5">
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
            <span>Teaching Hours</span>
            <Clock className="w-4 h-4 text-indigo-600" />
          </div>
          <p className="font-display text-2xl font-bold text-slate-900 mt-2 font-mono tabular-nums">
            {activeMember.teachingHours} hrs
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {activeMember.completedSessionsCount} completed sessions
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-5">
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
            <span>Mentor Rating</span>
            <Star className="w-4 h-4 text-amber-500" />
          </div>
          <p className="font-display text-2xl font-bold text-slate-900 mt-2 font-mono tabular-nums">
            {mentorRating} ★
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {activeMember.badges.length} achievement badges
          </p>
        </div>
      </section>

      {/* Recommended for You (Feature 1) */}
      <section className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-indigo-600" />
              <span>Recommended for You</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Curated from your Skill DNA, recent bookings, and stated learning goals.
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              onOpenVedha(
                `Give me personalized skill recommendations based on my Skill DNA and suggest open slots.`
              )
            }
            className="text-xs font-semibold text-indigo-700 hover:text-indigo-900 flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <span>Ask Vedha for deeper roadmap</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {recommendations.map(({ offer, mentor, score, reason }) => {
            const avg = getOfferAverageRating(offer);
            return (
              <div
                key={offer.id}
                className="bg-white rounded-2xl border border-slate-200/80 p-5 flex flex-col justify-between hover:border-indigo-300 transition-colors"
              >
                <div>
                  <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
                    <span className="font-medium text-indigo-700">{offer.category}</span>
                    <span className="font-mono tabular-nums font-semibold text-violet-700">
                      {score}% fit
                    </span>
                  </div>
                  <h3 className="font-display font-semibold text-base text-slate-900 leading-snug">
                    {offer.title}
                  </h3>
                  <p className="text-xs text-slate-600 mt-2 leading-relaxed">{reason}</p>
                </div>

                <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 min-w-0">
                    <Avatar src={mentor.avatarUrl} name={mentor.name} size="xs" />
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-slate-900 truncate">
                        {mentor.name}
                      </p>
                      <p className="text-[11px] text-slate-500 font-mono tabular-nums">
                        {offer.creditCost} cr · {avg || 'New'}★
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onSelectOffer(offer)}
                    className="px-3.5 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 transition-colors shrink-0 cursor-pointer"
                  >
                    Book
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Main Split: Weekly Activity Chart + Upcoming Sessions */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Weekly Activity Chart */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <div>
              <h2 className="font-display text-base font-bold text-slate-900">
                Weekly Learning & Teaching Activity
              </h2>
              <p className="text-xs text-slate-500 mt-0.5 font-mono tabular-nums">
                {totalLearnedWeek.toFixed(1)}h learned · {totalTaughtWeek.toFixed(1)}h taught this week
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs text-slate-600">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-indigo-600 inline-block" />
                Learned
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-violet-400 inline-block" />
                Taught
              </span>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-3 items-end h-44 pt-4">
            {activeMember.weeklyActivity.map((item) => {
              const learnPct = Math.max(6, Math.round((item.learnedHrs / maxDayHours) * 100));
              const teachPct = Math.max(6, Math.round((item.taughtHrs / maxDayHours) * 100));
              return (
                <div key={item.day} className="flex flex-col items-center h-full justify-end">
                  <div className="w-full flex items-end justify-center gap-1.5 flex-1 pb-2">
                    <div
                      title={`Learned ${item.learnedHrs}h`}
                      style={{ height: `${learnPct}%` }}
                      className="w-3 sm:w-4 rounded-t-md bg-indigo-600 transition-all duration-300"
                    />
                    <div
                      title={`Taught ${item.taughtHrs}h`}
                      style={{ height: `${teachPct}%` }}
                      className="w-3 sm:w-4 rounded-t-md bg-violet-400 transition-all duration-300"
                    />
                  </div>
                  <span className="text-[11px] font-medium text-slate-500 font-mono">
                    {item.day}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Upcoming Sessions */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-base font-bold text-slate-900">
                Upcoming Sessions
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('sessions')}
                className="text-xs font-semibold text-indigo-700 hover:text-indigo-900 cursor-pointer"
              >
                Manage All
              </button>
            </div>

            {upcomingSessions.length === 0 ? (
              <div className="py-8 text-center">
                <BookOpen className="w-7 h-7 text-slate-300 mx-auto mb-2" />
                <p className="text-sm font-medium text-slate-700">No upcoming sessions</p>
                <p className="text-xs text-slate-500 mt-1">
                  Explore the skill marketplace to book your next peer session.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {upcomingSessions.map((b) => {
                  const mentor = state.members.find((m) => m.id === b.mentorId);
                  return (
                    <div
                      key={b.id}
                      className="p-3.5 rounded-xl bg-slate-50/90 border border-slate-200/70 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        {mentor && (
                          <Avatar src={mentor.avatarUrl} name={mentor.name} size="sm" />
                        )}
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-slate-900 truncate">
                            {b.skillTitle}
                          </p>
                          <p className="text-xs text-slate-500 truncate mt-0.5">
                            {mentor?.name} · {b.slotLabel}
                          </p>
                        </div>
                      </div>
                      <span className="text-xs font-mono tabular-nums font-semibold text-indigo-700 shrink-0">
                        {b.id}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>Learning Progress</span>
            <button
              type="button"
              onClick={() => onNavigate('dna')}
              className="font-semibold text-slate-800 hover:text-indigo-700 cursor-pointer"
            >
              Inspect Skill DNA →
            </button>
          </div>
        </div>
      </section>

      {/* Bottom Split: Recent Transactions & Badges */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-base font-bold text-slate-900">
              Recent Credit Activity
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('wallet')}
              className="text-xs font-semibold text-indigo-700 hover:text-indigo-900 cursor-pointer"
            >
              Open Wallet
            </button>
          </div>

          <div className="divide-y divide-slate-100">
            {recentTx.map((tx) => (
              <div
                key={tx.id}
                className="py-3 flex items-center justify-between gap-4 text-sm"
              >
                <div className="min-w-0">
                  <p className="font-medium text-slate-900 truncate">{tx.description}</p>
                  <p className="text-xs text-slate-500 mt-0.5 font-mono tabular-nums">
                    {new Date(tx.createdAtISO).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                    })}
                    {tx.bookingId ? ` · ${tx.bookingId}` : ''}
                  </p>
                </div>
                <span
                  className={`font-mono tabular-nums font-semibold shrink-0 ${
                    tx.amount >= 0 ? 'text-emerald-700' : 'text-slate-700'
                  }`}
                >
                  {tx.amount >= 0 ? `+${tx.amount}` : tx.amount} cr
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-base font-bold text-slate-900">
                Earned Achievements
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('leaderboard')}
                className="text-xs font-semibold text-indigo-700 hover:text-indigo-900 cursor-pointer"
              >
                Leaderboard
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {activeMember.badges.map((badgeId) => (
                <div
                  key={badgeId}
                  className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center gap-3"
                >
                  <div className="w-9 h-9 rounded-lg bg-indigo-600/10 text-indigo-700 flex items-center justify-center shrink-0">
                    <Award className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-900 truncate">
                      {BADGE_NAMES[badgeId] ?? badgeId}
                    </p>
                    <p className="text-[11px] text-slate-500">Unlocked</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
            <span className="flex items-center gap-1.5">
              <Flame className="w-4 h-4 text-amber-500" />
              <span>{activeMember.weeklyStreak}-week active streak</span>
            </span>
            <span className="flex items-center gap-1.5 font-mono tabular-nums">
              <Users className="w-3.5 h-3.5 text-indigo-600" />
              <span>{state.members.length} peer mentors</span>
            </span>
          </div>
        </div>
      </section>
    </div>
  );
}
