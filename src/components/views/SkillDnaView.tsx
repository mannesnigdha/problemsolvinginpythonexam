import { useState } from 'react';
import { Award, BookOpen, CheckCircle2, Flame, Star, Target } from 'lucide-react';
import { useSkillSwap } from '../../context/SkillSwapContext';
import { SkillCategory } from '../../types';
import { getMentorAverageRating } from '../../utils/skillSwapEngine';
import { Avatar } from '../Avatar';

const CATEGORIES: SkillCategory[] = [
  'Engineering',
  'AI & Data',
  'Design & UX',
  'Product & Growth',
  'Career & Prep',
  'Math & Science',
];

const BADGE_INFO: Record<string, { title: string; subtitle: string }> = {
  top_mentor: { title: 'Top Mentor', subtitle: 'Consistently rated 4.8★+' },
  consistent_learner: { title: 'Consistent Learner', subtitle: '4+ week active learning streak' },
  knowledge_sharer: { title: 'Knowledge Sharer', subtitle: 'Mentors across multiple skills' },
  ten_sessions: { title: '10 Sessions Completed', subtitle: 'Crossed 10 peer sessions' },
};

export function SkillDnaView({ initialMemberId }: { initialMemberId?: string }) {
  const { state, activeMember } = useSkillSwap();
  const [selectedId, setSelectedId] = useState<string>(initialMemberId || activeMember.id);

  const member = state.members.find((m) => m.id === selectedId) ?? activeMember;
  const avgRating = getMentorAverageRating(member.id, state.offers);

  // Compute category scores (0 - 100) for hexagonal SVG radar
  const categoryScores = CATEGORIES.map((cat) => {
    const taught = member.skillsTaught.filter((s) => s.category === cat);
    const learning = member.skillsLearning.filter((s) => s.category === cat);
    const bestTaught = taught.reduce((m, s) => Math.max(m, s.proficiency), 0);
    const bestLearning = learning.reduce((m, s) => Math.max(m, s.proficiency), 0);
    const val = Math.max(24, bestTaught, bestLearning);
    return { cat, val };
  });

  const cx = 140;
  const cy = 130;
  const maxR = 88;
  const radarPoints = categoryScores
    .map((item, idx) => {
      const angle = (Math.PI * 2 * idx) / CATEGORIES.length - Math.PI / 2;
      const r = (item.val / 100) * maxR;
      return `${cx + r * Math.cos(angle)},${cy + r * Math.sin(angle)}`;
    })
    .join(' ');

  return (
    <div className="space-y-6">
      {/* Top Header + Peer Profile Inspector Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            My Skill DNA
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Personal learning identity, teaching strengths, proficiency spectrum, and milestone badges.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="dna-member-select" className="text-xs font-medium text-slate-500">
            Inspect Profile:
          </label>
          <select
            id="dna-member-select"
            value={member.id}
            onChange={(e) => setSelectedId(e.target.value)}
            className="px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
          >
            {state.members.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name} {m.id === activeMember.id ? '(You)' : ''}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Hero Identity Card */}
      <section className="liquid-glass-navy rounded-2xl p-6 sm:p-7 text-white">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-start sm:items-center gap-4">
            <Avatar src={member.avatarUrl} name={member.name} size="xl" />
            <div>
              <p className="text-xs text-indigo-200 font-mono">
                {member.handle} · {member.year}
              </p>
              <h2 className="font-display text-2xl font-bold mt-0.5">{member.name}</h2>
              <p className="text-xs sm:text-sm text-indigo-100/80 mt-1 max-w-xl leading-relaxed">
                {member.bio}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4 sm:gap-6 shrink-0 pt-4 md:pt-0 border-t md:border-t-0 border-white/15">
            <div>
              <p className="text-xs text-indigo-200">Teaching</p>
              <p className="font-display text-xl font-bold font-mono tabular-nums mt-0.5">
                {member.teachingHours}h
              </p>
            </div>
            <div>
              <p className="text-xs text-indigo-200">Sessions</p>
              <p className="font-display text-xl font-bold font-mono tabular-nums mt-0.5">
                {member.completedSessionsCount}
              </p>
            </div>
            <div>
              <p className="text-xs text-indigo-200">Rating</p>
              <p className="font-display text-xl font-bold font-mono tabular-nums mt-0.5 flex items-center gap-1">
                <span>{avgRating}</span>
                <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Main Grid: Radar Chart + Skills Taught / Learning */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Category Radar Visualization */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/85 p-5 sm:p-6 flex flex-col justify-between">
          <div>
            <h3 className="font-display text-base font-bold text-slate-900">
              Domain Proficiency Map
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              6-axis capability distribution across peer-learning domains
            </p>
          </div>

          <div className="my-4 flex items-center justify-center">
            <svg viewBox="0 0 280 260" className="w-full max-w-[290px]">
              {/* Concentric hexagonal grid rings */}
              {[0.33, 0.66, 1].map((scale, rIdx) => {
                const pts = CATEGORIES.map((_, idx) => {
                  const angle = (Math.PI * 2 * idx) / CATEGORIES.length - Math.PI / 2;
                  const r = maxR * scale;
                  return `${cx + r * Math.cos(angle)},${cy + r * Math.sin(angle)}`;
                }).join(' ');
                return (
                  <polygon
                    key={rIdx}
                    points={pts}
                    fill="none"
                    stroke="#E2E8F0"
                    strokeWidth="1"
                  />
                );
              })}

              {/* Axes + Labels */}
              {CATEGORIES.map((cat, idx) => {
                const angle = (Math.PI * 2 * idx) / CATEGORIES.length - Math.PI / 2;
                const x2 = cx + maxR * Math.cos(angle);
                const y2 = cy + maxR * Math.sin(angle);
                const lx = cx + (maxR + 22) * Math.cos(angle);
                const ly = cy + (maxR + 18) * Math.sin(angle);
                return (
                  <g key={cat}>
                    <line
                      x1={cx}
                      y1={cy}
                      x2={x2}
                      y2={y2}
                      stroke="#E2E8F0"
                      strokeWidth="1"
                    />
                    <text
                      x={lx}
                      y={ly}
                      textAnchor="middle"
                      dominantBaseline="middle"
                      className="fill-slate-600 text-[9px] font-medium"
                    >
                      {cat.split(' ')[0]}
                    </text>
                  </g>
                );
              })}

              {/* Radar polygon */}
              <polygon
                points={radarPoints}
                fill="rgba(79, 70, 229, 0.18)"
                stroke="#4F46E5"
                strokeWidth="2"
              />
              {categoryScores.map((item, idx) => {
                const angle = (Math.PI * 2 * idx) / CATEGORIES.length - Math.PI / 2;
                const r = (item.val / 100) * maxR;
                return (
                  <circle
                    key={item.cat}
                    cx={cx + r * Math.cos(angle)}
                    cy={cy + r * Math.sin(angle)}
                    r="3.5"
                    fill="#4F46E5"
                  />
                );
              })}
            </svg>
          </div>

          <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span className="flex items-center gap-1.5">
              <Flame className="w-3.5 h-3.5 text-amber-500" />
              <span>{member.weeklyStreak}-week learning streak</span>
            </span>
            <span className="font-mono tabular-nums text-indigo-700 font-semibold">
              {member.major}
            </span>
          </div>
        </div>

        {/* Skills Taught & Skills Learning */}
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200/85 p-5 sm:p-6">
            <h3 className="font-display text-base font-bold text-slate-900 flex items-center gap-2 mb-4">
              <CheckCircle2 className="w-4 h-4 text-indigo-600" />
              <span>Skills Ready to Teach</span>
            </h3>
            <div className="space-y-4">
              {member.skillsTaught.map((skill) => (
                <div key={skill.name}>
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="font-semibold text-slate-900">{skill.name}</span>
                    <span className="text-slate-500 font-mono tabular-nums">
                      {skill.category} · {skill.level} · {skill.proficiency}%
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      style={{ width: `${skill.proficiency}%` }}
                      className="h-full rounded-full bg-gradient-to-r from-indigo-600 to-violet-600"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/85 p-5 sm:p-6">
            <h3 className="font-display text-base font-bold text-slate-900 flex items-center gap-2 mb-4">
              <BookOpen className="w-4 h-4 text-violet-600" />
              <span>Active Learning Tracks</span>
            </h3>
            <div className="space-y-4">
              {member.skillsLearning.map((skill) => (
                <div key={skill.name}>
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="font-semibold text-slate-900">{skill.name}</span>
                    <span className="text-slate-500 font-mono tabular-nums">
                      {skill.category} · {skill.level} · {skill.proficiency}%
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      style={{ width: `${skill.proficiency}%` }}
                      className="h-full rounded-full bg-violet-500"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Interests, Goals & Achievements */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200/85 p-5 sm:p-6 space-y-4">
          <h3 className="font-display text-base font-bold text-slate-900 flex items-center gap-2">
            <Target className="w-4 h-4 text-indigo-600" />
            <span>Learning Interests & Goals</span>
          </h3>
          <div>
            <p className="text-xs font-semibold text-slate-500 mb-1.5">Interests</p>
            <p className="text-sm text-slate-800">
              {member.learningInterests.join(' · ')}
            </p>
          </div>
          <div className="pt-3 border-t border-slate-100">
            <p className="text-xs font-semibold text-slate-500 mb-2">Current Goals</p>
            <ul className="space-y-2 text-xs text-slate-700">
              {member.learningGoals.map((goal, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="font-mono text-indigo-600 font-semibold">
                    0{idx + 1}.
                  </span>
                  <span>{goal}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200/85 p-5 sm:p-6">
          <h3 className="font-display text-base font-bold text-slate-900 flex items-center gap-2 mb-4">
            <Award className="w-4 h-4 text-indigo-600" />
            <span>Skill DNA Badges ({member.badges.length}/4)</span>
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {Object.entries(BADGE_INFO).map(([id, info]) => {
              const unlocked = member.badges.includes(id as typeof member.badges[number]);
              return (
                <div
                  key={id}
                  className={`p-3.5 rounded-xl border ${
                    unlocked
                      ? 'bg-indigo-50/60 border-indigo-200 text-slate-900'
                      : 'bg-slate-50 border-slate-200/70 text-slate-400 opacity-70'
                  }`}
                >
                  <p className="text-xs font-bold">{info.title}</p>
                  <p className="text-[11px] mt-0.5">{info.subtitle}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
