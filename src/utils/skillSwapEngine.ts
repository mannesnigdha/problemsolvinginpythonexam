import {
  Booking,
  ReverseMatchListing,
  SkillOffer,
  StudentMember,
  TimeSlot,
} from '../types';

export interface BookingValidationResult {
  valid: boolean;
  reason?: string;
}

export function intervalsOverlap(
  startA: string,
  endA: string,
  startB: string,
  endB: string
): boolean {
  const a0 = new Date(startA).getTime();
  const a1 = new Date(endA).getTime();
  const b0 = new Date(startB).getTime();
  const b1 = new Date(endB).getTime();
  return a0 < b1 && b0 < a1;
}

export function validateBooking(params: {
  learner: StudentMember;
  offer: SkillOffer;
  slot: TimeSlot;
  allBookings: Booking[];
  nowMs?: number;
}): BookingValidationResult {
  const { learner, offer, slot, allBookings } = params;
  const nowMs = params.nowMs ?? Date.now();

  if (offer.mentorId === learner.id) {
    return {
      valid: false,
      reason: 'Self-booking is not allowed. You cannot book your own skill offer.',
    };
  }

  if (slot.bookedByBookingId !== null) {
    return {
      valid: false,
      reason: 'This time slot has already been booked by another learner.',
    };
  }

  const slotStartMs = new Date(slot.startISO).getTime();
  if (slotStartMs <= nowMs) {
    return {
      valid: false,
      reason: 'This time slot is in the past and can no longer be booked.',
    };
  }

  const activeLearnerBookings = allBookings.filter(
    (b) => b.learnerId === learner.id && b.status === 'upcoming'
  );

  if (activeLearnerBookings.length >= 3) {
    return {
      valid: false,
      reason:
        'Maximum limit reached: each learner can hold at most 3 active upcoming bookings at once.',
    };
  }

  if (learner.credits < offer.creditCost) {
    return {
      valid: false,
      reason: `Insufficient credits. This session requires ${offer.creditCost} credits, and you currently have ${learner.credits}.`,
    };
  }

  // Check overlap against learner's active sessions (either as learner or as mentor)
  const learnerBusyBookings = allBookings.filter(
    (b) =>
      b.status === 'upcoming' &&
      (b.learnerId === learner.id || b.mentorId === learner.id)
  );

  const learnerConflict = learnerBusyBookings.find((b) =>
    intervalsOverlap(b.startISO, b.endISO, slot.startISO, slot.endISO)
  );
  if (learnerConflict) {
    return {
      valid: false,
      reason: `Schedule conflict with your existing session "${learnerConflict.skillTitle}" (${learnerConflict.slotLabel}).`,
    };
  }

  // Check overlap against mentor's active teaching/learning sessions
  const mentorBusyBookings = allBookings.filter(
    (b) =>
      b.status === 'upcoming' &&
      (b.mentorId === offer.mentorId || b.learnerId === offer.mentorId)
  );

  const mentorConflict = mentorBusyBookings.find((b) =>
    intervalsOverlap(b.startISO, b.endISO, slot.startISO, slot.endISO)
  );
  if (mentorConflict) {
    return {
      valid: false,
      reason: `This mentor already has an overlapping session during this window.`,
    };
  }

  return { valid: true };
}

export function calculateCancellationRefund(
  creditCost: number,
  sessionStartISO: string,
  nowMs: number = Date.now()
): { refundAmount: number; policyLabel: string; isFullRefund: boolean } {
  const startMs = new Date(sessionStartISO).getTime();
  const hoursUntilStart = (startMs - nowMs) / (1000 * 60 * 60);

  if (hoursUntilStart >= 2) {
    return {
      refundAmount: creditCost,
      policyLabel: '100% full refund (cancelled 2+ hours before start)',
      isFullRefund: true,
    };
  }

  const partial = Math.floor(creditCost * 0.5);
  return {
    refundAmount: partial,
    policyLabel: '50% refund rounded down (cancelled under 2 hours before start)',
    isFullRefund: false,
  };
}

export function canMentorCompleteSession(
  booking: Booking,
  nowMs: number = Date.now()
): boolean {
  if (booking.status !== 'upcoming') return false;
  return nowMs >= new Date(booking.startISO).getTime();
}

export function getOfferAverageRating(offer: SkillOffer): number {
  if (offer.ratingCount === 0) return 0;
  return Number((offer.ratingSum / offer.ratingCount).toFixed(1));
}

export function getMentorAverageRating(
  mentorId: string,
  offers: SkillOffer[]
): number {
  const mentorOffers = offers.filter((o) => o.mentorId === mentorId);
  const totals = mentorOffers.reduce(
    (acc, o) => ({ sum: acc.sum + o.ratingSum, count: acc.count + o.ratingCount }),
    { sum: 0, count: 0 }
  );
  if (totals.count === 0) return 4.8;
  return Number((totals.sum / totals.count).toFixed(1));
}

export function generateBookingId(): string {
  const digits = Math.floor(1000 + Math.random() * 9000);
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const letter = chars[Math.floor(Math.random() * chars.length)];
  return `SW-${letter}${digits}`;
}

