import { useState } from 'react';
import {
  Calendar,
  Clock,
  LayoutGrid,
  Search,
  Sparkles,
  Star,
} from 'lucide-react';
import { useSkillSwap } from '../../context/SkillSwapContext';
import { SkillCategory, SkillLevel, SkillOffer } from '../../types';
import {
  computePersonalizedRecommendations,
  getOfferAverageRating,
} from '../../utils/skillSwapEngine';
import { Avatar } from '../Avatar';
import { SmartCalendarPanel } from './SmartCalendarPanel';

interface DiscoverSkillsViewProps {
  onSelectOffer: (offer: SkillOffer) => void;
  onOpenVedha: (prompt?: string) => void;
}

const CATEGORIES: Array<'All' | SkillCategory> = [
  'All',
  'Engineering',
  'AI & Data',
  'Design & UX',
  'Product & Growth',
  'Career & Prep',
  'Math & Science',
];

const LEVELS: Array<'All' | SkillLevel> = [
  'All',
  'Beginner',
  'Intermediate',
  'Advanced',
];

export function DiscoverSkillsView({
  onSelectOffer,
  onOpenVedha,
}: DiscoverSkillsViewProps) {
  const { state, activeMember } = useSkillSwap();
  const [viewMode, setViewMode] = useState<'marketplace' | 'calendar'>('marketplace');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'All' | SkillCategory>('All');
  const [levelFilter, setLevelFilter] = useState<'All' | SkillLevel>('All');
  const [sortBy, setSortBy] = useState<'rating' | 'credits_asc' | 'credits_desc'>('rating');

  const recommendations = computePersonalizedRecommendations(
    activeMember,
    state.members,
    state.offers,
    state.bookings
  ).slice(0, 3);

  const filteredOffers = state.offers
    .filter((offer) => {
      const mentor = state.members.find((m) => m.id === offer.mentorId);
      const q = search.trim().toLowerCase();
      if (q) {
        const hit =
          offer.title.toLowerCase().includes(q) ||
          offer.description.toLowerCase().includes(q) ||
          (mentor?.name.toLowerCase().includes(q) ?? false);
        if (!hit) return false;
      }
      if (categoryFilter !== 'All' && offer.category !== categoryFilter) return false;
      if (levelFilter !== 'All' && offer.level !== levelFilter) return false;
      return true;
    })
    .sort((a, b) => {
      if (sortBy === 'credits_asc') return a.creditCost - b.creditCost;
      if (sortBy === 'credits_desc') return b.creditCost - a.creditCost;
      return getOfferAverageRating(b) - getOfferAverageRating(a);
    });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            Discover Skills
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Browse {state.offers.length} peer-led sessions priced strictly between 1 and 5 time credits.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex p-1 rounded-xl bg-white border border-slate-200/80">
            <button
              type="button"
              onClick={() => setViewMode('marketplace')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                viewMode === 'marketplace'
                  ? 'bg-[#0B1026] text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>Skill Catalog</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('calendar')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                viewMode === 'calendar'
                  ? 'bg-[#0B1026] text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Calendar className="w-3.5 h-3.5" />
              <span>Smart Calendar</span>
            </button>
          </div>
        </div>
      </div>

      {viewMode === 'calendar' ? (
        <SmartCalendarPanel onSelectOffer={onSelectOffer} />
      ) : (
        <>
          {/* Recommended for You Strip */}
          {recommendations.length > 0 && (
            <div className="liquid-glass-navy rounded-2xl p-5 text-white">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-indigo-300" />
                  <h2 className="font-display font-semibold text-sm">
                    Recommended for You · Personalized Picks
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onOpenVedha('Which skill offer should I book next and why?')
                  }
                  className="text-xs text-indigo-200 hover:text-white underline underline-offset-4 cursor-pointer"
                >
                  Ask Vedha
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {recommendations.map(({ offer, mentor, reason }) => (
                  <button
                    key={offer.id}
                    type="button"
                    onClick={() => onSelectOffer(offer)}
                    className="liquid-glass rounded-xl p-4 text-left hover:bg-white/10 transition-colors cursor-pointer"
                  >
                    <p className="text-xs text-indigo-200 font-medium">
                      {offer.category} · {offer.creditCost} Credits
                    </p>
                    <p className="font-display font-semibold text-sm text-white mt-1 line-clamp-1">
                      {offer.title}
                    </p>
                    <p className="text-xs text-white/75 mt-1.5 line-clamp-2 leading-relaxed">
                      {reason}
                    </p>
                    <p className="text-[11px] text-indigo-200 mt-2.5 font-medium">
                      Mentor: {mentor.name}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Filters & Search Toolbar */}
          <div className="liquid-glass-surface rounded-2xl p-4 sm:p-5 space-y-4">
            <div className="flex flex-col md:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search by skill title, topic, or mentor name..."
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <select
                  aria-label="Filter by skill level"
                  value={levelFilter}
                  onChange={(e) => setLevelFilter(e.target.value as 'All' | SkillLevel)}
                  className="px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                >
                  {LEVELS.map((lvl) => (
                    <option key={lvl} value={lvl}>
                      {lvl === 'All' ? 'All Levels' : lvl}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Sort skill offers"
                  value={sortBy}
                  onChange={(e) =>
                    setSortBy(e.target.value as 'rating' | 'credits_asc' | 'credits_desc')
                  }
                  className="px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                >
                  <option value="rating">Sort: Highest Rated</option>
                  <option value="credits_asc">Sort: Credits (Low to High)</option>
                  <option value="credits_desc">Sort: Credits (High to Low)</option>
                </select>
              </div>
            </div>

            {/* Category Segmented Tabs */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    categoryFilter === cat
                      ? 'bg-indigo-600 text-white'
                      : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200/70'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Marketplace Grid */}
          {filteredOffers.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
              <p className="font-display font-semibold text-slate-900">
                No skill offers match your search
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Try clearing filters or switching to the Smart Calendar view.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setCategoryFilter('All');
                  setLevelFilter('All');
                }}
                className="mt-4 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold cursor-pointer"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
              {filteredOffers.map((offer) => {
                const mentor = state.members.find((m) => m.id === offer.mentorId)!;
                const avgRating = getOfferAverageRating(offer);
                const openSlots = offer.slots.filter(
                  (s) =>
                    s.bookedByBookingId === null &&
                    new Date(s.startISO).getTime() > Date.now()
                );
                const isSelf = offer.mentorId === activeMember.id;
                const isFullyBooked = openSlots.length === 0;

                return (
                  <article
                    key={offer.id}
                    className="bg-white rounded-2xl border border-slate-200/85 p-5 flex flex-col justify-between hover:border-indigo-300 transition-colors"
                  >
                    <div>
                      {/* Clean Unboxed Metadata Line */}
                      <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                        <span className="truncate">
                          {offer.category} · {offer.level} · {offer.durationMinutes} min
                        </span>
                        <span
                          className={`font-semibold shrink-0 ${
                            isFullyBooked ? 'text-rose-700' : 'text-emerald-700'
                          }`}
                        >
                          {isFullyBooked ? 'Fully Booked' : 'Available'}
                        </span>
                      </div>

                      <h3 className="font-display text-base font-bold text-slate-900 mt-2 leading-snug">
                        {offer.title}
                      </h3>

                      <p className="text-xs text-slate-600 mt-2 leading-relaxed line-clamp-2">
                        {offer.description}
                      </p>

                      {/* Mentor Row */}
                      <div className="flex items-center gap-3 mt-4 pt-4 border-t border-slate-100">
                        <Avatar src={mentor.avatarUrl} name={mentor.name} size="sm" />
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-semibold text-slate-900 truncate">
                            {mentor.name}
                            {isSelf ? ' (You)' : ''}
                          </p>
                          <p className="text-[11px] text-slate-500 truncate">
                            {mentor.major}
                          </p>
                        </div>
                        <div className="flex items-center gap-1 text-xs font-mono tabular-nums text-slate-800 font-semibold shrink-0">
                          <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                          <span>{avgRating > 0 ? avgRating : 'New'}</span>
                        </div>
                      </div>
                    </div>

                    {/* Footer Action */}
                    <div className="mt-4 pt-3.5 border-t border-slate-100 flex items-center justify-between gap-3">
                      <div className="text-xs">
                        <span className="font-display font-bold text-base text-indigo-700 font-mono tabular-nums">
                          {offer.creditCost}
                        </span>
                        <span className="text-slate-500 ml-1">
                          credit{offer.creditCost > 1 ? 's' : ''}
                        </span>
                        <span className="mx-1.5 text-slate-300">·</span>
                        <span className="text-slate-600 font-mono tabular-nums inline-flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {openSlots.length} slot{openSlots.length === 1 ? '' : 's'}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => onSelectOffer(offer)}
                        className={`px-4 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                          isSelf
                            ? 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                            : isFullyBooked
                            ? 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                            : 'bg-[#0B1026] text-white hover:bg-indigo-700'
                        }`}
                      >
                        {isSelf ? 'View Offer' : isFullyBooked ? 'View Details' : 'Select Slot'}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
}
