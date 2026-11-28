import React, { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { FaWhatsapp } from 'react-icons/fa';
import themeConfig, { buildWhatsAppUrl } from '../../config/theme';

const WhatsAppFab = () => {
  const location = useLocation();
  const whatsappUrl = buildWhatsAppUrl(themeConfig.contact.whatsappDefaultMessage);
  const [hiddenOnMobile, setHiddenOnMobile] = useState(false);
  const [heroInView, setHeroInView] = useState(() => {
    if (typeof window === 'undefined' || typeof document === 'undefined') return false;
    if (window.innerWidth >= 768) return false;
    const heroEl = document.querySelector('[data-hero-mobile="true"]');
    if (!heroEl) return false;
    const rect = heroEl.getBoundingClientRect();
    return rect.bottom > 0 && rect.top < window.innerHeight;
  });
  const lastScrollYRef = useRef(0);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof document === 'undefined') return undefined;

    const syncHeroVisibility = () => {
      if (window.innerWidth >= 768) {
        setHeroInView(false);
        return null;
      }
      const heroEl = document.querySelector('[data-hero-mobile="true"]');
      if (!heroEl) {
        setHeroInView(false);
        return null;
      }
      const rect = heroEl.getBoundingClientRect();
      setHeroInView(rect.bottom > 0 && rect.top < window.innerHeight);
      return heroEl;
    };

    const heroEl = syncHeroVisibility();
    let observer = null;

    if (heroEl && typeof IntersectionObserver === 'function') {
      observer = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          if (!entry) return;
          setHeroInView(window.innerWidth < 768 && entry.isIntersecting);
        },
        { threshold: 0.05 }
      );
      observer.observe(heroEl);
    }

    const handleResize = () => {
      syncHeroVisibility();
    };
    window.addEventListener('resize', handleResize, { passive: true });

    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', handleResize);
    };
  }, [location.pathname, location.search]);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;

    lastScrollYRef.current = window.scrollY || 0;

    const handleScroll = () => {
      if (window.innerWidth >= 768) {
        setHiddenOnMobile(false);
        return;
      }

      const currentY = window.scrollY || 0;
      const delta = currentY - lastScrollYRef.current;

      if (currentY <= 24) {
        setHiddenOnMobile(false);
        lastScrollYRef.current = currentY;
      } else if (delta > 8) {
        setHiddenOnMobile(true);
        lastScrollYRef.current = currentY;
      } else if (delta < -8) {
        setHiddenOnMobile(false);
        lastScrollYRef.current = currentY;
      }
    };

    const handleResize = () => {
      if (window.innerWidth >= 768) {
        setHiddenOnMobile(false);
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleResize, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  if (!whatsappUrl) return null;

  const isMobileHidden = hiddenOnMobile || heroInView;

  return (
    <a
      href={whatsappUrl}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Consultar por WhatsApp"
      aria-hidden={isMobileHidden ? 'true' : undefined}
      tabIndex={isMobileHidden ? -1 : undefined}
      style={{
        bottom:
          'calc(1rem + env(safe-area-inset-bottom, 0px) + var(--sticky-bar-offset, 0px))',
      }}
      className={`fixed right-4 z-30 w-11 h-11 md:w-auto md:min-w-[44px] md:min-h-[44px] md:px-3 rounded-full bg-content text-white hover:bg-brand shadow-soft motion-safe:transition-[transform,opacity,bottom,background-color] motion-safe:duration-200 inline-flex items-center justify-center gap-2 group focus:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 ${
        isMobileHidden
          ? 'max-md:opacity-0 max-md:translate-y-4 max-md:pointer-events-none'
          : 'opacity-100 translate-y-0'
      }`}
    >
      <FaWhatsapp size={20} className="shrink-0" aria-hidden="true" />
      <span className="hidden lg:group-hover:inline lg:group-focus-visible:inline text-xs font-medium whitespace-nowrap">
        WhatsApp
      </span>
    </a>
  );
};

export default WhatsAppFab;
