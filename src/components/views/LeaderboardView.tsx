import { Award, Flame, Star, Trophy } from 'lucide-react';
import { useSkillSwap } from '../../context/SkillSwapContext';
import { getMentorAverageRating } from '../../utils/skillSwapEngine';
import { Avatar } from '../Avatar';

interface LeaderboardViewProps {
  onInspectDna: (memberId: string) => void;
}

const BADGE_CARDS = [
  {
    id: 'top_mentor',
    title: 'Top Mentor',
    criteria: 'Maintain 4.8★+ average mentor rating across completed sessions',
  },
  {
    id: 'consistent_learner',
    title: 'Consistent Learner',
    criteria: 'Keep a 4+ week continuous peer learning streak',
  },
  {
    id: 'knowledge_sharer',
    title: 'Knowledge Sharer',
    criteria: 'Publish offers or matches across multiple skill domains',
  },
  {
    id: 'ten_sessions',
    title: '10 Sessions Completed',
    criteria: 'Complete 10+ combined teaching and learning sessions',
  },
] as const;

export function LeaderboardView({ onInspectDna }: LeaderboardViewProps) {
  const { state, activeMember } = useSkillSwap();

  const ranked = [...state.members]
    .map((member) => {
      const rating = getMentorAverageRating(member.id, state.offers);
      const score = Math.round(
        member.teachingHours * 12 +
          member.completedSessionsCount * 10 +
          member.weeklyStreak * 8 +
          rating * 10
      );
      return { member, rating, score };
    })
    .sort((a, b) => b.score - a.score);

  const myRank = ranked.findIndex((r) => r.member.id === activeMember.id) + 1;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900">
          Monthly Leaderboard & Achievements
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Recognizing consistent peer mentors and active learners across the SkillSwap campus ecosystem.
        </p>
      </div>

      {/* Active Member Standing Banner */}
      <section className="liquid-glass-navy rounded-2xl p-6 text-white">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-white/10 border border-white/15 flex items-center justify-center font-display text-xl font-extrabold font-mono">
              #{myRank}
            </div>
            <div>
              <p className="text-xs text-indigo-200 font-medium">
                Your Current Monthly Standing
              </p>
              <h2 className="font-display text-xl font-bold mt-0.5">
                {activeMember.name}
              </h2>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-xs">
            <div>
              <p className="text-indigo-200">Weekly Streak</p>
              <p className="font-display text-lg font-bold font-mono tabular-nums flex items-center gap-1 mt-0.5">
                <Flame className="w-4 h-4 text-amber-400" />
                <span>{activeMember.weeklyStreak} weeks</span>
              </p>
            </div>
            <div>
              <p className="text-indigo-200">Teaching Hours</p>
              <p className="font-display text-lg font-bold font-mono tabular-nums mt-0.5">
                {activeMember.teachingHours} hrs
              </p>
            </div>
            <div>
              <p className="text-indigo-200">Completed Sessions</p>
              <p className="font-display text-lg font-bold font-mono tabular-nums mt-0.5">
                {activeMember.completedSessionsCount}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 4 Signature Achievement Badges */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {BADGE_CARDS.map((badge) => {
          const unlocked = activeMember.badges.includes(badge.id);
          return (
            <div
              key={badge.id}
              className={`rounded-2xl border p-5 transition-colors ${
                unlocked
                  ? 'bg-white border-indigo-200'
                  : 'bg-white/60 border-slate-200/70 opacity-75'
              }`}
            >
              <div className="flex items-center justify-between mb-3">
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                    unlocked
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-100 text-slate-400'
                  }`}
                >
                  <Award className="w-4 h-4" />
                </div>
                <span
                  className={`text-[11px] font-semibold ${
                    unlocked ? 'text-emerald-700' : 'text-slate-400'
                  }`}
                >
                  {unlocked ? 'Earned' : 'Locked'}
                </span>
              </div>
              <h3 className="font-display font-bold text-sm text-slate-900">
                {badge.title}
              </h3>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                {badge.criteria}
              </p>
            </div>
          );
        })}
      </section>

      {/* Editorial Leaderboard Table */}
      <section className="bg-white rounded-2xl border border-slate-200/85 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <h2 className="font-display text-base font-bold text-slate-900 flex items-center gap-2">
            <Trophy className="w-4 h-4 text-indigo-600" />
            <span>Monthly Campus Rankings</span>
          </h2>
          <span className="text-xs text-slate-500">
            Click any student to inspect Skill DNA
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 text-[11px] font-semibold text-slate-500 bg-slate-50/70">
                <th className="py-3 px-5">Rank</th>
                <th className="py-3 px-4">Student</th>
                <th className="py-3 px-4 text-right">Teaching Hours</th>
                <th className="py-3 px-4 text-right">Completed</th>
                <th className="py-3 px-4 text-right">Streak</th>
                <th className="py-3 px-4 text-right">Rating</th>
                <th className="py-3 px-5 text-right">Badges</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {ranked.map(({ member, rating }, idx) => {
                const isSelf = member.id === activeMember.id;
                return (
                  <tr
                    key={member.id}
                    onClick={() => onInspectDna(member.id)}
                    className={`cursor-pointer transition-colors ${
                      isSelf ? 'bg-indigo-50/60 hover:bg-indigo-50' : 'hover:bg-slate-50'
                    }`}
                  >
                    <td className="py-3.5 px-5 font-display font-bold font-mono tabular-nums text-slate-900">
                      0{idx + 1}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        <Avatar src={member.avatarUrl} name={member.name} size="sm" />
                        <div>
                          <p className="font-semibold text-slate-900">
                            {member.name}
                            {isSelf ? ' (You)' : ''}
                          </p>
                          <p className="text-[11px] text-slate-500">{member.major}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums font-semibold text-slate-800">
                      {member.teachingHours} hrs
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-700">
                      {member.completedSessionsCount}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-700">
                      {member.weeklyStreak}w
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums font-semibold text-slate-900">
                      <span className="inline-flex items-center gap-1">
                        <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                        {rating}
                      </span>
                    </td>
                    <td className="py-3.5 px-5 text-right font-mono tabular-nums text-indigo-700 font-semibold">
                      {member.badges.length}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
