import { useState } from 'react';
import { motion, useMotionValueEvent, useScroll } from 'motion/react';
import { EASE_OUT, NAV_LINKS } from '../data/dukaanData';
import { DostMark, Magnetic } from './ui';

export function Nav() {
  const { scrollY } = useScroll();
  const [scrolled, setScrolled] = useState(false);
  const [hovered, setHovered] = useState<string | null>(null);
  useMotionValueEvent(scrollY, 'change', (v) => setScrolled(v > 40));

  return (
    <motion.header
      initial={{ y: -100 }}
      animate={{ y: 0 }}
      transition={{ duration: 0.8, ease: EASE_OUT, delay: 0.1 }}
      className="fixed inset-x-0 top-0 z-50 px-3 pt-3 sm:px-5"
    >
      <nav
        aria-label="Main"
        className={`mx-auto flex max-w-6xl items-center justify-between gap-3 rounded-[22px] px-3 py-2.5 transition-[background-color,box-shadow,border-color] duration-300 sm:px-4 ${
          scrolled ? 'kt-sticker bg-(--paper)' : 'border-[2.5px] border-transparent'
        }`}
      >
        <a href="#top" className="group flex shrink-0 items-center gap-2 whitespace-nowrap" aria-label="Dukaan Dost home">
          <DostMark className="h-8 w-8 shrink-0 transition-transform duration-500 group-hover:-translate-y-1 group-hover:rotate-[-14deg]" />
          <span className="kt-display text-[1.45rem] leading-none sm:text-[1.7rem]">dukaan dost</span>
        </a>

        <ul className="hidden items-center gap-1 md:flex" onPointerLeave={() => setHovered(null)}>
          {NAV_LINKS.map((link) => (
            <li key={link.href} className="relative">
              {hovered === link.href && (
                <motion.span
                  layoutId="dd-nav-hover"
                  className="absolute inset-0 rounded-full border-2 border-(--ink) bg-(--butter)"
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                />
              )}
              <a
                href={link.href}
                onPointerEnter={() => setHovered(link.href)}
                className="relative block whitespace-nowrap rounded-full px-4 py-2 text-[15px] font-bold"
              >
                {link.label}
              </a>
            </li>
          ))}
        </ul>

        <div className="flex shrink-0 items-center gap-2">
          <Magnetic>
            <a
              href="#dd-voice"
              className="kt-btn inline-flex items-center whitespace-nowrap rounded-full bg-(--ink) px-4 py-2.5 text-[14px] font-extrabold text-(--paper) sm:px-5 sm:text-[15px]"
            >
              Open Voice Desk
            </a>
          </Magnetic>
        </div>
      </nav>
    </motion.header>
  );
}
