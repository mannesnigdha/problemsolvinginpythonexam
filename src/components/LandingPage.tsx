import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  ChevronDown,
  Infinity as InfinityIcon,
  Menu,
  RotateCcw,
  Sparkles,
  Volume2,
  VolumeX,
  Wind,
  X,
} from 'lucide-react';
import { WorkspaceTab } from '../types';
import { useSkillSwap } from '../context/SkillSwapContext';

const BG_VIDEO =
  'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260511_230229_7c9bc431-46cf-489a-948d-e8144d8eb5d4.mp4';

const ISLAND_VIDEO =
  'https://d2ol7oe51mr4n9.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/175fbbcd-e50a-480c-bab2-ca16d4678322.mp4';

const ISLAND_POSTER =
  'https://d2ol7oe51mr4n9.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/726b168c-da47-4682-a255-cc3e02f89bae.jpg';

interface LandingPageProps {
  onEnterWorkspace: (tab?: WorkspaceTab) => void;
  onOpenVedha: () => void;
}

export function LandingPage({ onEnterWorkspace, onOpenVedha }: LandingPageProps) {
  const { activeMember } = useSkillSwap();
  const [menuOpen, setMenuOpen] = useState(false);
  const [soundWavesOn, setSoundWavesOn] = useState(false);
  const [isReplaying, setIsReplaying] = useState(false);

  const pillRef = useRef<HTMLDivElement | null>(null);
  const hairlineRef = useRef<HTMLDivElement | null>(null);
  const rowGapRef = useRef<HTMLDivElement | null>(null);
  const iconsRef = useRef<HTMLDivElement | null>(null);
  const ruleRef = useRef<HTMLDivElement | null>(null);
  const bgLinesRef = useRef<SVGSVGElement | null>(null);

  const runPillReveal = (reverseFirst = false) => {
    const pill = pillRef.current;
    const hairline = hairlineRef.current;
    const row = rowGapRef.current;
    const icons = iconsRef.current;
    const rule = ruleRef.current;
    const svg = bgLinesRef.current;

    if (!pill || !hairline || !row) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const isMobile = window.innerWidth <= 720;
    const finalWidth = isMobile ? Math.min(window.innerWidth - 56, 300) : 290;
    const finalHeight = isMobile ? Math.round(finalWidth / 1.85) : 145;

    const pillFrames: Keyframe[] = isMobile
      ? [
          { height: '2px', width: `${finalWidth}px`, clipPath: 'inset(0 50%)', offset: 0 },
          { height: '2px', width: `${finalWidth}px`, clipPath: 'inset(0 0%)', offset: 0.14 },
          { height: `${Math.round(finalHeight * 0.14)}px`, width: `${finalWidth}px`, clipPath: 'inset(0 0%)', offset: 0.3 },
          { height: `${Math.round(finalHeight * 0.6)}px`, width: `${finalWidth}px`, clipPath: 'inset(0 0%)', offset: 0.58 },
          { height: `${finalHeight}px`, width: `${finalWidth}px`, clipPath: 'inset(0 0%)', offset: 1 },
        ]
      : [
          { width: '2px', height: `${finalHeight}px`, clipPath: 'inset(50% 0)', offset: 0 },
          { width: '2px', height: `${finalHeight}px`, clipPath: 'inset(0% 0)', offset: 0.14 },
          { width: '26px', height: `${finalHeight}px`, clipPath: 'inset(0% 0)', offset: 0.3 },
          { width: `${finalHeight}px`, height: `${finalHeight}px`, clipPath: 'inset(0% 0)', offset: 0.58 },
          { width: `${finalWidth}px`, height: `${finalHeight}px`, clipPath: 'inset(0% 0)', offset: 1 },
        ];

    const hairlineFrames: Keyframe[] = [
      { opacity: 1, offset: 0 },
      { opacity: 1, offset: 0.14 },
      { opacity: 0, offset: 0.3 },
      { opacity: 0, offset: 1 },
    ];

    const gapFrames: Keyframe[] = [
      { gap: '4px', offset: 0 },
      { gap: '4px', offset: 0.14 },
      { gap: '10px', offset: 0.58 },
      { gap: '18px', offset: 1 },
    ];

    const iconFrames: Keyframe[] = [
      { opacity: 0, offset: 0 },
      { opacity: 0, offset: 0.78 },
      { opacity: 1, offset: 1 },
    ];

    const ruleFrames: Keyframe[] = [
      { transform: 'scaleX(0)', offset: 0 },
      { transform: 'scaleX(0)', offset: 0.4 },
      { transform: 'scaleX(1)', offset: 0.95 },
      { transform: 'scaleX(1)', offset: 1 },
    ];

    const svgFrames: Keyframe[] = [
      { opacity: 0, offset: 0 },
      { opacity: 0, offset: 0.45 },
      { opacity: 0.85, offset: 0.8 },
      { opacity: 0.85, offset: 1 },
    ];

    const playForward = () => {
      pill.animate(pillFrames, {
        duration: 2100,
        easing: 'cubic-bezier(0.45, 0, 0.3, 1)',
        fill: 'forwards',
      });
      hairline.animate(hairlineFrames, { duration: 2100, fill: 'forwards' });
      row.animate(gapFrames, { duration: 2100, fill: 'forwards' });
      icons?.animate(iconFrames, { duration: 2100, fill: 'forwards' });
      rule?.animate(ruleFrames, { duration: 2100, fill: 'forwards' });
      svg?.animate(svgFrames, { duration: 2100, fill: 'forwards' });
    };

    if (!reverseFirst) {
      playForward();
      return;
    }

    setIsReplaying(true);
    const rev = pill.animate(pillFrames, {
      duration: 1200,
      direction: 'reverse',
      easing: 'cubic-bezier(0.5, 0, 0.3, 1)',
      fill: 'forwards',
    });
    hairline.animate(hairlineFrames, { duration: 1200, direction: 'reverse', fill: 'forwards' });
    row.animate(gapFrames, { duration: 1200, direction: 'reverse', fill: 'forwards' });
    icons?.animate(iconFrames, { duration: 1200, direction: 'reverse', fill: 'forwards' });
    rule?.animate(ruleFrames, { duration: 1200, direction: 'reverse', fill: 'forwards' });

    rev.onfinish = () => {
      playForward();
      setTimeout(() => setIsReplaying(false), 2100);
    };
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      runPillReveal(false);
    }, 120);
    return () => clearTimeout(timer);
  }, []);

  const navLinks: Array<{ label: string; tab?: WorkspaceTab; dropdown?: boolean; active?: boolean }> = [
    { label: 'Overview', active: true },
    { label: 'Discover Skills', tab: 'discover', dropdown: true },
    { label: 'Find My Match', tab: 'match' },
    { label: 'Skill DNA', tab: 'dna' },
    { label: 'Mentor Desk', tab: 'mentor' },
  ];

  return (
    <div className="relative w-full min-h-screen overflow-hidden bg-[#070B1A] text-white flex flex-col justify-between">
      {/* Looping full-screen background video */}
      <video
        className="absolute inset-0 w-full h-full object-cover"
        autoPlay
        muted
        loop
        playsInline
        src={BG_VIDEO}
      />

      {/* Measured contrast scrim + soft ambient S-curve architectural lines */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#070B1A]/75 via-[#090F29]/55 to-[#060918]/92 pointer-events-none" />

      <svg
        ref={bgLinesRef}
        viewBox="0 0 1440 900"
        preserveAspectRatio="none"
        aria-hidden="true"
        className="absolute inset-0 w-full h-full pointer-events-none opacity-60"
      >
        {Array.from({ length: 12 }).map((_, idx) => {
          const offset = idx * 85 - 120;
          return (
            <path
              key={idx}
              d={`M ${-120 + offset} 940 C ${240 + offset} 620, ${520 + offset} 340, ${1120 + offset} -60`}
              fill="none"
              stroke="rgba(255,255,255,0.12)"
              strokeWidth={1.2 + (idx % 3) * 0.7}
            />
          );
        })}
      </svg>

      {/* Top Liquid Glass Navbar */}
      <header className="relative z-20 flex items-center justify-between px-5 sm:px-8 py-5">
        <button
          type="button"
          onClick={() => runPillReveal(true)}
          className="flex items-center gap-2 text-white font-display font-semibold text-base tracking-tight whitespace-nowrap shrink-0 cursor-pointer"
        >
          <InfinityIcon size={22} strokeWidth={1.6} />
          <span>SkillSwap</span>
        </button>

        {/* Center Liquid Glass Nav Pill */}
        <nav className="hidden md:flex liquid-glass items-center gap-1 rounded-xl px-2 py-1.5">
          {navLinks.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => (item.tab ? onEnterWorkspace(item.tab) : undefined)}
              className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                item.active
                  ? 'bg-white/15 text-white font-medium'
                  : 'text-white/75 hover:text-white hover:bg-white/5'
              }`}
            >
              <span>{item.label}</span>
              {item.dropdown && <ChevronDown size={13} className="mt-px opacity-80" />}
            </button>
          ))}
        </nav>

        {/* Right CTAs */}
        <div className="hidden md:flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenVedha}
            className="liquid-glass text-white text-sm font-medium px-4 py-2.5 rounded-full hover:bg-white/10 transition-colors flex items-center gap-2 whitespace-nowrap cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 text-indigo-300" />
            <span>Ask Vedha</span>
          </button>
          <button
            type="button"
            onClick={() => onEnterWorkspace('dashboard')}
            className="bg-white text-slate-950 text-sm font-semibold px-4 py-2.5 rounded-full hover:bg-white/90 transition-colors whitespace-nowrap cursor-pointer"
          >
            Open Workspace
          </button>
        </div>

        {/* Mobile menu button */}
        <button
          type="button"
          onClick={() => setMenuOpen((o) => !o)}
          aria-label="Toggle navigation menu"
          className="md:hidden liquid-glass text-white p-2.5 rounded-lg cursor-pointer"
        >
          {menuOpen ? <X size={18} /> : <Menu size={18} />}
        </button>
      </header>

      {/* Mobile Dropdown */}
      {menuOpen && (
        <div className="absolute top-[74px] left-4 right-4 z-30 md:hidden liquid-glass rounded-2xl p-4 flex flex-col gap-1 bg-[#0B1026]/85">
          {navLinks.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => {
                setMenuOpen(false);
                if (item.tab) onEnterWorkspace(item.tab);
              }}
              className="flex items-center justify-between w-full px-4 py-3 rounded-lg text-sm text-white/90 hover:bg-white/10 text-left"
            >
              <span>{item.label}</span>
              <ArrowRight className="w-4 h-4 opacity-60" />
            </button>
          ))}
          <div className="flex gap-2 mt-2 pt-3 border-t border-white/10">
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                onOpenVedha();
              }}
              className="flex-1 liquid-glass text-white text-sm font-medium px-4 py-2.5 rounded-full"
            >
              Ask Vedha
            </button>
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                onEnterWorkspace('dashboard');
              }}
              className="flex-1 bg-white text-black text-sm font-semibold px-4 py-2.5 rounded-full"
            >
              Open App
            </button>
          </div>
        </div>
      )}

      {/* Center Interactive Pill Reveal Showcase */}
      <div className="relative z-10 flex-1 flex flex-col items-center justify-center px-5 py-6">
        <div className="w-full max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
          {/* Left Editorial Hero Block */}
          <div className="lg:col-span-6 text-left">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-medium text-indigo-200/90 mb-4 tracking-wide">
              <span>AI-Powered Peer Learning Ecosystem</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums text-white/90">
                Roll No: 2601010035
              </span>
            </div>

            <h1 className="font-display text-white text-4xl sm:text-5xl lg:text-[3.4rem] font-bold leading-[1.08] tracking-tight mb-5 max-w-xl">
              Teach One Hour. Learn One Hour. Grow Together.
            </h1>

            <p className="text-white/75 text-sm sm:text-base leading-relaxed mb-7 max-w-lg">
              Exchange skills with verified peers using time credits instead of money. Discover your Skill DNA, lock conflict-free calendar slots, and let Vedha guide your next learning leap.
            </p>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onEnterWorkspace('dashboard')}
                className="bg-white text-slate-950 text-sm sm:text-base font-semibold px-6 sm:px-7 py-3 rounded-full hover:bg-white/90 transition-colors flex items-center gap-2 cursor-pointer"
              >
                <span>Enter Workspace</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => onEnterWorkspace('discover')}
                className="liquid-glass text-white text-sm sm:text-base font-medium px-6 py-3 rounded-full hover:bg-white/10 transition-colors cursor-pointer"
              >
                Discover 14 Skills
              </button>

              <button
                type="button"
                disabled={isReplaying}
                onClick={() => runPillReveal(true)}
                className="liquid-glass text-white/90 text-sm font-medium px-4 py-3 rounded-full hover:bg-white/10 transition-colors flex items-center gap-2 disabled:opacity-60 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Replay Reveal</span>
              </button>
            </div>
          </div>

          {/* Right: Stadium Pill Reveal with Floating Island Video */}
          <div className="lg:col-span-6 flex flex-col items-center justify-center">
            <div className="liquid-glass rounded-3xl p-6 sm:p-8 w-full flex flex-col items-center">
              <div
                ref={rowGapRef}
                className="flex flex-col sm:flex-row items-center justify-center gap-4 select-none my-4"
              >
                <span className="font-display font-extrabold text-4xl sm:text-5xl tracking-[-0.045em] leading-[0.85] text-white">
                  SKI
                </span>

                {/* Animated Stadium Pill */}
                <div
                  ref={pillRef}
                  className="relative rounded-full overflow-hidden bg-[#d8d3cf] shrink-0 shadow-2xl ring-1 ring-white/25"
                  style={{ width: '290px', height: '145px' }}
                >
                  <video
                    src={ISLAND_VIDEO}
                    poster={ISLAND_POSTER}
                    autoPlay
                    muted
                    loop
                    playsInline
                    className="absolute inset-0 w-full h-full object-cover object-top"
                  />

                  {/* Hairline grey overlay that fades out 14%-30% */}
                  <div
                    ref={hairlineRef}
                    className="absolute inset-0 bg-[#b9b9b9] pointer-events-none opacity-0"
                  />

                  {/* Tiny crisp icons inside pill ends */}
                  <div
                    ref={iconsRef}
                    className="absolute inset-x-4 bottom-3 flex items-center justify-between text-white/85 z-10"
                  >
                    <Wind className="w-4 h-4 drop-shadow" />
                    <button
                      type="button"
                      onClick={() => setSoundWavesOn((s) => !s)}
                      aria-label={soundWavesOn ? 'Mute ambient visual' : 'Toggle sound wave icon'}
                      className="p-1.5 rounded-full bg-black/25 hover:bg-black/40 transition-colors cursor-pointer"
                    >
                      {soundWavesOn ? (
                        <Volume2 className="w-3.5 h-3.5" />
                      ) : (
                        <VolumeX className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                </div>

                <span className="font-display font-extrabold text-4xl sm:text-5xl tracking-[-0.045em] leading-[0.85] text-white">
                  LL
                </span>
              </div>

              <div className="w-full flex items-center gap-4 mt-4">
                <p className="text-xs text-white/75 leading-relaxed max-w-xs">
                  <span className="text-lg font-semibold text-white mr-1 leading-none">S</span>
                  wap expertise seamlessly across engineering, AI, design, and analytics with live time-credit settlement.
                </p>
                <div
                  ref={ruleRef}
                  className="flex-1 h-px bg-white/30 origin-center"
                />
                <button
                  type="button"
                  onClick={() => onEnterWorkspace('match')}
                  className="bg-white text-slate-950 text-xs font-semibold px-4 py-2 rounded-full whitespace-nowrap hover:bg-white/90 transition-colors cursor-pointer"
                >
                  Find My Match
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Bar: Active Demo Account, Economy Facts & Roll Number */}
      <footer className="relative z-20 px-5 sm:px-8 py-5 border-t border-white/10 bg-[#060918]/60 backdrop-blur-md">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-white/75">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span className="text-white font-medium">
              Demo Session Active: {activeMember.name}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums text-indigo-200">
              {activeMember.credits} Time Credits
            </span>
            <span aria-hidden="true">·</span>
            <span>No login required</span>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span>Competition Entry</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums font-semibold text-white">
              Participant Roll Number: 2601010035
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
