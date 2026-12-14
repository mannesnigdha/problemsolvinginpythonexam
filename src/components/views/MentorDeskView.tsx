import { useState } from 'react';
import {
  CalendarPlus,
  CheckCircle2,
  Clock,
  Coins,
  Plus,
} from 'lucide-react';
import { useSkillSwap } from '../../context/SkillSwapContext';
import { SkillCategory, SkillLevel } from '../../types';
import { canMentorCompleteSession } from '../../utils/skillSwapEngine';
import { Avatar } from '../Avatar';

interface MentorDeskViewProps {
  onNotify: (type: 'success' | 'error' | 'info', title: string, detail?: string) => void;
}

const CATEGORIES: SkillCategory[] = [
  'Engineering',
  'AI & Data',
  'Design & UX',
  'Product & Growth',
  'Career & Prep',
  'Math & Science',
];

function defaultTomorrowDate(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toISOString().slice(0, 10);
}

export function MentorDeskView({ onNotify }: MentorDeskViewProps) {
  const {
    state,
    activeMember,
    createSkillOffer,
    addSlotToOffer,
    completeMentorSession,
  } = useSkillSwap();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<SkillCategory>('Engineering');
  const [level, setLevel] = useState<SkillLevel>('Intermediate');
  const [duration, setDuration] = useState<30 | 60>(60);
  const [creditCost, setCreditCost] = useState<number>(3);
  const [slotDate, setSlotDate] = useState<string>(defaultTomorrowDate());
  const [slotTime, setSlotTime] = useState<string>('16:00');
  const [outcomeText, setOutcomeText] = useState('');

  const [addSlotOfferId, setAddSlotOfferId] = useState<string | null>(null);
  const [extraDate, setExtraDate] = useState<string>(defaultTomorrowDate());
  const [extraTime, setExtraTime] = useState<string>('18:00');

  const myOffers = state.offers.filter((o) => o.mentorId === activeMember.id);

  // Mentor bookings sorted chronologically by session start time
  const mentorBookings = state.bookings
    .filter((b) => b.mentorId === activeMember.id)
    .sort((a, b) => new Date(a.startISO).getTime() - new Date(b.startISO).getTime());

  const handleCreateOffer = (e: React.FormEvent) => {
    e.preventDefault();
    const outcomes = outcomeText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
    const res = createSkillOffer({
      title,
      description,
      category,
      level,
      durationMinutes: duration,
      creditCost,
      outcomes:
        outcomes.length > 0
          ? outcomes
          : ['Live practical walkthrough and peer Q&A'],
      initialSlots: [{ date: slotDate, time: slotTime }],
    });

    onNotify(res.ok ? 'success' : 'error', res.message);
    if (res.ok) {
      setTitle('');
      setDescription('');
      setOutcomeText('');
    }
  };

  const handleAddExtraSlot = (offerId: string) => {
    const res = addSlotToOffer(offerId, extraDate, extraTime);
    onNotify(res.ok ? 'success' : 'error', res.message);
    if (res.ok) setAddSlotOfferId(null);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900">
          Mentor Desk
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Publish skill offers, add open time slots, and mark started sessions completed to release mentor credits.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Create New Skill Offer */}
        <form
          onSubmit={handleCreateOffer}
          className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/85 p-5 sm:p-6 space-y-4"
        >
          <div className="pb-3 border-b border-slate-100">
            <h2 className="font-display text-base font-bold text-slate-900">
              Publish New Skill Offer
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Set 30 or 60 min duration and 1–5 credit pricing.
            </p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Skill Title
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. FastAPI Microservices & Async Python"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Description
            </label>
            <textarea
              rows={2}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Explain what learners will build or master..."
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as SkillCategory)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs font-medium bg-white"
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
                Skill Level
              </label>
              <select
                value={level}
                onChange={(e) => setLevel(e.target.value as SkillLevel)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs font-medium bg-white"
              >
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Duration
              </label>
              <select
                value={duration}
                onChange={(e) => setDuration(Number(e.target.value) as 30 | 60)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs font-medium bg-white"
              >
                <option value={30}>30 minutes</option>
                <option value={60}>60 minutes</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Credit Cost (1–5)
              </label>
              <input
                type="number"
                min={1}
                max={5}
                value={creditCost}
                onChange={(e) =>
                  setCreditCost(Math.min(5, Math.max(1, Number(e.target.value))))
                }
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs font-mono tabular-nums font-bold bg-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                First Open Date
              </label>
              <input
                type="date"
                required
                value={slotDate}
                onChange={(e) => setSlotDate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Start Time
              </label>
              <input
                type="time"
                required
                value={slotTime}
                onChange={(e) => setSlotTime(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Key Outcomes (optional, one per line)
            </label>
            <textarea
              rows={2}
              value={outcomeText}
              onChange={(e) => setOutcomeText(e.target.value)}
              placeholder="Build typed API routes&#10;Deploy cleanly"
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs text-slate-800"
            />
          </div>

          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-[#0B1026] text-white text-sm font-semibold hover:bg-indigo-700 transition-colors flex items-center justify-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Publish Skill Offer</span>
          </button>
        </form>

        {/* Right: Incoming Bookings (sorted by time) + Your Offers */}
        <div className="lg:col-span-7 space-y-6">
          {/* Incoming Bookings Queue */}
          <div className="bg-white rounded-2xl border border-slate-200/85 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-base font-bold text-slate-900">
                  Bookings on Your Offers ({mentorBookings.length})
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Sorted chronologically · Credits transfer when marked completed after start time
                </p>
              </div>
            </div>

            {mentorBookings.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500">
                No learners have booked your offers yet.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {mentorBookings.map((booking) => {
                  const learner = state.members.find(
                    (m) => m.id === booking.learnerId
                  );
                  const eligible = canMentorCompleteSession(booking);

                  return (
                    <div
                      key={booking.id}
                      className="p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        {learner && (
                          <Avatar
                            src={learner.avatarUrl}
                            name={learner.name}
                            size="sm"
                          />
                        )}
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-x-2 text-xs text-slate-500">
                            <span className="font-mono font-semibold text-indigo-700">
                              {booking.id}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>Learner: {learner?.name}</span>
                            <span aria-hidden="true">·</span>
                            <span className="capitalize font-medium text-slate-700">
                              {booking.status}
                            </span>
                          </div>
                          <p className="font-display font-semibold text-sm text-slate-900 mt-0.5">
                            {booking.skillTitle}
                          </p>
                          <p className="text-xs text-slate-500 font-mono tabular-nums mt-0.5 flex items-center gap-1.5">
                            <Clock className="w-3.5 h-3.5 shrink-0" />
                            <span>{booking.slotLabel}</span>
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                        <span className="text-xs font-mono tabular-nums font-bold text-indigo-700 flex items-center gap-1">
                          <Coins className="w-3.5 h-3.5" />
                          +{booking.creditCost} cr
                        </span>

                        {booking.status === 'upcoming' ? (
                          <button
                            type="button"
                            disabled={!eligible}
                            onClick={() => {
                              const res = completeMentorSession(booking.id);
                              onNotify(res.ok ? 'success' : 'error', res.message);
                            }}
                            title={
                              eligible
                                ? 'Mark session completed and receive credits'
                                : 'Available only after scheduled start time'
                            }
                            className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                              eligible
                                ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                                : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                            }`}
                          >
                            {eligible ? 'Mark Completed' : 'Starts Later'}
                          </button>
                        ) : booking.status === 'completed' ? (
                          <span className="text-xs font-semibold text-emerald-700 flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Paid Out</span>
                          </span>
                        ) : (
                          <span className="text-xs text-slate-400">Cancelled</span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Your Published Offers */}
          <div className="bg-white rounded-2xl border border-slate-200/85 p-5 sm:p-6 space-y-4">
            <h2 className="font-display text-base font-bold text-slate-900">
              Your Published Offers ({myOffers.length})
            </h2>

            {myOffers.length === 0 ? (
              <p className="text-xs text-slate-500">
                Publish your first skill offer using the form on the left.
              </p>
            ) : (
              <div className="space-y-4">
                {myOffers.map((offer) => {
                  const openCount = offer.slots.filter(
                    (s) =>
                      s.bookedByBookingId === null &&
                      new Date(s.startISO).getTime() > Date.now()
                  ).length;

                  return (
                    <div
                      key={offer.id}
                      className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-3"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div>
                          <p className="text-xs text-indigo-700 font-medium">
                            {offer.category} · {offer.level} · {offer.durationMinutes} min ·{' '}
                            {offer.creditCost} credits
                          </p>
                          <h3 className="font-display font-bold text-sm text-slate-900 mt-0.5">
                            {offer.title}
                          </h3>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setAddSlotOfferId(
                              addSlotOfferId === offer.id ? null : offer.id
                            )
                          }
                          className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:border-indigo-300 flex items-center gap-1.5 self-start cursor-pointer"
                        >
                          <CalendarPlus className="w-3.5 h-3.5 text-indigo-600" />
                          <span>Add Slot ({openCount} open)</span>
                        </button>
                      </div>

                      {addSlotOfferId === offer.id && (
                        <div className="pt-2 border-t border-slate-200 flex flex-wrap items-end gap-2.5">
                          <div>
                            <label className="block text-[11px] font-medium text-slate-600 mb-1">
                              Date
                            </label>
                            <input
                              type="date"
                              value={extraDate}
                              onChange={(e) => setExtraDate(e.target.value)}
                              className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-mono"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-medium text-slate-600 mb-1">
                              Time
                            </label>
                            <input
                              type="time"
                              value={extraTime}
                              onChange={(e) => setExtraTime(e.target.value)}
                              className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-mono"
                            />
                          </div>
                          <button
                            type="button"
                            onClick={() => handleAddExtraSlot(offer.id)}
                            className="px-3.5 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 cursor-pointer"
                          >
                            Save Slot
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
