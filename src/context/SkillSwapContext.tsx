import React, { createContext, useContext, useEffect, useState } from 'react';
import { createInitialSeedState } from '../data/seedData';
import {
  Booking,
  ReverseMatchListing,
  SkillCategory,
  SkillLevel,
  SkillOffer,
  SkillSwapState,
  StudentMember,
  TimeSlot,
  WalletTransaction,
} from '../types';
import {
  calculateCancellationRefund,
  canMentorCompleteSession,
  generateBookingId,
  validateBooking,
} from '../utils/skillSwapEngine';

const STORAGE_KEY = 'skillswap_ecosystem_v1';

interface ActionResult {
  ok: boolean;
  message: string;
  bookingId?: string;
}

interface NewOfferInput {
  title: string;
  description: string;
  category: SkillCategory;
  level: SkillLevel;
  durationMinutes: 30 | 60;
  creditCost: number;
  outcomes: string[];
  initialSlots: Array<{ date: string; time: string }>;
}

interface ReverseListingInput {
  wantsToLearn: string;
  wantsCategory: SkillCategory;
  canTeach: string;
  teachCategory: SkillCategory;
  preferredLevel: SkillLevel;
  availabilityWindows: string[];
  note: string;
}

interface SkillSwapContextValue {
  state: SkillSwapState;
  activeMember: StudentMember;
  switchMember: (memberId: string) => void;
  resetDemo: () => void;
  bookSession: (offerId: string, slotId: string) => ActionResult;
  cancelBooking: (bookingId: string) => ActionResult;
  completeMentorSession: (bookingId: string) => ActionResult;
  rateCompletedSession: (bookingId: string, rating: number, reviewNote?: string) => ActionResult;
  createSkillOffer: (input: NewOfferInput) => ActionResult;
  addSlotToOffer: (offerId: string, date: string, time: string) => ActionResult;
  publishReverseListing: (input: ReverseListingInput) => ActionResult;
  connectMatchPartner: (partnerMemberId: string) => ActionResult;
}

const SkillSwapContext = createContext<SkillSwapContextValue | null>(null);

function loadPersistedState(): SkillSwapState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialSeedState();
    const parsed = JSON.parse(raw) as SkillSwapState;
    if (!parsed || !Array.isArray(parsed.members) || !Array.isArray(parsed.offers)) {
      return createInitialSeedState();
    }
    return parsed;
  } catch {
    return createInitialSeedState();
  }
}

