import { useRef, useState } from 'react';
import { AnimatePresence, motion, useMotionValueEvent, useScroll, useTransform } from 'motion/react';
import { PHONE_STEPS, type PhoneScreenId } from '../data/dukaanData';
import { Reveal, SectionKicker } from './ui';

const enter = {
  initial: { opacity: 0, y: '18%', scale: 0.96 },
  animate: { opacity: 1, y: '0%', scale: 1 },
  exit: { opacity: 0, y: '-10%', scale: 0.94 },
};
const screenTransition = { type: 'spring', stiffness: 210, damping: 24 } as const;

function StatusBar({ dark = false }: { dark?: boolean }) {
  return (
    <div className={`flex items-center justify-between px-[8cqw] pt-[5cqw] text-[5cqw] font-extrabold ${dark ? 'text-(--paper)' : ''}`}>
      <span>9:41</span>
      <span className="h-[6.5cqw] w-[28cqw] rounded-full bg-(--ink)" />
      <span className="flex gap-[1.5cqw]">
        <span className="h-[3cqw] w-[6cqw] rounded-[1cqw] border-[0.6cqw] border-current" />
      </span>
    </div>
  );
}

function VoiceScreen() {
  const bars = [35, 78, 52, 92, 64, 86, 42];
  return (
    <div className="flex h-full flex-col bg-(--paper)">
      <StatusBar />
      <div className="px-[7cqw] pt-[5cqw]">
        <p className="text-[4.2cqw] font-extrabold uppercase opacity-65">Illustrative demo screen</p>
        <p className="kt-display mt-[1cqw] text-[9.5cqw] leading-[0.95]">Sample Input</p>
        <div className="mt-[4cqw] rounded-[5cqw] border-[0.6cqw] border-(--ink) bg-(--lilac-soft) p-[4cqw]">
          <p className="text-[4.4cqw] font-black leading-snug">“Ramesh ki 500 rupees udhaar add cheyyi”</p>
        </div>
        <div className="mt-[4cqw] flex h-[20cqw] items-end gap-[2.4cqw] rounded-[5cqw] border-[0.6cqw] border-(--ink) bg-(--butter) p-[3cqw]" aria-hidden="true">
          {bars.map((h, i) => (
            <motion.span
              key={i}
              className="flex-1 origin-bottom rounded-[1.5cqw] border-[0.5cqw] border-(--ink)"
              style={{ height: `${h}%`, background: i % 2 === 0 ? 'var(--tang)' : 'var(--ink)' }}
              initial={{ scaleY: 0.2 }}
              animate={{ scaleY: [0.35, 1, 0.55] }}
              transition={{ duration: 1.4, repeat: Infinity, repeatType: 'mirror', delay: i * 0.08 }}
            />
          ))}
        </div>
        <p className="mt-[2cqw] text-[3.8cqw] font-bold opacity-65">Simulated waveform (demo only)</p>
      </div>
      <div className="mt-[3cqw] flex flex-wrap gap-[2cqw] px-[7cqw]">
        {['Telugu', 'Tenglish', 'English'].map((lang, i) => (
          <span
            key={lang}
            className={`rounded-full border-[0.6cqw] border-(--ink) px-[3cqw] py-[1cqw] text-[4cqw] font-extrabold ${
              i === 1 ? 'bg-(--ink) text-(--paper)' : 'bg-(--paper)'
            }`}
          >
            {lang}
          </span>
        ))}
      </div>
    </div>
  );
}

function ResolveScreen() {
  return (
    <div className="flex h-full flex-col bg-(--butter)">
      <StatusBar />
      <div className="px-[7cqw] pt-[5cqw]">
        <p className="text-[4.2cqw] font-extrabold uppercase opacity-70">Illustrative demo · 2 matches</p>
        <p className="kt-display mt-[1cqw] text-[9cqw] leading-[0.95]">Which Ramesh?</p>
      </div>
      <div className="mt-[5cqw] space-y-[3cqw] px-[6cqw]">
        {[
          { name: 'Ramesh Kumar', tag: 'Lane 2 · Demo', bal: '₹850', active: true },
          { name: 'Ramesh Auto', tag: 'Main Road · Demo', bal: '₹300', active: false },
        ].map((item) => (
          <div
            key={item.name}
            className={`rounded-[5cqw] border-[0.7cqw] border-(--ink) p-[4cqw] ${
              item.active ? 'bg-(--mint)' : 'bg-(--paper)'
            }`}
          >
            <div className="flex items-center justify-between gap-[2cqw]">
              <span className="text-[5cqw] font-black">{item.name}</span>
              <span className="text-[4.8cqw] font-black tabular-nums">{item.bal}</span>
            </div>
            <p className="mt-[1cqw] text-[4cqw] font-bold opacity-70">{item.tag}</p>
          </div>
        ))}
      </div>
      <p className="mt-[5cqw] px-[7cqw] text-[4.2cqw] font-bold opacity-75">
        Demo screen: shopkeeper picks the account before drafting.
      </p>
    </div>
  );
}

