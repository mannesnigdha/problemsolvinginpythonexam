import { useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Clock,
  Sparkles,
} from 'lucide-react';
import { useSkillSwap } from '../../context/SkillSwapContext';
import { SkillOffer } from '../../types';
import {
  getOfferAverageRating,
  intervalsOverlap,
  validateBooking,
} from '../../utils/skillSwapEngine';
import { Avatar } from '../Avatar';

interface SmartCalendarPanelProps {
  onSelectOffer: (offer: SkillOffer) => void;
}

export function SmartCalendarPanel({ onSelectOffer }: SmartCalendarPanelProps) {
  const { state, activeMember } = useSkillSwap();
  const [selectedDay, setSelectedDay] = useState<string>('All');
  const [onlyConflictFree, setOnlyConflictFree] = useState<boolean>(true);

  const days = ['All', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  const myActiveBookings = state.bookings.filter(
    (b) =>
      b.status === 'upcoming' &&
      (b.learnerId === activeMember.id || b.mentorId === activeMember.id)
  );

  // Collect all future open slots across peer mentors
  const candidateSlots = state.offers
    .filter((o) => o.mentorId !== activeMember.id)
    .flatMap((offer) => {
      const mentor = state.members.find((m) => m.id === offer.mentorId)!;
      return offer.slots
        .filter(
          (slot) =>
            slot.bookedByBookingId === null &&
            new Date(slot.startISO).getTime() > Date.now()
        )
        .map((slot) => {
          const overlapBooking = myActiveBookings.find((b) =>
            intervalsOverlap(b.startISO, b.endISO, slot.startISO, slot.endISO)
          );
          const check = validateBooking({
            learner: activeMember,
            offer,
            slot,
            allBookings: state.bookings,
          });
          const matchesInterest = activeMember.learningInterests.some(
            (int) =>
              offer.title.toLowerCase().includes(int.toLowerCase()) ||
              offer.category.toLowerCase().includes(int.toLowerCase())
          );

          return {
            offer,
            mentor,
            slot,
            hasConflict: Boolean(overlapBooking),
            conflictTitle: overlapBooking?.skillTitle,
            isRecommended: matchesInterest && check.valid,
            valid: check.valid,
            reason: check.reason,
          };
        });
    })
    .sort(
      (a, b) =>
        new Date(a.slot.startISO).getTime() - new Date(b.slot.startISO).getTime()
    );

  const filteredSlots = candidateSlots.filter((item) => {
    if (selectedDay !== 'All' && item.slot.day !== selectedDay) return false;
    if (onlyConflictFree && item.hasConflict) return false;
    return true;
  });

  const orderedWeekDays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="liquid-glass-surface rounded-2xl p-5 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h3 className="font-display text-lg font-bold text-slate-900">
              Smart Availability Matching & Weekly Calendar
            </h3>
            <p className="text-sm text-slate-600 mt-1">
              Automatically detects overlapping sessions across your learning & teaching schedule and surfaces conflict-free mentor slots.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setOnlyConflictFree((v) => !v)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                onlyConflictFree
                  ? 'bg-indigo-600 text-white border-indigo-600'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {onlyConflictFree ? 'Showing Conflict-Free Only' : 'Show All Slots (Incl. Conflicts)'}
            </button>
          </div>
        </div>

        {/* 7-Day Schedule Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5 mt-6">
          {orderedWeekDays.map((day) => {
            const busyCount = myActiveBookings.filter(
              (b) =>
                new Date(b.startISO).toLocaleDateString('en-US', {
                  weekday: 'short',
                }) === day
            ).length;
            const openCount = candidateSlots.filter(
              (c) => c.slot.day === day && !c.hasConflict
            ).length;
            const active = selectedDay === day;

            return (
              <button
                key={day}
                type="button"
                onClick={() => setSelectedDay(active ? 'All' : day)}
                className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                  active
                    ? 'bg-[#0B1026] text-white border-[#0B1026] shadow-md'
                    : 'bg-white/90 text-slate-800 border-slate-200/80 hover:border-indigo-300'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-display font-bold text-sm">{day}</span>
                  <span
                    className={`text-[11px] font-mono tabular-nums ${
                      active ? 'text-indigo-200' : 'text-indigo-600'
                    }`}
                  >
                    {openCount} open
                  </span>
                </div>
                <p
                  className={`text-[11px] mt-1.5 font-mono tabular-nums ${
                    active ? 'text-white/75' : 'text-slate-500'
                  }`}
                >
                  {busyCount > 0 ? `${busyCount} booked` : 'Free window'}
                </p>
              </button>
            );
          })}
        </div>

        {/* Day Filter Bar */}
        <div className="flex items-center gap-1.5 overflow-x-auto mt-4 pt-4 border-t border-slate-200/70">
          {days.map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setSelectedDay(d)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                selectedDay === d
                  ? 'bg-indigo-100 text-indigo-800 font-semibold'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {d === 'All' ? 'All Days' : d}
            </button>
          ))}
        </div>
      </div>

      {/* Your Occupied Calendar Windows */}
      {myActiveBookings.length > 0 && (
        <div className="rounded-2xl bg-white border border-slate-200/80 p-5">
          <h4 className="text-xs font-semibold text-slate-500 mb-3">
            Your Blocked Schedule ({myActiveBookings.length} upcoming sessions)
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {myActiveBookings.map((b) => {
              const role = b.mentorId === activeMember.id ? 'Teaching' : 'Learning';
              return (
                <div
                  key={b.id}
                  className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 flex items-start justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-mono text-indigo-700 font-semibold">
                      {role} · {b.id}
                    </p>
                    <p className="text-sm font-semibold text-slate-900 truncate mt-0.5">
                      {b.skillTitle}
                    </p>
                    <p className="text-xs text-slate-500 mt-1 flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{b.slotLabel}</span>
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Matched Open Slots */}
      <div className="rounded-2xl bg-white border border-slate-200/80 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <h4 className="font-display font-semibold text-sm text-slate-900">
            Compatible Mentor Slots ({filteredSlots.length})
          </h4>
          <span className="text-xs text-slate-500">
            Ranked chronologically with conflict checks
          </span>
        </div>

        {filteredSlots.length === 0 ? (
          <div className="p-10 text-center">
            <Calendar className="w-8 h-8 text-slate-300 mx-auto mb-2" />
            <p className="text-sm font-medium text-slate-700">
              No matching slots for this filter
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Try selecting &ldquo;All Days&rdquo; or toggling conflict visibility.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filteredSlots.map(({ offer, mentor, slot, hasConflict, conflictTitle, isRecommended }) => (
              <div
                key={slot.id}
                className="p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors"
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  <Avatar src={mentor.avatarUrl} name={mentor.name} size="md" />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
                      <span className="font-medium text-indigo-700">{offer.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{offer.level}</span>
                      <span aria-hidden="true">·</span>
                      <span>{offer.durationMinutes} min</span>
                      {isRecommended && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1 text-violet-700 font-semibold">
                            <Sparkles className="w-3 h-3" />
                            Recommended Match
                          </span>
                        </>
                      )}
                    </div>
                    <p className="font-display font-semibold text-sm text-slate-900 mt-0.5">
                      {offer.title}
                    </p>
                    <p className="text-xs text-slate-600 mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
                      <span>Mentor: {mentor.name} ({getOfferAverageRating(offer) || 'New'}★)</span>
                      <span className="font-mono tabular-nums text-slate-800 font-medium">
                        {slot.label}
                      </span>
                    </p>
                    {hasConflict && (
                      <p className="text-xs text-rose-700 mt-1.5 flex items-center gap-1.5 font-medium">
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                        <span>Overlaps with your booked session: {conflictTitle}</span>
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
                  <div className="text-left sm:text-right">
                    <p className="text-sm font-bold font-mono tabular-nums text-slate-900">
                      {offer.creditCost} Credit{offer.creditCost > 1 ? 's' : ''}
                    </p>
                    <p className="text-[11px] flex items-center gap-1 text-emerald-700 font-medium">
                      {!hasConflict ? (
                        <>
                          <CheckCircle2 className="w-3 h-3" />
                          <span>Conflict-free</span>
                        </>
                      ) : (
                        <span className="text-rose-600">Conflict</span>
                      )}
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={hasConflict}
                    onClick={() => onSelectOffer(offer)}
                    className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 transition-colors disabled:bg-slate-200 disabled:text-slate-500 disabled:cursor-not-allowed whitespace-nowrap cursor-pointer"
                  >
                    {hasConflict ? 'Conflict' : 'Book Slot'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