export function SkillSwapProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<SkillSwapState>(() => loadPersistedState());

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota issues gracefully
    }
  }, [state]);

  const activeMember =
    state.members.find((m) => m.id === state.activeMemberId) ?? state.members[0];

  const switchMember = (memberId: string) => {
    setState((prev) => ({
      ...prev,
      activeMemberId: memberId,
    }));
  };

  const resetDemo = () => {
    const fresh = createInitialSeedState();
    setState(fresh);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
    } catch {
      // ignore
    }
  };

  const bookSession = (offerId: string, slotId: string): ActionResult => {
    const offer = state.offers.find((o) => o.id === offerId);
    if (!offer) return { ok: false, message: 'Skill offer not found.' };

    const slot = offer.slots.find((s) => s.id === slotId);
    if (!slot) return { ok: false, message: 'Time slot not found.' };

    const learner = state.members.find((m) => m.id === state.activeMemberId);
    if (!learner) return { ok: false, message: 'Active member not found.' };

    const validation = validateBooking({
      learner,
      offer,
      slot,
      allBookings: state.bookings,
    });

    if (!validation.valid) {
      return { ok: false, message: validation.reason ?? 'Cannot book this session.' };
    }

    const bookingId = generateBookingId();
    const nowISO = new Date().toISOString();

    const newBooking: Booking = {
      id: bookingId,
      offerId: offer.id,
      slotId: slot.id,
      learnerId: learner.id,
      mentorId: offer.mentorId,
      skillTitle: offer.title,
      category: offer.category,
      creditCost: offer.creditCost,
      startISO: slot.startISO,
      endISO: slot.endISO,
      slotLabel: slot.label,
      status: 'upcoming',
      createdAtISO: nowISO,
    };

    const newTx: WalletTransaction = {
      id: `tx-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      memberId: learner.id,
      type: 'booking_deduction',
      amount: -offer.creditCost,
      description: `Session booked · ${offer.title}`,
      bookingId,
      skillTitle: offer.title,
      createdAtISO: nowISO,
    };

    setState((prev) => ({
      ...prev,
      members: prev.members.map((m) =>
        m.id === learner.id ? { ...m, credits: m.credits - offer.creditCost } : m
      ),
      offers: prev.offers.map((o) =>
        o.id === offer.id
          ? {
              ...o,
              slots: o.slots.map((s) =>
                s.id === slot.id ? { ...s, bookedByBookingId: bookingId } : s
              ),
            }
          : o
      ),
      bookings: [newBooking, ...prev.bookings],
      transactions: [newTx, ...prev.transactions],
    }));

    return {
      ok: true,
      bookingId,
      message: `Booking confirmed (${bookingId}). ${offer.creditCost} credit${offer.creditCost > 1 ? 's' : ''} deducted from your wallet.`,
    };
  };

  const cancelBooking = (bookingId: string): ActionResult => {
    const booking = state.bookings.find((b) => b.id === bookingId);
    if (!booking) return { ok: false, message: 'Booking not found.' };

    if (booking.status === 'completed') {
      return { ok: false, message: 'Completed sessions cannot be cancelled.' };
    }

    if (booking.status === 'cancelled') {
      return { ok: false, message: 'This booking has already been cancelled.' };
    }

    const { refundAmount, policyLabel } = calculateCancellationRefund(
      booking.creditCost,
      booking.startISO
    );

    const nowISO = new Date().toISOString();

    const refundTx: WalletTransaction | null =
      refundAmount > 0
        ? {
            id: `tx-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
            memberId: booking.learnerId,
            type: 'cancellation_refund',
            amount: refundAmount,
            description: `${policyLabel} · ${booking.skillTitle}`,
            bookingId: booking.id,
            skillTitle: booking.skillTitle,
            createdAtISO: nowISO,
          }
        : null;

    setState((prev) => ({
      ...prev,
      members: prev.members.map((m) =>
        m.id === booking.learnerId ? { ...m, credits: m.credits + refundAmount } : m
      ),
      offers: prev.offers.map((o) =>
        o.id === booking.offerId
          ? {
              ...o,
              slots: o.slots.map((s) =>
                s.id === booking.slotId || s.bookedByBookingId === booking.id
                  ? { ...s, bookedByBookingId: null }
                  : s
              ),
            }
          : o
      ),
      bookings: prev.bookings.map((b) =>
        b.id === booking.id
          ? {
              ...b,
              status: 'cancelled',
              cancelledAtISO: nowISO,
              refundAmount,
            }
          : b
      ),
      transactions: refundTx ? [refundTx, ...prev.transactions] : prev.transactions,
    }));

    return {
      ok: true,
      message: `Session cancelled. ${refundAmount} credit${refundAmount === 1 ? '' : 's'} refunded (${policyLabel}). Slot is available again.`,
    };
  };

  const completeMentorSession = (bookingId: string): ActionResult => {
    const booking = state.bookings.find((b) => b.id === bookingId);
    if (!booking) return { ok: false, message: 'Booking not found.' };

    if (booking.mentorId !== state.activeMemberId) {
      return { ok: false, message: 'Only the mentor for this session can mark it completed.' };
    }

    if (booking.status !== 'upcoming') {
      return { ok: false, message: 'Only active booked sessions can be marked completed.' };
    }

    if (!canMentorCompleteSession(booking)) {
      return {
        ok: false,
        message: 'Completion is unlocked only after the scheduled session start time.',
      };
    }

    const offer = state.offers.find((o) => o.id === booking.offerId);
    const hoursDelta = offer ? offer.durationMinutes / 60 : 1;
    const nowISO = new Date().toISOString();

    const mentorTx: WalletTransaction = {
      id: `tx-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      memberId: booking.mentorId,
      type: 'mentor_earning',
      amount: booking.creditCost,
      description: `Mentor payout completed · ${booking.skillTitle}`,
      bookingId: booking.id,
      skillTitle: booking.skillTitle,
      createdAtISO: nowISO,
    };

    setState((prev) => ({
      ...prev,
      members: prev.members.map((m) => {
        if (m.id === booking.mentorId) {
          return {
            ...m,
            credits: m.credits + booking.creditCost,
            teachingHours: Number((m.teachingHours + hoursDelta).toFixed(1)),
            completedSessionsCount: m.completedSessionsCount + 1,
          };
        }
        if (m.id === booking.learnerId) {
          return {
            ...m,
            completedSessionsCount: m.completedSessionsCount + 1,
          };
        }
        return m;
      }),
      bookings: prev.bookings.map((b) =>
        b.id === booking.id
          ? { ...b, status: 'completed', completedAtISO: nowISO }
          : b
      ),
      transactions: [mentorTx, ...prev.transactions],
    }));

    return {
      ok: true,
      message: `Session marked completed! +${booking.creditCost} credit${booking.creditCost > 1 ? 's' : ''} transferred to your Mentor Wallet.`,
    };
  };

  const rateCompletedSession = (
    bookingId: string,
    rating: number,
    reviewNote?: string
  ): ActionResult => {
    const booking = state.bookings.find((b) => b.id === bookingId);
    if (!booking) return { ok: false, message: 'Booking not found.' };
    if (booking.status !== 'completed') {
      return { ok: false, message: 'Only completed sessions can be rated.' };
    }
    if (booking.rating !== undefined) {
      return { ok: false, message: 'You have already submitted a rating for this session.' };
    }
    if (rating < 1 || rating > 5) {
      return { ok: false, message: 'Rating must be between 1 and 5 stars.' };
    }

    setState((prev) => ({
      ...prev,
      bookings: prev.bookings.map((b) =>
        b.id === booking.id ? { ...b, rating, reviewNote: reviewNote?.trim() || undefined } : b
      ),
      offers: prev.offers.map((o) =>
        o.id === booking.offerId
          ? {
              ...o,
              ratingSum: Number((o.ratingSum + rating).toFixed(1)),
              ratingCount: o.ratingCount + 1,
            }
          : o
      ),
    }));

    return {
      ok: true,
      message: `Thank you! Your ${rating}-star rating has been recorded for ${booking.skillTitle}.`,
    };
  };

  const createSkillOffer = (input: NewOfferInput): ActionResult => {
    if (!input.title.trim() || !input.description.trim()) {
      return { ok: false, message: 'Please provide both a skill title and description.' };
    }
    if (input.creditCost < 1 || input.creditCost > 5) {
      return { ok: false, message: 'Credit cost must be between 1 and 5 credits.' };
    }

    const builtSlots: TimeSlot[] = [];
    for (let i = 0; i < input.initialSlots.length; i++) {
      const s = input.initialSlots[i];
      if (!s.date || !s.time) continue;
      const start = new Date(`${s.date}T${s.time}:00`);
      if (Number.isNaN(start.getTime())) continue;
      const end = new Date(start.getTime() + input.durationMinutes * 60 * 1000);
      const day = start.toLocaleDateString('en-US', { weekday: 'short' });
      const datePretty = start.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      const fmt = (d: Date) =>
        d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
      const timeRange = `${fmt(start)} – ${fmt(end)}`;
      builtSlots.push({
        id: `slot-${Date.now()}-${i}`,
        day,
        dateISO: s.date,
        startISO: start.toISOString(),
        endISO: end.toISOString(),
        label: `${day}, ${datePretty} · ${timeRange}`,
        timeRange,
        bookedByBookingId: null,
      });
    }

    const newOffer: SkillOffer = {
      id: `off-${Date.now()}`,
      mentorId: state.activeMemberId,
      title: input.title.trim(),
      description: input.description.trim(),
      category: input.category,
      level: input.level,
      durationMinutes: input.durationMinutes,
      creditCost: input.creditCost,
      ratingSum: 0,
      ratingCount: 0,
      outcomes: input.outcomes.filter((o) => o.trim().length > 0),
      slots: builtSlots,
    };

    setState((prev) => ({
      ...prev,
      offers: [newOffer, ...prev.offers],
    }));

    return {
      ok: true,
      message: `Published "${newOffer.title}" with ${builtSlots.length} open time slot${builtSlots.length === 1 ? '' : 's'}.`,
    };
  };

  const addSlotToOffer = (offerId: string, date: string, time: string): ActionResult => {
    const offer = state.offers.find((o) => o.id === offerId);
    if (!offer) return { ok: false, message: 'Offer not found.' };
    if (offer.mentorId !== state.activeMemberId) {
      return { ok: false, message: 'You can only edit your own skill offers.' };
    }
    const start = new Date(`${date}T${time}:00`);
    if (Number.isNaN(start.getTime())) {
      return { ok: false, message: 'Please provide a valid date and time.' };
    }
    if (start.getTime() <= Date.now()) {
      return { ok: false, message: 'New time slots must be scheduled in the future.' };
    }

    const end = new Date(start.getTime() + offer.durationMinutes * 60 * 1000);
    const day = start.toLocaleDateString('en-US', { weekday: 'short' });
    const datePretty = start.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    const fmt = (d: Date) =>
      d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
    const timeRange = `${fmt(start)} – ${fmt(end)}`;

    const newSlot: TimeSlot = {
      id: `slot-${Date.now()}`,
      day,
      dateISO: date,
      startISO: start.toISOString(),
      endISO: end.toISOString(),
      label: `${day}, ${datePretty} · ${timeRange}`,
      timeRange,
      bookedByBookingId: null,
    };

    setState((prev) => ({
      ...prev,
      offers: prev.offers.map((o) =>
        o.id === offerId ? { ...o, slots: [...o.slots, newSlot] } : o
      ),
    }));

    return { ok: true, message: `Added time slot: ${newSlot.label}` };
  };

  const publishReverseListing = (input: ReverseListingInput): ActionResult => {
    if (!input.wantsToLearn.trim() || !input.canTeach.trim()) {
      return { ok: false, message: 'Specify both what you want to learn and what you can teach.' };
    }

    setState((prev) => {
      const existing = prev.reverseListings.find((r) => r.memberId === prev.activeMemberId);
      const updatedListing: ReverseMatchListing = {
        id: existing?.id ?? `rm-${Date.now()}`,
        memberId: prev.activeMemberId,
        wantsToLearn: input.wantsToLearn.trim(),
        wantsCategory: input.wantsCategory,
        canTeach: input.canTeach.trim(),
        teachCategory: input.teachCategory,
        preferredLevel: input.preferredLevel,
        availabilityWindows: input.availabilityWindows,
        note: input.note.trim(),
        connectedMemberIds: existing?.connectedMemberIds ?? [],
      };

      return {
        ...prev,
        reverseListings: existing
          ? prev.reverseListings.map((r) => (r.memberId === prev.activeMemberId ? updatedListing : r))
          : [updatedListing, ...prev.reverseListings],
      };
    });

    return {
      ok: true,
      message: 'Your Reverse Skill Match profile is live and partner compatibility scores have updated.',
    };
  };

  const connectMatchPartner = (partnerMemberId: string): ActionResult => {
    const partner = state.members.find((m) => m.id === partnerMemberId);
    if (!partner) return { ok: false, message: 'Partner not found.' };

    setState((prev) => ({
      ...prev,
      reverseListings: prev.reverseListings.map((r) => {
        if (r.memberId !== prev.activeMemberId) return r;
        if (r.connectedMemberIds.includes(partnerMemberId)) return r;
        return {
          ...r,
          connectedMemberIds: [...r.connectedMemberIds, partnerMemberId],
        };
      }),
    }));

    return {
      ok: true,
      message: `Swap request sent to ${partner.name}! Check their available slots to schedule your first hour.`,
    };
  };

  return (
    <SkillSwapContext.Provider
      value={{
        state,
        activeMember,
        switchMember,
        resetDemo,
        bookSession,
        cancelBooking,
        completeMentorSession,
        rateCompletedSession,
        createSkillOffer,
        addSlotToOffer,
        publishReverseListing,
        connectMatchPartner,
      }}
    >
      {children}
    </SkillSwapContext.Provider>
  );
}

export function useSkillSwap(): SkillSwapContextValue {
  const ctx = useContext(SkillSwapContext);
  if (!ctx) {
    throw new Error('useSkillSwap must be used within SkillSwapProvider');
  }
  return ctx;
}
