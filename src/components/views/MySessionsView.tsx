import { useState } from 'react';
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Clock,
  Star,
  XCircle,
} from 'lucide-react';
import { useSkillSwap } from '../../context/SkillSwapContext';
import { Booking, BookingStatus } from '../../types';
import { calculateCancellationRefund } from '../../utils/skillSwapEngine';
import { Avatar } from '../Avatar';

interface MySessionsViewProps {
  onNotify: (type: 'success' | 'error' | 'info', title: string, detail?: string) => void;
}

export function MySessionsView({ onNotify }: MySessionsViewProps) {
  const { state, activeMember, cancelBooking, rateCompletedSession } =
    useSkillSwap();
  const [tab, setTab] = useState<BookingStatus>('upcoming');
  const [confirmCancelBooking, setConfirmCancelBooking] =
    useState<Booking | null>(null);
  const [ratingTarget, setRatingTarget] = useState<Booking | null>(null);
  const [stars, setStars] = useState<number>(5);
  const [reviewNote, setReviewNote] = useState<string>('');

  const myBookings = state.bookings.filter(
    (b) => b.learnerId === activeMember.id
  );
  const upcoming = myBookings.filter((b) => b.status === 'upcoming');
  const completed = myBookings.filter((b) => b.status === 'completed');
  const cancelled = myBookings.filter((b) => b.status === 'cancelled');

  const activeList =
    tab === 'upcoming' ? upcoming : tab === 'completed' ? completed : cancelled;

  const handleConfirmCancel = () => {
    if (!confirmCancelBooking) return;
    const res = cancelBooking(confirmCancelBooking.id);
    onNotify(res.ok ? 'success' : 'error', res.message);
    setConfirmCancelBooking(null);
  };

  const handleSubmitRating = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ratingTarget) return;
    const res = rateCompletedSession(ratingTarget.id, stars, reviewNote);
    onNotify(res.ok ? 'success' : 'error', res.message);
    if (res.ok) {
      setRatingTarget(null);
      setReviewNote('');
      setStars(5);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            My Sessions
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Track upcoming bookings ({upcoming.length}/3 active), review cancellation refunds, and rate completed sessions once.
          </p>
        </div>

        {/* Status Tabs */}
        <div className="inline-flex p-1 rounded-xl bg-white border border-slate-200/80 self-start">
          {(
            [
              ['upcoming', `Upcoming (${upcoming.length})`],
              ['completed', `Completed (${completed.length})`],
              ['cancelled', `Cancelled (${cancelled.length})`],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                tab === key
                  ? 'bg-[#0B1026] text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Refund Rule Summary Strip */}
      <div className="rounded-xl bg-indigo-50/70 border border-indigo-200/70 px-4 py-3 text-xs text-indigo-950 flex flex-wrap items-center gap-x-4 gap-y-1">
        <span className="font-semibold">Cancellation Policy:</span>
        <span>2+ hours before start = 100% full refund</span>
        <span aria-hidden="true">·</span>
        <span>Under 2 hours before start = 50% refund rounded down</span>
        <span aria-hidden="true">·</span>
        <span>Completed sessions cannot be cancelled</span>
      </div>

      {/* Sessions List */}
      {activeList.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200/85 p-12 text-center">
          <Calendar className="w-8 h-8 text-slate-300 mx-auto mb-2" />
          <p className="font-display font-semibold text-slate-900">
            No {tab} sessions
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {tab === 'upcoming'
              ? 'Visit Discover Skills to book a time slot with a peer mentor.'
              : `Your ${tab} learning sessions will appear here.`}
          </p>
        </div>
      ) : (
        <div className="space-y-3.5">
          {activeList.map((booking) => {
            const mentor = state.members.find((m) => m.id === booking.mentorId);
            const refundPreview = calculateCancellationRefund(
              booking.creditCost,
              booking.startISO
            );

            return (
              <div
                key={booking.id}
                className="bg-white rounded-2xl border border-slate-200/85 p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  {mentor && (
                    <Avatar src={mentor.avatarUrl} name={mentor.name} size="md" />
                  )}
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-500">
                      <span className="font-mono tabular-nums font-semibold text-indigo-700">
                        {booking.id}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{booking.category}</span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={`font-semibold inline-flex items-center gap-1 ${
                          booking.status === 'upcoming'
                            ? 'text-indigo-700'
                            : booking.status === 'completed'
                            ? 'text-emerald-700'
                            : 'text-slate-500'
                        }`}
                      >
                        {booking.status === 'upcoming' && <Clock className="w-3 h-3" />}
                        {booking.status === 'completed' && (
                          <CheckCircle2 className="w-3 h-3" />
                        )}
                        {booking.status === 'cancelled' && (
                          <XCircle className="w-3 h-3" />
                        )}
                        <span className="capitalize">{booking.status}</span>
                      </span>
                    </div>

                    <h3 className="font-display font-bold text-base text-slate-900 mt-1">
                      {booking.skillTitle}
                    </h3>
                    <p className="text-xs text-slate-600 mt-1">
                      Mentor: <span className="font-medium">{mentor?.name}</span> ·{' '}
                      <span className="font-mono tabular-nums">{booking.slotLabel}</span>
                    </p>

                    {booking.status === 'upcoming' && (
                      <p className="text-[11px] text-slate-500 mt-1.5">
                        If cancelled now: <span className="font-medium text-slate-700">{refundPreview.refundAmount} cr</span> ({refundPreview.policyLabel})
                      </p>
                    )}

                    {booking.status === 'cancelled' &&
                      booking.refundAmount !== undefined && (
                        <p className="text-xs text-emerald-700 font-medium mt-1.5">
                          Refunded {booking.refundAmount} credit
                          {booking.refundAmount === 1 ? '' : 's'} · Slot reopened
                        </p>
                      )}

                    {booking.status === 'completed' && booking.rating !== undefined && (
                      <div className="mt-2 flex items-center gap-2 text-xs text-slate-700">
                        <span className="inline-flex items-center gap-0.5 text-amber-500 font-semibold">
                          {Array.from({ length: booking.rating }).map((_, idx) => (
                            <Star key={idx} className="w-3.5 h-3.5 fill-amber-500" />
                          ))}
                        </span>
                        <span className="font-mono tabular-nums font-semibold">
                          {booking.rating}/5 rated
                        </span>
                        {booking.reviewNote && (
                          <span className="text-slate-500 truncate max-w-md">
                            — &ldquo;{booking.reviewNote}&rdquo;
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Right Credits & Action */}
                <div className="flex items-center justify-between lg:justify-end gap-4 shrink-0 pt-3 lg:pt-0 border-t lg:border-t-0 border-slate-100">
                  <div className="text-left lg:text-right">
                    <p className="font-display font-bold text-base text-slate-900 font-mono tabular-nums">
                      {booking.creditCost} Credit{booking.creditCost > 1 ? 's' : ''}
                    </p>
                    <p className="text-[11px] text-slate-500">Session fee</p>
                  </div>

                  {booking.status === 'upcoming' && (
                    <button
                      type="button"
                      onClick={() => setConfirmCancelBooking(booking)}
                      className="px-4 py-2 rounded-xl border border-rose-200 bg-rose-50 text-rose-700 text-xs font-semibold hover:bg-rose-100 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      Cancel Booking
                    </button>
                  )}

                  {booking.status === 'completed' && booking.rating === undefined && (
                    <button
                      type="button"
                      onClick={() => {
                        setRatingTarget(booking);
                        setStars(5);
                        setReviewNote('');
                      }}
                      className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      Rate Session
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Cancel Confirmation Modal */}
      {confirmCancelBooking && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#070B1E]/65 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-2xl bg-white border border-slate-200 shadow-2xl p-6 space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
                <AlertCircle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-display text-lg font-bold text-slate-900">
                  Cancel Session {confirmCancelBooking.id}?
                </h3>
                <p className="text-xs text-slate-600 mt-1">
                  {confirmCancelBooking.skillTitle} · {confirmCancelBooking.slotLabel}
                </p>
              </div>
            </div>

            {(() => {
              const info = calculateCancellationRefund(
                confirmCancelBooking.creditCost,
                confirmCancelBooking.startISO
              );
              return (
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1.5">
                  <p className="font-semibold text-slate-900">
                    Refund Eligible: {info.refundAmount} Credit
                    {info.refundAmount === 1 ? '' : 's'}
                  </p>
                  <p className="text-slate-600">{info.policyLabel}</p>
                  <p className="text-slate-500">
                    This time slot will immediately reopen for other learners.
                  </p>
                </div>
              );
            })()}

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setConfirmCancelBooking(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                Keep Booking
              </button>
              <button
                type="button"
                onClick={handleConfirmCancel}
                className="px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700 cursor-pointer"
              >
                Confirm Cancellation
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Rating Modal (Once per completed session) */}
      {ratingTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#070B1E]/65 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleSubmitRating}
            className="w-full max-w-md rounded-2xl bg-white border border-slate-200 shadow-2xl p-6 space-y-4"
          >
            <div>
              <h3 className="font-display text-lg font-bold text-slate-900">
                Rate Completed Session
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                {ratingTarget.skillTitle} · {ratingTarget.id} (Ratings can be submitted once)
              </p>
            </div>

            <div>
              <p className="text-xs font-semibold text-slate-700 mb-2">
                Select Rating (1–5 Stars)
              </p>
              <div className="flex items-center gap-2">
                {[1, 2, 3, 4, 5].map((val) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setStars(val)}
                    aria-label={`Rate ${val} stars`}
                    className={`p-2 rounded-xl border transition-colors cursor-pointer ${
                      stars >= val
                        ? 'bg-amber-50 border-amber-300 text-amber-500'
                        : 'bg-slate-50 border-slate-200 text-slate-300'
                    }`}
                  >
                    <Star
                      className={`w-5 h-5 ${stars >= val ? 'fill-amber-400' : ''}`}
                    />
                  </button>
                ))}
                <span className="ml-2 font-mono text-sm font-bold text-slate-800">
                  {stars}/5
                </span>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Optional Note for Mentor
              </label>
              <textarea
                rows={2}
                value={reviewNote}
                onChange={(e) => setReviewNote(e.target.value)}
                placeholder="What stood out about this session?"
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs text-slate-800"
              />
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setRatingTarget(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 cursor-pointer"
              >
                Submit Rating
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
