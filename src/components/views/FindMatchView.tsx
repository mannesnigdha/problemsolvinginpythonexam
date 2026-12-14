import { useState } from 'react';
import {
  ArrowLeftRight,
  Calendar,
  Check,
  Sparkles,
  UserCheck,
  X,
} from 'lucide-react';
import { useSkillSwap } from '../../context/SkillSwapContext';
import {
  SkillCategory,
  SkillLevel,
  SkillOffer,
  StudentMember,
} from '../../types';
import {
  computeReverseMatchCompatibility,
  getMentorAverageRating,
} from '../../utils/skillSwapEngine';
import { Avatar } from '../Avatar';
import { SmartCalendarPanel } from './SmartCalendarPanel';

interface FindMatchViewProps {
  onNotify: (type: 'success' | 'error' | 'info', title: string, detail?: string) => void;
  onSelectOffer: (offer: SkillOffer) => void;
}

const CATEGORIES: SkillCategory[] = [
  'Engineering',
  'AI & Data',
  'Design & UX',
  'Product & Growth',
  'Career & Prep',
  'Math & Science',
];

const AVAILABILITY_OPTIONS = [
  'Mon Afternoon (2–6 PM)',
  'Tue Evening (5–8 PM)',
  'Wed Evening (5–8 PM)',
  'Thu Afternoon (2–6 PM)',
  'Fri Afternoon (1–5 PM)',
  'Sat Morning (10 AM–1 PM)',
];