function ConfirmScreen() {
  return (
    <div className="flex h-full flex-col bg-(--lilac)">
      <StatusBar />
      <div className="px-[7cqw] pt-[5cqw]">
        <p className="text-[4.3cqw] font-bold opacity-70">Demo Verify Draft</p>
        <p className="mt-[1cqw] text-[6cqw] font-black">Ramesh Kumar (Demo)</p>
      </div>
      <div className="relative mx-[6cqw] mt-[4cqw] rounded-[6cqw] border-[0.7cqw] border-(--ink) bg-(--paper) p-[5cqw]">
        <p className="text-[4.2cqw] font-bold opacity-60">Add Udhaar</p>
        <p className="kt-display text-[12cqw] leading-none tabular-nums">+₹500</p>
        <div className="mt-[4cqw] space-y-[2cqw] border-t-[0.5cqw] border-dashed border-(--ink)/30 pt-[3cqw] text-[4.2cqw] font-bold tabular-nums">
          <p className="flex justify-between">
            <span className="opacity-60">Previous due</span>
            <span>₹850</span>
          </p>
          <p className="flex justify-between">
            <span className="opacity-60">New balance</span>
            <span className="font-black">₹1,350</span>
          </p>
        </div>
        <motion.span
          className="absolute top-[4cqw] right-[3cqw] rounded-[3cqw] border-[0.8cqw] border-(--ink) bg-(--mint) px-[3cqw] py-[1cqw] text-[5cqw] font-black"
          initial={{ scale: 2.2, rotate: -25, opacity: 0 }}
          animate={{ scale: 1, rotate: -10, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 420, damping: 14, delay: 0.35 }}
        >
          READY
        </motion.span>
      </div>
      <div className="mx-[6cqw] mt-[5cqw] rounded-full border-[0.7cqw] border-(--ink) bg-(--ink) py-[3cqw] text-center text-[4.8cqw] font-black text-(--paper)">
        Confirm &amp; Save
      </div>
    </div>
  );
}

function PrivateScreen() {
  const [masked, setMasked] = useState(true);
  return (
    <div className="flex h-full flex-col bg-(--ink) text-(--paper)">
      <StatusBar dark />
      <p className="px-[7cqw] pt-[5cqw] text-[5.2cqw] font-black">Demo Privacy Mode</p>
      <div className="mx-[6cqw] mt-[5cqw] rounded-[5cqw] border-[0.7cqw] border-(--paper)/25 bg-(--paper)/10 p-[5cqw]">
        <p className="text-[4.2cqw] font-bold opacity-70">
          {masked ? 'Hidden account · Details masked' : 'Lakshmi Devi · Demo'}
        </p>
        <p className="kt-display mt-[2cqw] text-[12cqw] leading-none text-(--mint) tabular-nums">
          {masked ? '₹ ••••' : '₹1,200'}
        </p>
        <p className="mt-[2cqw] text-[4cqw] font-bold opacity-75">Illustrative screen · No spoken readback</p>
      </div>
      <button
        type="button"
        onClick={() => setMasked((m) => !m)}
        aria-pressed={masked}
        className="mx-[6cqw] mt-[6cqw] flex items-center justify-between rounded-[5cqw] border-[0.7cqw] border-(--paper)/30 px-[4cqw] py-[3cqw] text-[4.8cqw] font-bold"
      >
        Privacy mode
        <span className={`relative h-[7cqw] w-[12cqw] rounded-full transition-colors ${masked ? 'bg-(--mint)' : 'bg-(--paper)/25'}`}>
          <motion.span
            className="absolute top-[1cqw] left-[1cqw] h-[5cqw] w-[5cqw] rounded-full bg-(--paper)"
            animate={{ x: masked ? '5cqw' : 0 }}
            transition={{ type: 'spring', stiffness: 500, damping: 30 }}
          />
        </span>
      </button>
    </div>
  );
}

const SCREENS: Record<PhoneScreenId, () => React.JSX.Element> = {
  voice: VoiceScreen,
  resolve: ResolveScreen,
  confirm: ConfirmScreen,
  private: PrivateScreen,
};