export interface RecommendedSkill {
  offer: SkillOffer;
  mentor: StudentMember;
  score: number;
  reason: string;
}

export function computePersonalizedRecommendations(
  member: StudentMember,
  members: StudentMember[],
  offers: SkillOffer[],
  bookings: Booking[]
): RecommendedSkill[] {
  const memberBookings = bookings.filter((b) => b.learnerId === member.id);
  const pastTopics = memberBookings.map((b) => b.skillTitle.toLowerCase());
  const learningNames = member.skillsLearning.map((s) => s.name.toLowerCase());
  const interests = member.learningInterests.map((i) => i.toLowerCase());
  const goals = member.learningGoals.map((g) => g.toLowerCase());

  const candidateOffers = offers.filter((offer) => {
    if (offer.mentorId === member.id) return false;
    const hasOpenSlot = offer.slots.some(
      (s) => s.bookedByBookingId === null && new Date(s.startISO).getTime() > Date.now()
    );
    return hasOpenSlot;
  });

  const scored: RecommendedSkill[] = candidateOffers.map((offer) => {
    const mentor = members.find((m) => m.id === offer.mentorId)!;
    const titleLower = offer.title.toLowerCase();
    const catLower = offer.category.toLowerCase();
    const descLower = offer.description.toLowerCase();

    let score = 50;
    const reasons: string[] = [];

    // Match against learning skills
    const learningMatch = learningNames.find(
      (ln) => titleLower.includes(ln) || descLower.includes(ln)
    );
    if (learningMatch) {
      score += 24;
      reasons.push(`Directly advances your active learning track in ${offer.category}.`);
    }

    // Match against interests & goals
    const interestMatch = interests.find(
      (int) =>
        titleLower.includes(int) ||
        catLower.includes(int) ||
        descLower.includes(int)
    );
    if (interestMatch) {
      score += 18;
      reasons.push(`Aligned with your stated interest in ${interestMatch}.`);
    }

    // Progression from past bookings
    if (
      pastTopics.some((t) => t.includes('python')) &&
      (titleLower.includes('dsa') ||
        titleLower.includes('machine learning') ||
        titleLower.includes('pytorch'))
    ) {
      score += 20;
      reasons.push(
        'You recently practiced Python — this session is your ideal next step.'
      );
    } else if (
      pastTopics.some((t) => t.includes('figma') || t.includes('design')) &&
      (titleLower.includes('react') ||
        titleLower.includes('prototyping') ||
        titleLower.includes('design system'))
    ) {
      score += 19;
      reasons.push(
        'Builds naturally on your recent UI/UX and Figma foundations.'
      );
    }

    // Goal synergy
    if (goals.some((g) => descLower.includes(g.split(' ')[0]) || titleLower.includes(g.split(' ')[0]))) {
      score += 10;
    }

    // Rating bonus
    const avgRating = getOfferAverageRating(offer);
    if (avgRating >= 4.8) score += 8;

    const fallbackReason =
      reasons[0] ||
      `High-rated ${offer.level.toLowerCase()} ${offer.category} workshop taught by ${mentor.name} (${avgRating || 4.8}★).`;

    return {
      offer,
      mentor,
      score: Math.min(99, score),
      reason: fallbackReason,
    };
  });

  return scored.sort((a, b) => b.score - a.score);
}

export function computeReverseMatchCompatibility(
  myListing: ReverseMatchListing,
  partnerListing: ReverseMatchListing
): { score: number; overlappingWindows: string[]; mutualTeachLearn: boolean } {
  const myWant = myListing.wantsToLearn.toLowerCase();
  const myTeach = myListing.canTeach.toLowerCase();
  const partnerWant = partnerListing.wantsToLearn.toLowerCase();
  const partnerTeach = partnerListing.canTeach.toLowerCase();

  let score = 48;
  let mutualTeachLearn = false;

  const partnerTeachesWhatIWant =
    partnerTeach.includes(myWant) ||
    myWant.includes(partnerTeach) ||
    myListing.wantsCategory === partnerListing.teachCategory;

  const iTeachWhatPartnerWants =
    myTeach.includes(partnerWant) ||
    partnerWant.includes(myTeach) ||
    myListing.teachCategory === partnerListing.wantsCategory;

  if (partnerTeachesWhatIWant && iTeachWhatPartnerWants) {
    score += 34;
    mutualTeachLearn = true;
  } else if (partnerTeachesWhatIWant || iTeachWhatPartnerWants) {
    score += 18;
  }

  const overlappingWindows = myListing.availabilityWindows.filter((w) =>
    partnerListing.availabilityWindows.includes(w)
  );
  score += Math.min(15, overlappingWindows.length * 6);

  if (myListing.preferredLevel === partnerListing.preferredLevel) {
    score += 5;
  }

  return {
    score: Math.min(98, score),
    overlappingWindows,
    mutualTeachLearn,
  };
}

export function formatSlotTimeShort(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

export function formatSlotDateShort(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });
}
