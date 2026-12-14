import { useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, Coins, RotateCcw, Wallet } from 'lucide-react';
import { useSkillSwap } from '../../context/SkillSwapContext';
import { TransactionType } from '../../types';

export function CreditWalletView() {
  const { state, activeMember } = useSkillSwap();
  const [filter, setFilter] = useState<'all' | TransactionType>('all');

  const memberTxs = state.transactions
    .filter((t) => t.memberId === activeMember.id)
    .sort(
      (a, b) =>
        new Date(b.createdAtISO).getTime() - new Date(a.createdAtISO).getTime()
    );

  const earnedTotal = memberTxs
    .filter((t) => t.type === 'mentor_earning')
    .reduce((sum, t) => sum + t.amount, 0);

  const spentTotal = memberTxs
    .filter((t) => t.type === 'booking_deduction')
    .reduce((sum, t) => sum + Math.abs(t.amount), 0);

  const refundedTotal = memberTxs
    .filter((t) => t.type === 'cancellation_refund')
    .reduce((sum, t) => sum + t.amount, 0);

  const filteredTxs =
    filter === 'all' ? memberTxs : memberTxs.filter((t) => t.type === filter);

  // Build chronological cumulative balance trajectory for SVG chart
  const chronological = [...memberTxs].reverse();
  let running = 0;
  const points = chronological.map((tx, idx) => {
    running += tx.amount;
    return {
      idx,
      label: tx.type.replace('_', ' '),
      balance: running,
      amount: tx.amount,
    };
  });
  const maxBal = Math.max(...points.map((p) => p.balance), 12);

  const typeLabel: Record<TransactionType, string> = {
    initial_grant: 'Starting Balance',
    booking_deduction: 'Booking Deduction',
    cancellation_refund: 'Cancellation Refund',
    mentor_earning: 'Mentor Earning',
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900">
          Credit Wallet
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Every student begins with 10 time credits. Earn credits by mentoring and spend 1–5 credits per peer session.
        </p>
      </div>

      {/* Top Wallet Hero + Summary Cards */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 liquid-glass-navy rounded-2xl p-6 text-white flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-indigo-200">
              Available Time Credits
            </span>
            <Wallet className="w-5 h-5 text-indigo-300" />
          </div>

          <div className="my-5">
            <p className="font-display text-5xl font-extrabold font-mono tabular-nums tracking-tight">
              {activeMember.credits}
            </p>
            <p className="text-xs text-indigo-200/85 mt-2">
              Active Account: {activeMember.name} ({activeMember.handle})
            </p>
          </div>

          <div className="pt-4 border-t border-white/15 flex items-center justify-between text-xs text-indigo-100/80">
            <span>Initial grant: 10 credits</span>
            <span>No monetary fees</span>
          </div>
        </div>

        <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white rounded-2xl border border-slate-200/85 p-5 flex flex-col justify-between">
            <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
              <span>Credits Earned</span>
              <ArrowDownLeft className="w-4 h-4 text-emerald-600" />
            </div>
            <p className="font-display text-3xl font-bold text-emerald-700 font-mono tabular-nums mt-3">
              +{earnedTotal}
            </p>
            <p className="text-xs text-slate-500 mt-2">From completed mentor hours</p>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/85 p-5 flex flex-col justify-between">
            <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
              <span>Credits Spent</span>
              <ArrowUpRight className="w-4 h-4 text-indigo-600" />
            </div>
            <p className="font-display text-3xl font-bold text-slate-900 font-mono tabular-nums mt-3">
              -{spentTotal}
            </p>
            <p className="text-xs text-slate-500 mt-2">Across booked peer sessions</p>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/85 p-5 flex flex-col justify-between">
            <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
              <span>Refunds Received</span>
              <RotateCcw className="w-4 h-4 text-violet-600" />
            </div>
            <p className="font-display text-3xl font-bold text-violet-700 font-mono tabular-nums mt-3">
              +{refundedTotal}
            </p>
            <p className="text-xs text-slate-500 mt-2">100% (&ge;2h) · 50% (&lt;2h)</p>
          </div>
        </div>
      </section>

      {/* Balance Trajectory Chart */}
      <section className="bg-white rounded-2xl border border-slate-200/85 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h2 className="font-display text-base font-bold text-slate-900">
              Credit Balance Trajectory
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Running balance across your chronological wallet ledger
            </p>
          </div>
          <span className="text-xs font-mono tabular-nums text-indigo-700 font-semibold flex items-center gap-1.5">
            <Coins className="w-3.5 h-3.5" />
            <span>{points.length} ledger events</span>
          </span>
        </div>

        {points.length > 1 ? (
          <div className="w-full overflow-x-auto">
            <svg viewBox="0 0 640 160" className="w-full min-w-[460px] h-40">
              {[0.25, 0.5, 0.75, 1].map((g) => (
                <line
                  key={g}
                  x1="20"
                  x2="620"
                  y1={140 - g * 110}
                  y2={140 - g * 110}
                  stroke="#F1F5F9"
                  strokeWidth="1"
                />
              ))}
              <polyline
                fill="none"
                stroke="#4F46E5"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                points={points
                  .map((p, i) => {
                    const x =
                      24 + (i / Math.max(1, points.length - 1)) * (616 - 24);
                    const y = 140 - (p.balance / maxBal) * 110;
                    return `${x},${y}`;
                  })
                  .join(' ')}
              />
              {points.map((p, i) => {
                const x = 24 + (i / Math.max(1, points.length - 1)) * (616 - 24);
                const y = 140 - (p.balance / maxBal) * 110;
                return (
                  <g key={i}>
                    <circle
                      cx={x}
                      cy={y}
                      r="4.5"
                      fill={p.amount >= 0 ? '#4F46E5' : '#8B5CF6'}
                      stroke="#FFFFFF"
                      strokeWidth="1.5"
                    />
                    <text
                      x={x}
                      y={y - 10}
                      textAnchor="middle"
                      className="fill-slate-600 text-[10px] font-mono tabular-nums"
                    >
                      {p.balance}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        ) : (
          <p className="text-xs text-slate-500 py-6 text-center">
            Book or teach a session to plot your credit balance curve.
          </p>
        )}
      </section>

      {/* Complete Transaction Ledger */}
      <section className="bg-white rounded-2xl border border-slate-200/85 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="font-display text-base font-bold text-slate-900">
            Transaction Ledger
          </h2>
          <div className="flex items-center gap-1.5 overflow-x-auto">
            {(
              [
                ['all', 'All'],
                ['mentor_earning', 'Mentor Earnings'],
                ['booking_deduction', 'Bookings'],
                ['cancellation_refund', 'Refunds'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer transition-colors ${
                  filter === key
                    ? 'bg-[#0B1026] text-white'
                    : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 text-[11px] font-semibold text-slate-500 bg-slate-50/70">
                <th className="py-3 px-5">Date</th>
                <th className="py-3 px-4">Type</th>
                <th className="py-3 px-4">Description & Session</th>
                <th className="py-3 px-4">Booking ID</th>
                <th className="py-3 px-5 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filteredTxs.map((tx) => (
                <tr key={tx.id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="py-3.5 px-5 font-mono tabular-nums text-slate-500 whitespace-nowrap">
                    {new Date(tx.createdAtISO).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    })}
                  </td>
                  <td className="py-3.5 px-4 font-medium text-slate-800 whitespace-nowrap">
                    {typeLabel[tx.type]}
                  </td>
                  <td className="py-3.5 px-4 text-slate-700 min-w-[220px]">
                    {tx.description}
                  </td>
                  <td className="py-3.5 px-4 font-mono tabular-nums text-indigo-700 whitespace-nowrap">
                    {tx.bookingId ?? '—'}
                  </td>
                  <td
                    className={`py-3.5 px-5 text-right font-mono tabular-nums font-bold whitespace-nowrap ${
                      tx.amount >= 0 ? 'text-emerald-700' : 'text-slate-900'
                    }`}
                  >
                    {tx.amount >= 0 ? `+${tx.amount}` : tx.amount} cr
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