function Phone({ active }: { active: PhoneScreenId }) {
  const Screen = SCREENS[active];
  return (
    <div className="kt-sticker relative mx-auto aspect-[1122/1402] w-full overflow-hidden rounded-[40px] bg-(--tang)">
      <img
        src="/assets/aistudio/hand_87a0ebc0.webp"
        alt="A hand holding a smartphone running the Dukaan Dost voice udhaar app"
        referrerPolicy="no-referrer"
        className="absolute inset-0 h-full w-full object-cover"
        loading="lazy"
      />
      <div className="kt-screen absolute top-[8.9%] left-[34.2%] h-[66.4%] w-[39.9%]">
        <div className="relative h-full w-full overflow-hidden rounded-[13cqw] bg-(--paper) text-(--ink)">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.div key={active} className="absolute inset-0" {...enter} transition={screenTransition}>
              <Screen />
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

export function PhoneTour() {
  const ref = useRef<HTMLElement>(null);
  const [active, setActive] = useState<PhoneScreenId>('voice');
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] });
  const rail = useTransform(scrollYProgress, [0, 1], ['0%', '100%']);

  useMotionValueEvent(scrollYProgress, 'change', (v) => {
    if (window.innerWidth < 1024) return;
    const i = Math.min(PHONE_STEPS.length - 1, Math.floor(v * PHONE_STEPS.length));
    const id = PHONE_STEPS[Math.max(0, i)].id;
    if (id !== active) setActive(id);
  });

  const step = PHONE_STEPS.find((s) => s.id === active) ?? PHONE_STEPS[0];

  return (
    <section id="dd-app" ref={ref} className="relative scroll-mt-24 bg-(--paper) px-5 sm:px-8 lg:h-[400vh] lg:px-12">
      <div className="sticky top-0 mx-auto hidden h-[100svh] max-w-6xl grid-cols-[1fr_0.85fr] items-center gap-16 lg:grid">
        <div>
          <SectionKicker>Demo walkthrough (illustrative)</SectionKicker>
          <div className="mt-8 flex gap-8">
            <div className="relative w-[3px] shrink-0 rounded-full bg-(--ink)/15">
              <motion.div className="absolute inset-x-0 top-0 rounded-full bg-(--ink)" style={{ height: rail }} />
            </div>
            <ol className="flex flex-col gap-7">
              {PHONE_STEPS.map((s) => {
                const on = s.id === active;
                return (
                  <li key={s.id}>
                    <button
                      type="button"
                      onClick={() => setActive(s.id)}
                      className="text-left focus-visible:outline-none"
                    >
                      <motion.div animate={{ opacity: on ? 1 : 0.32, x: on ? 0 : -6 }} transition={{ duration: 0.4 }}>
                        <p className="text-sm font-extrabold tracking-[0.12em] uppercase">{s.kicker}</p>
                        <h3 className="kt-display mt-1 text-[clamp(1.9rem,3.2vw,2.9rem)] leading-[0.95]">{s.title}</h3>
                        <AnimatePresence initial={false}>
                          {on && (
                            <motion.p
                              className="max-w-md overflow-hidden text-lg leading-snug font-medium opacity-80"
                              initial={{ height: 0, opacity: 0 }}
                              animate={{ height: 'auto', opacity: 0.8, marginTop: 10 }}
                              exit={{ height: 0, opacity: 0, marginTop: 0 }}
                              transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                            >
                              {s.body}
                            </motion.p>
                          )}
                        </AnimatePresence>
                      </motion.div>
                    </button>
                  </li>
                );
              })}
            </ol>
          </div>
        </div>

        <div className="relative max-h-[86svh] w-full max-w-[460px] justify-self-center">
          <motion.div
            initial={{ rotate: 0 }}
            animate={{ rotate: ['voice', 'confirm'].includes(active) ? -2.5 : 2.5 }}
            transition={{ type: 'spring', stiffness: 120, damping: 14 }}
          >
            <Phone active={active} />
          </motion.div>
        </div>
      </div>

      <div className="mx-auto max-w-xl py-24 lg:hidden">
        <Reveal>
          <SectionKicker>Demo walkthrough (illustrative)</SectionKicker>
          <h2 className="kt-display mt-5 text-[clamp(2.4rem,9vw,3.6rem)] leading-[0.92]">{step.title}</h2>
          <p className="mt-4 text-lg leading-snug font-medium opacity-80">{step.body}</p>
        </Reveal>
        <div className="mt-6 flex flex-wrap gap-2" role="tablist" aria-label="App walkthrough screens">
          {PHONE_STEPS.map((s) => (
            <button
              key={s.id}
              type="button"
              role="tab"
              aria-selected={s.id === active}
              onClick={() => setActive(s.id)}
              className={`rounded-full border-2 border-(--ink) px-4 py-2 text-sm font-extrabold transition-colors ${
                s.id === active ? 'bg-(--ink) text-(--paper)' : 'bg-(--paper)'
              }`}
            >
              {s.kicker.split(' / ')[1]}
            </button>
          ))}
        </div>
        <div className="mx-auto mt-8 max-w-[360px]">
          <Phone active={active} />
        </div>
      </div>
    </section>
  );
}
