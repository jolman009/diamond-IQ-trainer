import React, { useMemo, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ArrowRight,
  BarChart3,
  Brain,
  Building2,
  CheckCircle2,
  ClipboardList,
  Flame,
  Lightbulb,
  ListChecks,
  RotateCcw,
  Target,
  Timer,
  Trophy,
  Users,
  WifiOff,
  XCircle,
} from 'lucide-react';
import clsx from 'clsx';
import { DiamondIQLogo } from '@/components/DiamondIQLogo';
import { useAuth } from '@/contexts/AuthContext';
import { STARTER_DATASET } from '@/data/starterDataset';

/**
 * LandingPage (public, at /welcome)
 *
 * The marketing page for signed-out visitors. Signed-in users are sent
 * straight to the app. Sections:
 *   1. Sticky nav with logo and sign in / sign up
 *   2. Hero with a real, playable sample scenario
 *   3. Proof strip (what's in the app today)
 *   4. For players
 *   5. For coaches and clubs (team tools, some still rolling out)
 *   6. How it works
 *   7. Final call to action + footer
 */

const SIGNUP_PATH = '/login?mode=signup';
const SIGNIN_PATH = '/login';
const SAMPLE_SCENARIO_ID = 'baseball-003';

// Shared fade-up animation; turned off when the visitor prefers reduced motion.
const useFadeUp = () => {
  const reduce = useReducedMotion();
  return (delay = 0) =>
    reduce
      ? {}
      : {
          initial: { opacity: 0, y: 24 },
          whileInView: { opacity: 1, y: 0 },
          viewport: { once: true, margin: '-60px' },
          transition: { duration: 0.6, delay, ease: [0.16, 1, 0.3, 1] as const },
        };
};

/* ------------------------------------------------------------------ */
/* Small building blocks                                               */
/* ------------------------------------------------------------------ */

const PrimaryCta: React.FC<{ to: string; children: React.ReactNode; className?: string }> = ({
  to,
  children,
  className,
}) => (
  <Link
    to={to}
    className={clsx(
      'inline-flex items-center justify-center gap-2 rounded-xl bg-brand-electric px-6 py-3.5',
      'font-semibold !text-brand-navy shadow-[0_8px_30px_rgba(41,182,246,0.35)] transition',
      'hover:-translate-y-0.5 hover:bg-sky-300 focus-visible:outline focus-visible:outline-2',
      'focus-visible:outline-offset-2 focus-visible:outline-brand-ice',
      className
    )}
  >
    {children}
  </Link>
);

const SecondaryCta: React.FC<{ to: string; children: React.ReactNode; className?: string }> = ({
  to,
  children,
  className,
}) => (
  <Link
    to={to}
    className={clsx(
      'inline-flex items-center justify-center gap-2 rounded-xl border border-white/20 px-6 py-3.5',
      'font-semibold text-white transition hover:border-brand-electric/70 hover:bg-white/5',
      'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-ice',
      className
    )}
  >
    {children}
  </Link>
);

const SectionHeading: React.FC<{ eyebrow: string; title: string; body?: string; id?: string }> = ({
  eyebrow,
  title,
  body,
  id,
}) => (
  <div className="mx-auto max-w-2xl text-center">
    <p className="text-sm font-semibold uppercase tracking-[0.2em] text-brand-electric">{eyebrow}</p>
    <h2 id={id} className="mt-3 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
      {title}
    </h2>
    {body && <p className="mt-4 text-lg leading-relaxed text-slate-300">{body}</p>}
  </div>
);

const FeatureCard: React.FC<{
  icon: React.ElementType;
  title: string;
  body: string;
  badge?: string;
}> = ({ icon: Icon, title, body, badge }) => (
  <div className="group relative h-full rounded-2xl border border-white/10 bg-white/[0.03] p-6 transition hover:border-brand-electric/40 hover:bg-white/[0.05]">
    <div className="flex items-start justify-between gap-3">
      <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-brand-blue/20 text-brand-electric ring-1 ring-brand-electric/30">
        <Icon className="h-5 w-5" aria-hidden />
      </span>
      {badge && (
        <span className="rounded-full border border-amber-300/30 bg-amber-300/10 px-2.5 py-1 text-xs font-medium text-amber-200">
          {badge}
        </span>
      )}
    </div>
    <h3 className="mt-5 text-lg font-bold text-white">{title}</h3>
    <p className="mt-2 leading-relaxed text-slate-300">{body}</p>
  </div>
);