export function FindMatchView({ onNotify, onSelectOffer }: FindMatchViewProps) {
  const { state, activeMember, publishReverseListing, connectMatchPartner } =
    useSkillSwap();

  const existingListing = state.reverseListings.find(
    (r) => r.memberId === activeMember.id
  );

  const [subTab, setSubTab] = useState<'reverse' | 'calendar'>('reverse');
  const [wantsToLearn, setWantsToLearn] = useState(
    existingListing?.wantsToLearn ?? 'Applied Machine Learning & PyTorch'
  );
  const [wantsCategory, setWantsCategory] = useState<SkillCategory>(
    existingListing?.wantsCategory ?? 'AI & Data'
  );
  const [canTeach, setCanTeach] = useState(
    existingListing?.canTeach ?? 'React & TypeScript Architecture'
  );
  const [teachCategory, setTeachCategory] = useState<SkillCategory>(
    existingListing?.teachCategory ?? 'Engineering'
  );
  const [preferredLevel, setPreferredLevel] = useState<SkillLevel>(
    existingListing?.preferredLevel ?? 'Intermediate'
  );
  const [windows, setWindows] = useState<string[]>(
    existingListing?.availabilityWindows ?? activeMember.availabilityWindows
  );
  const [note, setNote] = useState(existingListing?.note ?? '');
  const [inspectedPartner, setInspectedPartner] = useState<StudentMember | null>(
    null
  );

  const toggleWindow = (win: string) => {
    setWindows((prev) =>
      prev.includes(win) ? prev.filter((w) => w !== win) : [...prev, win]
    );
  };

  const handlePublish = (e: React.FormEvent) => {
    e.preventDefault();
    const res = publishReverseListing({
      wantsToLearn,
      wantsCategory,
      canTeach,
      teachCategory,
      preferredLevel,
      availabilityWindows: windows,
      note,
    });
    onNotify(res.ok ? 'success' : 'error', res.message);
  };

  const myListing = existingListing ?? {
    id: 'draft',
    memberId: activeMember.id,
    wantsToLearn,
    wantsCategory,
    canTeach,
    teachCategory,
    preferredLevel,
    availabilityWindows: windows,
    note,
    connectedMemberIds: [],
  };

  const partnerMatches = state.reverseListings
    .filter((l) => l.memberId !== activeMember.id)
    .map((listing) => {
      const partner = state.members.find((m) => m.id === listing.memberId)!;
      const compat = computeReverseMatchCompatibility(myListing, listing);
      const isConnected =
        existingListing?.connectedMemberIds.includes(partner.id) ?? false;
      return { listing, partner, compat, isConnected };
    })
    .sort((a, b) => b.compat.score - a.compat.score);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            Find My Match
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Publish what you want to learn and what you can teach in exchange for reciprocal peer swaps.
          </p>
        </div>

        <div className="inline-flex p-1 rounded-xl bg-white border border-slate-200/80 self-start">
          <button
            type="button"
            onClick={() => setSubTab('reverse')}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              subTab === 'reverse'
                ? 'bg-[#0B1026] text-white'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <ArrowLeftRight className="w-3.5 h-3.5" />
            <span>Reverse Skill Discovery</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('calendar')}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              subTab === 'calendar'
                ? 'bg-[#0B1026] text-white'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>Smart Availability</span>
          </button>
        </div>
      </div>

      {subTab === 'calendar' ? (
        <SmartCalendarPanel onSelectOffer={onSelectOffer} />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Reverse Exchange Publisher Form */}
          <form
            onSubmit={handlePublish}
            className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/85 p-5 sm:p-6 space-y-4"
          >
            <div className="pb-3 border-b border-slate-100">
              <h2 className="font-display text-base font-bold text-slate-900">
                Your Exchange Statement
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                Example: &ldquo;I want to learn Java and can teach Figma.&rdquo;
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                What I want to learn
              </label>
              <input
                type="text"
                required
                value={wantsToLearn}
                onChange={(e) => setWantsToLearn(e.target.value)}
                placeholder="e.g. Applied Machine Learning, Java..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Target Category
                </label>
                <select
                  value={wantsCategory}
                  onChange={(e) => setWantsCategory(e.target.value as SkillCategory)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs font-medium text-slate-800 bg-white"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Preferred Level
                </label>
                <select
                  value={preferredLevel}
                  onChange={(e) => setPreferredLevel(e.target.value as SkillLevel)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs font-medium text-slate-800 bg-white"
                >
                  <option value="Beginner">Beginner</option>
                  <option value="Intermediate">Intermediate</option>
                  <option value="Advanced">Advanced</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                What I can teach in exchange
              </label>
              <input
                type="text"
                required
                value={canTeach}
                onChange={(e) => setCanTeach(e.target.value)}
                placeholder="e.g. Figma Design Systems, React..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Teaching Category
              </label>
              <select
                value={teachCategory}
                onChange={(e) => setTeachCategory(e.target.value as SkillCategory)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs font-medium text-slate-800 bg-white"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-2">
                My Weekly Availability Windows
              </label>
              <div className="flex flex-wrap gap-1.5">
                {AVAILABILITY_OPTIONS.map((win) => {
                  const selected = windows.includes(win);
                  return (
                    <button
                      key={win}
                      type="button"
                      onClick={() => toggleWindow(win)}
                      className={`px-2.5 py-1.5 rounded-lg text-[11px] font-medium border transition-colors cursor-pointer ${
                        selected
                          ? 'bg-indigo-600 text-white border-indigo-600'
                          : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {win}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Note to potential swap partners
              </label>
              <textarea
                rows={2}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Share your goals or preferred session pace..."
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
              />
            </div>

            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-[#0B1026] text-white text-sm font-semibold hover:bg-indigo-700 transition-colors cursor-pointer"
            >
              Update Match Preferences
            </button>
          </form>

          {/* Right: Potential Exchange Partners */}
          <div className="lg:col-span-7 space-y-4">
            <div className="liquid-glass-navy rounded-2xl p-5 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="text-xs text-indigo-200 font-medium flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Active Swap Signal</span>
                </p>
                <p className="text-sm font-semibold mt-1">
                  &ldquo;I want to learn <span className="text-indigo-200">{wantsToLearn}</span> and can teach{' '}
                  <span className="text-violet-200">{canTeach}</span>.&rdquo;
                </p>
              </div>
              <span className="text-xs font-mono tabular-nums text-indigo-200 shrink-0">
                {partnerMatches.length} peers ranked
              </span>
            </div>

            <div className="space-y-3.5">
              {partnerMatches.map(({ listing, partner, compat, isConnected }) => (
                <div
                  key={listing.id}
                  className="bg-white rounded-2xl border border-slate-200/85 p-5 hover:border-indigo-300 transition-colors"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-start gap-3.5 min-w-0">
                      <Avatar src={partner.avatarUrl} name={partner.name} size="md" />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                          <h3 className="font-display font-bold text-base text-slate-900">
                            {partner.name}
                          </h3>
                          <span className="text-xs text-slate-500">
                            · {partner.major}
                          </span>
                        </div>

                        <p className="text-xs text-slate-700 mt-1.5">
                          <span className="font-semibold text-indigo-700">Teaches:</span>{' '}
                          {listing.canTeach}
                          <span className="mx-2 text-slate-300">|</span>
                          <span className="font-semibold text-violet-700">Wants:</span>{' '}
                          {listing.wantsToLearn}
                        </p>

                        <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
                          {listing.note}
                        </p>

                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500 mt-2.5">
                          <span>Level: {listing.preferredLevel}</span>
                          <span aria-hidden="true">·</span>
                          <span>
                            {compat.overlappingWindows.length > 0
                              ? `Shared availability: ${compat.overlappingWindows.join(', ')}`
                              : `Available: ${listing.availabilityWindows.slice(0, 2).join(', ')}`}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Compatibility Score + Actions */}
                    <div className="flex sm:flex-col items-center sm:items-end justify-between gap-3 shrink-0">
                      <div className="text-left sm:text-right">
                        <p className="font-display text-2xl font-extrabold text-indigo-700 font-mono tabular-nums leading-none">
                          {compat.score}%
                        </p>
                        <p className="text-[11px] text-slate-500 mt-1">
                          {compat.mutualTeachLearn ? 'Mutual Swap Fit' : 'Compatibility'}
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setInspectedPartner(partner)}
                          className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
                        >
                          View Profile
                        </button>
                        <button
                          type="button"
                          disabled={isConnected}
                          onClick={() => {
                            const res = connectMatchPartner(partner.id);
                            onNotify(res.ok ? 'success' : 'error', res.message);
                          }}
                          className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
                            isConnected
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 cursor-default'
                              : 'bg-indigo-600 text-white hover:bg-indigo-700'
                          }`}
                        >
                          {isConnected ? (
                            <>
                              <Check className="w-3.5 h-3.5" />
                              <span>Connected</span>
                            </>
                          ) : (
                            <>
                              <UserCheck className="w-3.5 h-3.5" />
                              <span>Connect</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Partner Quick Profile Modal */}
      {inspectedPartner && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#070B1E]/65 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden">
            <div className="p-6 bg-[#0B1026] text-white flex items-start justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <Avatar
                  src={inspectedPartner.avatarUrl}
                  name={inspectedPartner.name}
                  size="lg"
                />
                <div>
                  <h3 className="font-display text-lg font-bold">
                    {inspectedPartner.name}
                  </h3>
                  <p className="text-xs text-indigo-200 mt-0.5">
                    {inspectedPartner.major} ·{' '}
                    {getMentorAverageRating(inspectedPartner.id, state.offers)}★ Mentor
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setInspectedPartner(null)}
                aria-label="Close partner profile"
                className="p-1.5 rounded-lg text-white/70 hover:text-white hover:bg-white/10 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <p className="text-sm text-slate-600 leading-relaxed">
                {inspectedPartner.bio}
              </p>

              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                  <p className="text-lg font-bold font-mono tabular-nums text-slate-900">
                    {inspectedPartner.teachingHours}h
                  </p>
                  <p className="text-[11px] text-slate-500">Taught</p>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                  <p className="text-lg font-bold font-mono tabular-nums text-slate-900">
                    {inspectedPartner.completedSessionsCount}
                  </p>
                  <p className="text-[11px] text-slate-500">Sessions</p>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                  <p className="text-lg font-bold font-mono tabular-nums text-slate-900">
                    {inspectedPartner.weeklyStreak}w
                  </p>
                  <p className="text-[11px] text-slate-500">Streak</p>
                </div>
              </div>

              <div>
                <h4 className="text-xs font-semibold text-slate-700 mb-2">
                  Top Skills Taught
                </h4>
                <div className="space-y-2">
                  {inspectedPartner.skillsTaught.map((s) => (
                    <div key={s.name} className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-800">{s.name}</span>
                      <span className="font-mono tabular-nums text-indigo-700 font-semibold">
                        {s.level} · {s.proficiency}%
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setInspectedPartner(null)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
