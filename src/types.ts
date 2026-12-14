export type WorkspaceTab =
  | 'dashboard'
  | 'discover'
  | 'match'
  | 'dna'
  | 'wallet'
  | 'sessions'
  | 'mentor'
  | 'leaderboard';

export type SkillLevel = 'Beginner' | 'Intermediate' | 'Advanced';

export type SkillCategory =
  | 'Engineering'
  | 'AI & Data'
  | 'Design & UX'
  | 'Product & Growth'
  | 'Career & Prep'
  | 'Math & Science';

export type BadgeId =
  | 'top_mentor'
  | 'consistent_learner'
  | 'knowledge_sharer'
  | 'ten_sessions';

export interface SkillProficiency {
  name: string;
  category: SkillCategory;
  level: SkillLevel;
  proficiency: number; // 0 - 100
}

export interface TimeSlot {
  id: string;
  day: string; // e.g. 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'
  dateISO: string; // YYYY-MM-DD
  startISO: string; // full ISO timestamp
  endISO: string; // full ISO timestamp
  label: string; // e.g. 'Tue · 4:00 PM – 5:00 PM'
  timeRange: string; // e.g. '16:00 – 17:00'
  bookedByBookingId: string | null;
}

export interface SkillOffer {
  id: string;
  mentorId: string;
  title: string;
  description: string;
  category: SkillCategory;
  level: SkillLevel;
  durationMinutes: 30 | 60;
  creditCost: number; // 1 - 5
  ratingSum: number;
  ratingCount: number;
  outcomes: string[];
  slots: TimeSlot[];
}

export type BookingStatus = 'upcoming' | 'completed' | 'cancelled';

export interface Booking {
  id: string; // unique booking ID e.g. SW-8421
  offerId: string;
  slotId: string;
  learnerId: string;
  mentorId: string;
  skillTitle: string;
  category: SkillCategory;
  creditCost: number;
  startISO: string;
  endISO: string;
  slotLabel: string;
  status: BookingStatus;
  createdAtISO: string;
  cancelledAtISO?: string;
  refundAmount?: number;
  completedAtISO?: string;
  rating?: number; // 1 - 5
  reviewNote?: string;
}

export type TransactionType =
  | 'initial_grant'
  | 'booking_deduction'
  | 'cancellation_refund'
  | 'mentor_earning';

export interface WalletTransaction {
  id: string;
  memberId: string;
  type: TransactionType;
  amount: number; // positive for credit, negative for debit
  description: string;
  bookingId?: string;
  skillTitle?: string;
  createdAtISO: string;
}

export interface ReverseMatchListing {
  id: string;
  memberId: string;
  wantsToLearn: string;
  wantsCategory: SkillCategory;
  canTeach: string;
  teachCategory: SkillCategory;
  preferredLevel: SkillLevel;
  availabilityWindows: string[]; // e.g. ['Mon Evening', 'Wed Afternoon', 'Sat Morning']
  note: string;
  connectedMemberIds: string[];
}

export interface StudentMember {
  id: string;
  name: string;
  handle: string;
  major: string;
  year: string;
  avatarUrl: string;
  bio: string;
  credits: number;
  weeklyStreak: number;
  teachingHours: number;
  completedSessionsCount: number;
  learningInterests: string[];
  learningGoals: string[];
  skillsTaught: SkillProficiency[];
  skillsLearning: SkillProficiency[];
  availabilityWindows: string[]; // e.g. ['Mon 16:00-19:00', 'Wed 14:00-18:00', 'Fri 10:00-13:00', 'Sat 11:00-15:00']
  badges: BadgeId[];
  weeklyActivity: Array<{ day: string; learnedHrs: number; taughtHrs: number }>;
}

export interface SkillSwapState {
  activeMemberId: string;
  members: StudentMember[];
  offers: SkillOffer[];
  bookings: Booking[];
  transactions: WalletTransaction[];
  reverseListings: ReverseMatchListing[];
}

export interface VedhaChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  isRelevant?: boolean;
  triggerWarning?: string;
  recommendedOfferIds?: string[];
  suggestedSlots?: Array<{
    offerId?: string;
    offerTitle: string;
    mentorName: string;
    slotLabel: string;
  }>;
  suggestedAction?: string;
  timestampISO: string;
  error?: boolean;
}
