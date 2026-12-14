import { useState } from 'react';
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Clock,
  Coins,
  Star,
  X,
} from 'lucide-react';
import { SkillOffer } from '../types';
import { useSkillSwap } from '../context/SkillSwapContext';
import { getOfferAverageRating, validateBooking } from '../utils/skillSwapEngine';
import { Avatar } from './Avatar';

interface BookingModalProps {
  offer: SkillOffer | null;
  onClose: () => void;
  onBooked: (bookingId: string, message: string) => void;
}

export function BookingModal({ offer, onClose, onBooked }: BookingModalProps) {
  const { state, activeMember, bookSession } = useSkillSwap();
  const [selectedSlotId, setSelectedSlotId] = useState<string>('');
  const [step, setStep] = useState<'select' | 'review' | 'confirmed'>('select');
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [confirmedId, setConfirmedId] = useState<string>('');

  if (!offer) return null;

  const mentor = state.members.find((m) => m.id === offer.mentorId)!;
  const avgRating = getOfferAverageRating(offer);
  const selectedSlot = offer.slots.find((s) => s.id === selectedSlotId) ?? null;

  const isSelfOffer = offer.mentorId === activeMember.id;
  const activeLearnerBookingsCount = state.bookings.filter(
    (b) => b.learnerId === activeMember.id && b.status === 'upcoming'
  ).length;

  const handleContinueToReview = () => {
    setErrorMsg('');
    if (!selectedSlot) {
      setErrorMsg('Please select an available time slot first.');
      return;
    }
    const check = validateBooking({
      learner: activeMember,
      offer,
      slot: selectedSlot,
      allBookings: state.bookings,
    });
    if (!check.valid) {
      setErrorMsg(check.reason ?? 'Cannot book this slot.');
      return;
    }
    setStep('review');
  };

  const handleConfirm = () => {
    if (!selectedSlot) return;
    const res = bookSession(offer.id, selectedSlot.id);
    if (!res.ok) {
      setErrorMsg(res.message);
      setStep('select');
      return;
    }
    setConfirmedId(res.bookingId ?? '');
    setStep('confirmed');
    onBooked(res.bookingId ?? '', res.message);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#070B1E]/65 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-modal-title"
    >
      <div className="w-full max-w-xl rounded-2xl bg-white border border-slate-200/90 shadow-2xl overflow-hidden">
        {/* Top Modal Header */}
        <div className="px-6 py-5 bg-[#0B1026] text-white flex items-start justify-between gap-4">
          <div>
            <p className="text-xs text-indigo-200 font-medium">
              {offer.category} · {offer.level} · {offer.durationMinutes} min
            </p>
            <h2
              id="booking-modal-title"
              className="font-display text-lg font-semibold mt-1 leading-snug"
            >
              {offer.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close booking dialog"
            className="p-1.5 rounded-lg text-white/70 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6">
          {/* Step Indicator */}
          <div className="flex items-center gap-3 text-xs font-medium text-slate-500 mb-5 pb-4 border-b border-slate-100">
            <span className={step === 'select' ? 'text-indigo-700 font-semibold' : ''}>
              1. Choose Slot
            </span>
            <span aria-hidden="true">·</span>
            <span className={step === 'review' ? 'text-indigo-700 font-semibold' : ''}>
              2. Review Credits
            </span>
            <span aria-hidden="true">·</span>
            <span className={step === 'confirmed' ? 'text-emerald-700 font-semibold' : ''}>
              3. Booking ID
            </span>
          </div>

          {step === 'select' && (
            <div className="space-y-5">
              {/* Mentor row */}
              <div className="flex items-center justify-between gap-4 p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
                <div className="flex items-center gap-3 min-w-0">
                  <Avatar src={mentor.avatarUrl} name={mentor.name} size="md" />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 truncate">
                      {mentor.name}
                    </p>
                    <p className="text-xs text-slate-500 truncate">
                      {mentor.major} · {avgRating > 0 ? `${avgRating}★` : 'New Mentor'}
                    </p>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-sm font-bold text-indigo-700 font-mono tabular-nums">
                    {offer.creditCost} Credit{offer.creditCost > 1 ? 's' : ''}
                  </p>
                  <p className="text-[11px] text-slate-500 font-mono tabular-nums">
                    Your balance: {activeMember.credits}
                  </p>
                </div>
              </div>

              <p className="text-sm text-slate-600 leading-relaxed">{offer.description}</p>

              {/* Key Outcomes */}
              {offer.outcomes.length > 0 && (
                <div>
                  <h3 className="text-xs font-semibold text-slate-700 mb-2">
                    What you will cover
                  </h3>
                  <ul className="space-y-1.5 text-xs text-slate-600">
                    {offer.outcomes.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-indigo-600 shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Slot Selection */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-xs font-semibold text-slate-700">
                    Select an available time slot
                  </h3>
                  <span className="text-[11px] text-slate-500 font-mono tabular-nums">
                    Active bookings: {activeLearnerBookingsCount}/3
                  </span>
                </div>

                {isSelfOffer && (
                  <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start gap-2 mb-3">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
                    <span>
                      You created this skill offer. Self-booking is disabled—switch demo members to book as a learner.
                    </span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-52 overflow-y-auto pr-1">
                  {offer.slots.map((slot) => {
                    const check = validateBooking({
                      learner: activeMember,
                      offer,
                      slot,
                      allBookings: state.bookings,
                    });
                    const isBooked = slot.bookedByBookingId !== null;
                    const isPast = new Date(slot.startISO).getTime() <= Date.now();
                    const disabled = isBooked || isPast || isSelfOffer;
                    const selected = selectedSlotId === slot.id;

                    return (
                      <button
                        key={slot.id}
                        type="button"
                        disabled={disabled}
                        onClick={() => {
                          setSelectedSlotId(slot.id);
                          setErrorMsg(check.valid ? '' : check.reason ?? '');
                        }}
                        className={`text-left p-3 rounded-xl border transition-all text-xs cursor-pointer disabled:cursor-not-allowed ${
                          selected
                            ? 'border-indigo-600 bg-indigo-50/70 text-indigo-950 ring-1 ring-indigo-600'
                            : disabled
                            ? 'border-slate-200 bg-slate-50 text-slate-400 opacity-75'
                            : 'border-slate-200 hover:border-indigo-300 bg-white text-slate-800'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 font-medium">
                          <span className="flex items-center gap-1.5">
                            <Calendar className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                            <span>{slot.label}</span>
                          </span>
                        </div>
                        <p className="mt-1 text-[11px] font-mono tabular-nums text-slate-500">
                          {isBooked
                            ? 'Booked'
                            : isPast
                            ? 'Past slot'
                            : !check.valid
                            ? 'Conflict / Limit'
                            : 'Available'}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {errorMsg && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={isSelfOffer || !selectedSlot}
                  onClick={handleContinueToReview}
                  className="px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 transition-colors disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
                >
                  Review Booking
                </button>
              </div>
            </div>
          )}

          {step === 'review' && selectedSlot && (
            <div className="space-y-5">
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Mentor</span>
                  <span className="font-semibold text-slate-900">{mentor.name}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Scheduled Slot</span>
                  <span className="font-medium text-slate-900 flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-indigo-600" />
                    {selectedSlot.label}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Session Cost</span>
                  <span className="font-mono tabular-nums font-semibold text-indigo-700 flex items-center gap-1">
                    <Coins className="w-3.5 h-3.5" />
                    {offer.creditCost} Credits
                  </span>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-slate-200">
                  <span className="text-slate-500">Remaining Balance After Booking</span>
                  <span className="font-mono tabular-nums font-bold text-slate-900">
                    {activeMember.credits - offer.creditCost} Credits
                  </span>
                </div>
              </div>

              <p className="text-xs text-slate-500 leading-relaxed">
                Cancellation policy: Full refund if cancelled 2+ hours before start time; 50% rounded down within 2 hours. Credits are released to the mentor only after session completion.
              </p>

              <div className="flex items-center justify-between gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setStep('select')}
                  className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                >
                  Back to Slots
                </button>
                <button
                  type="button"
                  onClick={handleConfirm}
                  className="px-6 py-2.5 rounded-xl bg-[#0B1026] text-white text-sm font-semibold hover:bg-indigo-700 transition-colors cursor-pointer"
                >
                  Confirm Booking
                </button>
              </div>
            </div>
          )}

          {step === 'confirmed' && selectedSlot && (
            <div className="py-4 text-center space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs font-medium text-emerald-700">
                  Booking Confirmed
                </p>
                <h3 className="font-display text-xl font-bold text-slate-900 mt-1">
                  {offer.title}
                </h3>
                <p className="text-sm text-slate-500 mt-1">
                  With {mentor.name} · {selectedSlot.label}
                </p>
              </div>

              <div className="inline-flex items-center gap-3 px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 font-mono text-sm tabular-nums text-slate-900">
                <span className="text-slate-500">Booking ID:</span>
                <span className="font-bold text-indigo-700">{confirmedId}</span>
              </div>

              <div className="pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-6 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 transition-colors cursor-pointer"
                >
                  Done
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