/* ------------------------------------------------------------------ */
/* Hero: playable sample scenario                                      */
/* ------------------------------------------------------------------ */

type Tier = 'best' | 'ok' | 'bad';

const tierStyle: Record<Tier, { label: string; ring: string; text: string; Icon: React.ElementType }> = {
  best: { label: 'Best play', ring: 'border-emerald-400/70 bg-emerald-400/10', text: 'text-emerald-300', Icon: CheckCircle2 },
  ok: { label: 'Gets an out, misses the best play', ring: 'border-amber-300/70 bg-amber-300/10', text: 'text-amber-200', Icon: Target },
  bad: { label: 'Wrong call', ring: 'border-rose-400/70 bg-rose-400/10', text: 'text-rose-300', Icon: XCircle },
};

const SampleScenario: React.FC = () => {
  const scenario = useMemo(
    () => STARTER_DATASET.scenarios.find((s) => s.id === SAMPLE_SCENARIO_ID) ?? STARTER_DATASET.scenarios[0],
    []
  );
  const [picked, setPicked] = useState<Tier | null>(null);

  if (!scenario) return null;

  // Fixed, non-obvious order so the best answer is not always first.
  const options: { tier: Tier; label: string; cue: string }[] = [
    { tier: 'ok', label: scenario.ok.label, cue: scenario.ok.coaching_cue },
    { tier: 'best', label: scenario.best.label, cue: scenario.best.coaching_cue },
    { tier: 'bad', label: scenario.bad.label, cue: scenario.bad.coaching_cue },
  ];
  const chosen = options.find((o) => o.tier === picked);
  const outsText = `${scenario.outs} out${scenario.outs === 1 ? '' : 's'}`;
  const runnersText = scenario.runners.length
    ? `Runner${scenario.runners.length > 1 ? 's' : ''} on ${scenario.runners.join(', ').toUpperCase()}`
    : 'Bases empty';

  return (
    <div className="glass-dark relative w-full max-w-md rounded-2xl border border-brand-electric/30 p-5 shadow-[0_20px_60px_rgba(3,10,25,0.6)] sm:p-6">
      <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider">
        <span className="text-brand-electric">Try one now</span>
        <span className="flex items-center gap-1.5 text-slate-400">
          <Timer className="h-3.5 w-3.5" aria-hidden /> Game situation
        </span>
      </div>

      <div className="mt-3 flex flex-wrap gap-2 text-xs">
        <span className="rounded-md bg-white/10 px-2 py-1 text-slate-200">{outsText}</span>
        <span className="rounded-md bg-white/10 px-2 py-1 text-slate-200">{runnersText}</span>
        <span className="rounded-md bg-white/10 px-2 py-1 text-slate-200">You&apos;re at {scenario.position?.toUpperCase()}</span>
      </div>

      <p className="mt-4 text-slate-300">{scenario.description}</p>
      <p className="mt-3 text-lg font-bold text-white" id="sample-question">
        {scenario.question}
      </p>

      <div className="mt-4 space-y-2.5" role="group" aria-labelledby="sample-question">
        {options.map((o) => {
          const isPicked = picked === o.tier;
          const reveal = picked !== null;
          return (
            <button
              key={o.tier}
              type="button"
              onClick={() => setPicked(o.tier)}
              disabled={reveal}
              aria-pressed={isPicked}
              className={clsx(
                'w-full rounded-xl border px-4 py-3 text-left font-medium transition',
                'focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-ice',
                !reveal && 'border-white/15 bg-white/[0.04] text-white hover:border-brand-electric/60 hover:bg-brand-electric/10',
                reveal && (isPicked || o.tier === 'best') && tierStyle[o.tier].ring,
                reveal && !isPicked && o.tier !== 'best' && 'border-white/10 opacity-50',
                reveal && 'cursor-default text-white'
              )}
            >
              {o.label}
            </button>
          );
        })}
      </div>

      <div aria-live="polite" className="min-h-[1px]">
        {chosen && (
          <div className="mt-4 rounded-xl bg-white/[0.04] p-4">
            <p className={clsx('flex items-center gap-2 font-bold', tierStyle[chosen.tier].text)}>
              {React.createElement(tierStyle[chosen.tier].Icon, { className: 'h-5 w-5', 'aria-hidden': true })}
              {tierStyle[chosen.tier].label}
            </p>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">
              <span className="font-semibold text-white">Coach&apos;s cue: </span>
              {chosen.cue}
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <PrimaryCta to={SIGNUP_PATH} className="px-4 py-2.5 text-sm">
                Keep training free <ArrowRight className="h-4 w-4" aria-hidden />
              </PrimaryCta>
              <button
                type="button"
                onClick={() => setPicked(null)}
                className="inline-flex items-center gap-1.5 text-sm text-slate-400 hover:text-white"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden /> Try again
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Coach dashboard preview (illustrative)                              */
/* ------------------------------------------------------------------ */

const CoachPreview: React.FC = () => {
  const players = [
    { name: 'Maya R.', pos: 'SS', score: 92 },
    { name: 'Jordan T.', pos: '2B', score: 78 },
    { name: 'Eli K.', pos: 'CF', score: 64 },
    { name: 'Sam P.', pos: '3B', score: 41 },
  ];
  return (
    <div
      className="glass-dark rounded-2xl border border-white/10 p-5 shadow-[0_20px_60px_rgba(3,10,25,0.6)] sm:p-6"
      aria-label="Example coach dashboard"
    >
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs uppercase tracking-wider text-slate-400">14U Blue · Quiz results</p>
          <p className="mt-1 font-bold text-white">Runners on 1st &amp; 3rd</p>
        </div>
        <span className="rounded-full bg-white/10 px-2.5 py-1 text-xs text-slate-300">Example</span>
      </div>

      <ul className="mt-5 space-y-3">
        {players.map((p) => (
          <li key={p.name} className="flex items-center gap-3">
            <span className="w-24 shrink-0 text-sm text-slate-200">{p.name}</span>
            <span className="w-8 shrink-0 text-xs text-slate-400">{p.pos}</span>
            <span className="h-2 flex-1 overflow-hidden rounded-full bg-white/10">
              <span
                className={clsx(
                  'block h-full rounded-full',
                  p.score >= 75 ? 'bg-brand-electric' : p.score >= 55 ? 'bg-amber-300' : 'bg-rose-400'
                )}
                style={{ width: `${p.score}%` }}
              />
            </span>
            <span className="w-10 shrink-0 text-right text-sm font-semibold text-white">{p.score}%</span>
          </li>
        ))}
      </ul>

      <div className="mt-6 rounded-xl border border-brand-electric/25 bg-brand-blue/10 p-4">
        <p className="flex items-center gap-2 text-sm font-semibold text-brand-ice">
          <Lightbulb className="h-4 w-4" aria-hidden /> Suggested for Thursday&apos;s practice
        </p>
        <ul className="mt-2 space-y-1.5 text-sm text-slate-300">
          <li>• 15 min: first-and-third defense, live runners</li>
          <li>• 10 min: cutoff communication from the outfield</li>
          <li>• Re-quiz 3 players on force vs. tag plays</li>
        </ul>
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

export const LandingPage: React.FC = () => {
  const { isAuthenticated, isLoading } = useAuth();
  const fadeUp = useFadeUp();
  const scenarioCount = STARTER_DATASET.scenarios.length;
  // Round down to a tidy "40+" style number.
  const scenarioLabel = `${Math.max(10, Math.floor(scenarioCount / 10) * 10)}+`;

  // Signed-in users skip the marketing page and go straight to training.
  if (!isLoading && isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  const navLinks = [
    { href: '#players', label: 'Players' },
    { href: '#coaches', label: 'Coaches & clubs' },
    { href: '#how', label: 'How it works' },
  ];

  return (
    <div className="min-h-screen bg-brand-navy text-white">
      {/* Skip link for keyboard users */}
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:!text-brand-navy"
      >
        Skip to content
      </a>

      {/* ---------------- Nav ---------------- */}
      <header className="sticky top-0 z-50 border-b border-white/10 bg-brand-navy/80 backdrop-blur-md">
        <nav className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6" aria-label="Main">
          <Link to="/welcome" aria-label="Diamond IQ home" className="shrink-0">
            <DiamondIQLogo variant="horizontal" height={56} className="h-11 w-auto sm:h-14" />
          </Link>
          <ul className="hidden items-center gap-8 text-sm font-medium text-slate-300 md:flex">
            {navLinks.map((l) => (
              <li key={l.href}>
                <a href={l.href} className="transition hover:text-white">
                  {l.label}
                </a>
              </li>
            ))}
          </ul>
          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              to={SIGNIN_PATH}
              className="rounded-lg px-3 py-2 text-sm font-semibold text-slate-200 transition hover:bg-white/5 hover:text-white"
            >
              Sign in
            </Link>
            <Link
              to={SIGNUP_PATH}
              className="rounded-lg bg-brand-electric px-3.5 py-2 text-sm font-semibold !text-brand-navy transition hover:bg-sky-300"
            >
              Get started
            </Link>
          </div>
        </nav>
      </header>

      <main id="main">
        {/* ---------------- Hero ---------------- */}
        <section className="relative overflow-hidden" aria-labelledby="hero-title">
          {/* Background: grid dots + glow */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 opacity-60"
            style={{
              backgroundImage: 'radial-gradient(rgba(41,182,246,0.12) 1px, transparent 1px)',
              backgroundSize: '36px 36px',
              maskImage: 'radial-gradient(ellipse at 70% 40%, black 30%, transparent 75%)',
              WebkitMaskImage: 'radial-gradient(ellipse at 70% 40%, black 30%, transparent 75%)',
            }}
          />
          <div
            aria-hidden
            className="pointer-events-none absolute -right-40 -top-40 h-[560px] w-[560px] rounded-full bg-brand-blue/25 blur-[120px]"
          />

          <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 pb-20 pt-12 sm:px-6 md:pt-20 lg:items-start lg:grid-cols-[1.05fr_1fr] lg:gap-8 lg:pb-28">
            <motion.div {...fadeUp(0)} className="lg:pt-6">
              <p className="inline-flex items-center gap-2 rounded-full border border-brand-electric/30 bg-brand-electric/10 px-3 py-1 text-sm font-medium text-brand-ice">
                <span className="h-1.5 w-1.5 rounded-full bg-brand-electric" aria-hidden />
                Baseball &amp; softball · Free to start
              </p>
              <h1
                id="hero-title"
                className="mt-6 text-5xl font-extrabold uppercase leading-[0.95] tracking-tight text-white sm:text-6xl lg:text-7xl"
              >
                Train your
                <br />
                baseball <span className="text-brand-electric">IQ</span>
              </h1>
              <div className="mt-6 h-1 w-24 rounded-full bg-brand-electric" aria-hidden />
              <p className="mt-6 max-w-xl text-lg leading-relaxed text-slate-300 sm:text-xl">
                Know the play before the ball is hit. Players drill real game situations that adapt to what they
                miss. Coaches see who&apos;s ready and what to work on at the next practice.
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <PrimaryCta to={SIGNUP_PATH}>
                  Create free account <ArrowRight className="h-5 w-5" aria-hidden />
                </PrimaryCta>
                <SecondaryCta to={SIGNIN_PATH}>I already have an account</SecondaryCta>
              </div>
              <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-400">
                <li className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-brand-electric" aria-hidden /> No credit card
                </li>
                <li className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-brand-electric" aria-hidden /> Works offline
                </li>
                <li className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-brand-electric" aria-hidden /> Phone, tablet or laptop
                </li>
              </ul>
            </motion.div>

            <motion.div {...fadeUp(0.15)} className="relative flex justify-center lg:justify-end">
              <img
                src="/brand/hero-field.webp"
                alt=""
                aria-hidden
                width={1100}
                height={987}
                className="pointer-events-none absolute -top-10 left-1/2 w-[130%] max-w-none -translate-x-1/2 opacity-50 sm:w-[110%] lg:left-auto lg:right-[-12%] lg:translate-x-0"
              />
              <div className="relative">
                <SampleScenario />
              </div>
            </motion.div>
          </div>
        </section>

        {/* ---------------- Proof strip ---------------- */}
        <section aria-label="What's inside" className="border-y border-white/10 bg-brand-deep/60">
          <dl className="mx-auto grid max-w-6xl grid-cols-2 gap-6 px-4 py-8 sm:px-6 md:grid-cols-4">
            {[
              { k: scenarioLabel, v: 'coached game situations' },
              { k: '3', v: 'answer tiers: best, OK, wrong' },
              { k: 'Smart', v: 'review brings back what you miss' },
              { k: '2 sports', v: 'baseball and softball' },
            ].map((s) => (
              <div key={s.v} className="text-center md:text-left">
                <dt className="text-2xl font-extrabold text-white sm:text-3xl">{s.k}</dt>
                <dd className="mt-1 text-sm text-slate-400">{s.v}</dd>
              </div>
            ))}
          </dl>
        </section>

        {/* ---------------- Players ---------------- */}
        <section id="players" className="scroll-mt-20 px-4 py-20 sm:px-6 lg:py-28" aria-labelledby="players-title">
          <div className="mx-auto max-w-6xl">
            <motion.div {...fadeUp(0)}>
              <SectionHeading
                id="players-title"
                eyebrow="For players"
                title="Reps for your brain, not just your arm"
                body="Short drills you can run anywhere. Every answer comes with a coach's cue, so you learn the why, not just the what."
              />
            </motion.div>
            <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {[
                {
                  icon: Brain,
                  title: 'Adapts to you',
                  body: 'Spaced repetition brings back the situations you miss and spaces out the ones you know.',
                },
                {
                  icon: ListChecks,
                  title: 'Best, OK or wrong',
                  body: 'Real plays have more than one answer. See which call is best and why the others cost you.',
                },
                {
                  icon: Flame,
                  title: 'Streaks and progress',
                  body: 'Track accuracy by situation and keep your streak alive. Climb the leaderboard.',
                },
                {
                  icon: WifiOff,
                  title: 'Works offline',
                  body: 'Drill on the bus or in the dugout. Progress syncs when you are back online.',
                },
              ].map((f, i) => (
                <motion.div key={f.title} {...fadeUp(0.05 * i)}>
                  <FeatureCard {...f} />
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* ---------------- Coaches & clubs ---------------- */}
        <section
          id="coaches"
          className="scroll-mt-20 border-t border-white/10 bg-gradient-to-b from-brand-deep/70 to-brand-navy px-4 py-20 sm:px-6 lg:py-28"
          aria-labelledby="coaches-title"
        >
          <div className="mx-auto grid max-w-6xl items-center gap-12 lg:grid-cols-2">
            <motion.div {...fadeUp(0)}>
              <p className="text-sm font-semibold uppercase tracking-[0.2em] text-brand-electric">
                For coaches &amp; clubs
              </p>
              <h2 id="coaches-title" className="mt-3 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
                See who knows the play before game day
              </h2>
              <p className="mt-4 text-lg leading-relaxed text-slate-300">
                Give your club one home for every team. Assign the situations that matter, see the results by player
                and position, and walk into practice knowing what to work on.
              </p>
              <ul className="mt-8 space-y-5">
                {[
                  {
                    icon: Building2,
                    title: 'One account for the whole club',
                    body: 'Set up your club, add teams, and invite coaches and players.',
                  },
                  {
                    icon: ClipboardList,
                    title: 'Assign scenario quizzes',
                    body: 'Pick situations like bunt defense or first and third, then send them to a team.',
                  },
                  {
                    icon: BarChart3,
                    title: 'Results you can act on',
                    body: 'See who got it, who did not, and which situations the whole team keeps missing.',
                  },
                  {
                    icon: Lightbulb,
                    title: 'Practice plan suggestions',
                    body: 'Quiz misses turn into suggested drills for your next practice.',
                  },
                ].map(({ icon: Icon, title, body }) => (
                  <li key={title} className="flex gap-4">
                    <span className="mt-0.5 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-blue/20 text-brand-electric ring-1 ring-brand-electric/30">
                      <Icon className="h-5 w-5" aria-hidden />
                    </span>
                    <div>
                      <p className="font-bold text-white">{title}</p>
                      <p className="mt-1 text-slate-300">{body}</p>
                    </div>
                  </li>
                ))}
              </ul>
              <p className="mt-8 inline-flex items-center gap-2 rounded-lg border border-amber-300/30 bg-amber-300/10 px-3 py-2 text-sm text-amber-100">
                <Users className="h-4 w-4" aria-hidden />
                Team tools are rolling out now. Create an account to get early access.
              </p>
            </motion.div>
            <motion.div {...fadeUp(0.1)}>
              <CoachPreview />
            </motion.div>
          </div>
        </section>

        {/* ---------------- How it works ---------------- */}
        <section id="how" className="scroll-mt-20 px-4 py-20 sm:px-6 lg:py-28" aria-labelledby="how-title">
          <div className="mx-auto max-w-6xl">
            <motion.div {...fadeUp(0)}>
              <SectionHeading id="how-title" eyebrow="How it works" title="Three steps, a few minutes a day" />
            </motion.div>
            <ol className="mt-14 grid gap-5 md:grid-cols-3">
              {[
                {
                  n: '1',
                  title: 'Read the situation',
                  body: 'Outs, runners, where the ball is going and which position you are playing.',
                },
                {
                  n: '2',
                  title: 'Make the call',
                  body: 'Choose your play before the clock runs out, the same way you would in a game.',
                },
                {
                  n: '3',
                  title: 'Learn and come back',
                  body: "Get the coach's cue, then Diamond IQ brings it back right when you'd start to forget.",
                },
              ].map((s, i) => (
                <motion.li key={s.n} {...fadeUp(0.08 * i)} className="relative rounded-2xl border border-white/10 bg-white/[0.03] p-6">
                  <span className="text-5xl font-extrabold text-brand-electric/30" aria-hidden>
                    {s.n}
                  </span>
                  <h3 className="mt-2 text-lg font-bold text-white">{s.title}</h3>
                  <p className="mt-2 leading-relaxed text-slate-300">{s.body}</p>
                </motion.li>
              ))}
            </ol>
          </div>
        </section>

        {/* ---------------- Final CTA ---------------- */}
        <section className="px-4 pb-24 sm:px-6" aria-labelledby="cta-title">
          <motion.div
            {...fadeUp(0)}
            className="relative mx-auto flex max-w-5xl flex-col items-center overflow-hidden rounded-3xl border border-brand-electric/25 bg-gradient-to-br from-brand-deep via-brand-navy to-brand-deep px-6 py-14 text-center sm:px-12"
          >
            <div
              aria-hidden
              className="pointer-events-none absolute left-1/2 top-0 h-72 w-72 -translate-x-1/2 rounded-full bg-brand-electric/20 blur-[100px]"
            />
            <DiamondIQLogo variant="mark" height={96} className="relative" />
            <h2 id="cta-title" className="relative mt-6 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
              Think one play ahead
            </h2>
            <p className="relative mt-4 max-w-xl text-lg text-slate-300">
              Start drilling in under a minute. Free for players. Coaches can set up a team as tools roll out.
            </p>
            <div className="relative mt-8 flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
              <PrimaryCta to={SIGNUP_PATH}>
                Create free account <ArrowRight className="h-5 w-5" aria-hidden />
              </PrimaryCta>
              <SecondaryCta to={SIGNIN_PATH}>Sign in</SecondaryCta>
            </div>
          </motion.div>
        </section>
      </main>

      {/* ---------------- Footer ---------------- */}
      <footer className="border-t border-white/10 px-4 py-10 sm:px-6">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-6 sm:flex-row">
          <div className="flex items-center gap-4">
            <DiamondIQLogo variant="stacked" height={64} />
            <p className="text-sm text-slate-400">Train your baseball IQ.</p>
          </div>
          <nav aria-label="Footer" className="flex flex-wrap items-center justify-center gap-6 text-sm text-slate-400">
            {navLinks.map((l) => (
              <a key={l.href} href={l.href} className="hover:text-white">
                {l.label}
              </a>
            ))}
            <Link to={SIGNIN_PATH} className="hover:text-white">
              Sign in
            </Link>
          </nav>
          <p className="flex items-center gap-1.5 text-sm text-slate-500">
            <Trophy className="h-4 w-4" aria-hidden /> © {new Date().getFullYear()} Diamond IQ
          </p>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
