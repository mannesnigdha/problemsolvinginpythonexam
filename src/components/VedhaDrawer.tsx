import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertOctagon,
  ArrowRight,
  Calendar,
  Send,
  Sparkles,
  X,
} from 'lucide-react';
import { useSkillSwap } from '../context/SkillSwapContext';
import { SkillOffer, VedhaChatMessage, WorkspaceTab } from '../types';
import { computeReverseMatchCompatibility, getMentorAverageRating, getOfferAverageRating } from '../utils/skillSwapEngine';

interface VedhaDrawerProps {
  open: boolean;
  initialPrompt?: string;
  onClose: () => void;
  onSelectOffer: (offer: SkillOffer) => void;
  onNavigateTab: (tab: WorkspaceTab) => void;
}

const QUICK_PROMPTS = [
  'Recommend skills for my Skill DNA',
  'Find conflict-free slots on my calendar',
  'Summarize my student skill profile',
  'Who is my best reverse swap match?',
];

export function VedhaDrawer({
  open,
  initialPrompt,
  onClose,
  onSelectOffer,
  onNavigateTab,
}: VedhaDrawerProps) {
  const { state, activeMember } = useSkillSwap();
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<VedhaChatMessage[]>([
    {
      id: 'vedha-welcome',
      role: 'assistant',
      isRelevant: true,
      text: `Hi ${activeMember.name.split(' ')[0]}, I am Vedha—your SkillSwap peer-learning advisor. Ask me for personalized skill recommendations, a breakdown of your Skill DNA profile, or conflict-free calendar slots.`,
      timestampISO: new Date().toISOString(),
    },
  ]);

  const scrollRef = useRef<HTMLDivElement | null>(null);
  const lastInitialRef = useRef<string | undefined>(undefined);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, loading, open]);

  useEffect(() => {
    setMessages((prev) => {
      if (prev.length === 1 && prev[0].id === 'vedha-welcome') {
        return [
          {
            ...prev[0],
            text: `Hi ${activeMember.name.split(' ')[0]}, I am Vedha—your SkillSwap peer-learning advisor. Ask me for personalized skill recommendations, a breakdown of your Skill DNA profile, or conflict-free calendar slots.`,
          },
        ];
      }
      return prev;
    });
  }, [activeMember.id, activeMember.name]);

  const sendToVedha = async (promptText: string) => {
    const trimmed = promptText.trim();
    if (!trimmed || loading) return;

    const userMsg: VedhaChatMessage = {
      id: `usr-${Date.now()}`,
      role: 'user',
      text: trimmed,
      timestampISO: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const myListing = state.reverseListings.find(
        (r) => r.memberId === activeMember.id
      );

      const reverseMatches = myListing
        ? state.reverseListings
            .filter((r) => r.memberId !== activeMember.id)
            .map((r) => {
              const partner = state.members.find((m) => m.id === r.memberId)!;
              const compat = computeReverseMatchCompatibility(myListing, r);
              return {
                partnerName: partner.name,
                wantsToLearn: r.wantsToLearn,
                canTeach: r.canTeach,
                compatibility: compat.score,
              };
            })
            .sort((a, b) => b.compatibility - a.compatibility)
            .slice(0, 4)
        : [];

      const contextPayload = {
        activeMember: {
          id: activeMember.id,
          name: activeMember.name,
          major: activeMember.major,
          credits: activeMember.credits,
          skillsTaught: activeMember.skillsTaught.map((s) => ({
            name: s.name,
            level: s.level,
          })),
          skillsLearning: activeMember.skillsLearning.map((s) => ({
            name: s.name,
            level: s.level,
          })),
          learningInterests: activeMember.learningInterests,
          availability: activeMember.availabilityWindows,
          avgRating: getMentorAverageRating(activeMember.id, state.offers),
          completedSessionsCount: activeMember.completedSessionsCount,
          teachingHours: activeMember.teachingHours,
        },
        offers: state.offers.map((o) => {
          const mentor = state.members.find((m) => m.id === o.mentorId)!;
          return {
            id: o.id,
            title: o.title,
            mentorName: mentor.name,
            category: o.category,
            level: o.level,
            durationMinutes: o.durationMinutes,
            creditCost: o.creditCost,
            rating: getOfferAverageRating(o),
            availableSlots: o.slots
              .filter(
                (s) =>
                  s.bookedByBookingId === null &&
                  new Date(s.startISO).getTime() > Date.now()
              )
              .map((s) => ({
                id: s.id,
                label: s.label,
                day: s.day,
                timeRange: s.timeRange,
              })),
          };
        }),
        upcomingBookings: state.bookings
          .filter(
            (b) =>
              b.status === 'upcoming' &&
              (b.learnerId === activeMember.id || b.mentorId === activeMember.id)
          )
          .map((b) => ({
            id: b.id,
            skillTitle: b.skillTitle,
            mentorName:
              state.members.find((m) => m.id === b.mentorId)?.name ?? 'Mentor',
            slotLabel: b.slotLabel,
            status: b.status,
          })),
        reverseMatches,
      };

      const res = await fetch('/api/vedha', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          history: messages.slice(-6).map((m) => ({ role: m.role, text: m.text })),
          context: contextPayload,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Vedha service returned an error.');
      }

      const aiMsg: VedhaChatMessage = {
        id: `ai-${Date.now()}`,
        role: 'assistant',
        isRelevant: data.isRelevant !== false,
        triggerWarning: data.triggerWarning || '',
        text: data.reply || 'Here is what I found in your SkillSwap workspace.',
        recommendedOfferIds: Array.isArray(data.recommendedOfferIds)
          ? data.recommendedOfferIds
          : [],
        suggestedSlots: Array.isArray(data.suggestedSlots)
          ? data.suggestedSlots
          : [],
        suggestedAction: data.suggestedAction,
        timestampISO: new Date().toISOString(),
      };

      setMessages((prev) => [...prev, aiMsg]);
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Unable to reach Vedha right now.';
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'assistant',
          error: true,
          text: msg,
          timestampISO: new Date().toISOString(),
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open && initialPrompt && initialPrompt !== lastInitialRef.current) {
      lastInitialRef.current = initialPrompt;
      sendToVedha(initialPrompt);
    }
  }, [open, initialPrompt]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendToVedha(input);
  };

  const mapSuggestedTab = (action?: string): WorkspaceTab | null => {
    if (
      action === 'discover' ||
      action === 'match' ||
      action === 'dna' ||
      action === 'wallet' ||
      action === 'sessions' ||
      action === 'mentor'
    ) {
      return action;
    }
    if (action === 'calendar') return 'discover';
    return null;
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex justify-end">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#070B1E]/55 backdrop-blur-xs"
          />

          {/* Drawer Panel */}
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            aria-label="Vedha AI Advisor"
            className="relative z-10 w-full max-w-md bg-[#F6F7FB] h-full shadow-2xl flex flex-col border-l border-slate-200"
          >
            {/* Header */}
            <div className="liquid-glass-navy px-5 py-4 text-white flex items-center justify-between shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center">
                  <Sparkles className="w-4 h-4 text-indigo-300" />
                </div>
                <div>
                  <h2 className="font-display font-bold text-base leading-tight">
                    Vedha
                  </h2>
                  <p className="text-[11px] text-indigo-200">
                    SkillSwap Advisor · Profile & Schedule AI
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close Vedha assistant"
                className="p-2 rounded-lg text-white/75 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Active Context Bar */}
            <div className="px-4 py-2.5 bg-white border-b border-slate-200/80 text-[11px] text-slate-600 flex items-center justify-between shrink-0">
              <span>
                Advising: <strong className="text-slate-900">{activeMember.name}</strong>
              </span>
              <span className="font-mono tabular-nums font-semibold text-indigo-700">
                {activeMember.credits} credits
              </span>
            </div>

            {/* Chat Messages */}
            <div
              ref={scrollRef}
              className="flex-1 overflow-y-auto p-4 space-y-4"
            >
              {messages.map((msg) => {
                const targetTab = mapSuggestedTab(msg.suggestedAction);
                const recOffers = (msg.recommendedOfferIds ?? [])
                  .map((id) => state.offers.find((o) => o.id === id))
                  .filter((o): o is SkillOffer => Boolean(o));

                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${
                      msg.role === 'user' ? 'items-end' : 'items-start'
                    }`}
                  >
                    {/* Off-Topic Guardrail Trigger Message */}
                    {msg.role === 'assistant' && msg.isRelevant === false && (
                      <div
                        role="alert"
                        className="mb-2 w-full rounded-xl bg-amber-50 border border-amber-300 px-3.5 py-2.5 text-xs text-amber-950 flex items-start gap-2.5 shadow-xs"
                      >
                        <AlertOctagon className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                        <div>
                          <p className="font-semibold">Context Guardrail Triggered</p>
                          <p className="mt-0.5 leading-relaxed">
                            {msg.triggerWarning ||
                              'Off-Topic Guardrail Triggered: Vedha only assists with SkillSwap peer learning, skill recommendations, Skill DNA profiles, and smart availability scheduling.'}
                          </p>
                        </div>
                      </div>
                    )}

                    <div
                      className={`max-w-[90%] rounded-2xl px-4 py-3 text-xs sm:text-[13px] leading-relaxed ${
                        msg.role === 'user'
                          ? 'bg-[#0B1026] text-white'
                          : msg.error
                          ? 'bg-rose-50 border border-rose-200 text-rose-900'
                          : 'bg-white border border-slate-200/85 text-slate-800 shadow-xs'
                      }`}
                    >
                      <p className="whitespace-pre-line">{msg.text}</p>

                      {/* Recommended Offers returned by Vedha */}
                      {recOffers.length > 0 && (
                        <div className="mt-3 pt-3 border-t border-slate-100 space-y-2">
                          <p className="text-[11px] font-semibold text-slate-500">
                            Matched Skill Offers
                          </p>
                          {recOffers.map((offer) => (
                            <button
                              key={offer.id}
                              type="button"
                              onClick={() => {
                                onClose();
                                onSelectOffer(offer);
                              }}
                              className="w-full text-left p-2.5 rounded-xl bg-indigo-50/70 hover:bg-indigo-100/70 border border-indigo-200/70 transition-colors flex items-center justify-between gap-2 cursor-pointer"
                            >
                              <div className="min-w-0">
                                <p className="font-semibold text-slate-900 truncate">
                                  {offer.title}
                                </p>
                                <p className="text-[11px] text-slate-600 font-mono tabular-nums">
                                  {offer.creditCost} cr · {offer.durationMinutes} min
                                </p>
                              </div>
                              <ArrowRight className="w-3.5 h-3.5 text-indigo-700 shrink-0" />
                            </button>
                          ))}
                        </div>
                      )}

                      {/* Suggested Calendar Slots returned by Vedha */}
                      {msg.suggestedSlots && msg.suggestedSlots.length > 0 && (
                        <div className="mt-3 pt-3 border-t border-slate-100 space-y-1.5">
                          <p className="text-[11px] font-semibold text-slate-500 flex items-center gap-1">
                            <Calendar className="w-3 h-3 text-indigo-600" />
                            <span>Suggested Time Slots</span>
                          </p>
                          {msg.suggestedSlots.map((slot, i) => (
                            <div
                              key={i}
                              className="text-[11px] px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200/80 text-slate-700"
                            >
                              <span className="font-semibold text-slate-900">
                                {slot.offerTitle}
                              </span>{' '}
                              · {slot.mentorName} ·{' '}
                              <span className="font-mono">{slot.slotLabel}</span>
                            </div>
                          ))}
                        </div>
                      )}

                      {targetTab && (
                        <button
                          type="button"
                          onClick={() => {
                            onNavigateTab(targetTab);
                            onClose();
                          }}
                          className="mt-3 inline-flex items-center gap-1.5 text-[11px] font-semibold text-indigo-700 hover:text-indigo-900 cursor-pointer"
                        >
                          <span>Open {targetTab.toUpperCase()} tab</span>
                          <ArrowRight className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}

              {loading && (
                <div className="flex items-start">
                  <div className="bg-white border border-slate-200/85 rounded-2xl px-4 py-3 text-xs text-slate-500">
                    Vedha is checking your Skill DNA & open slots...
                  </div>
                </div>
              )}
            </div>

            {/* Quick Prompts + Input Form */}
            <div className="p-4 bg-white border-t border-slate-200/80 space-y-3 shrink-0">
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                {QUICK_PROMPTS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    disabled={loading}
                    onClick={() => sendToVedha(q)}
                    className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-indigo-50 text-[11px] font-medium text-slate-700 hover:text-indigo-800 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                  >
                    {q}
                  </button>
                ))}
              </div>

              <form onSubmit={handleSubmit} className="flex items-center gap-2">
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Ask Vedha about skills, matches, or schedule..."
                  className="flex-1 px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
                />
                <button
                  type="submit"
                  disabled={loading || !input.trim()}
                  aria-label="Send message to Vedha"
                  className="p-2.5 rounded-xl bg-[#0B1026] text-white hover:bg-indigo-700 transition-colors disabled:opacity-45 cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
