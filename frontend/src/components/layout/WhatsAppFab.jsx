import React, { useEffect, useRef, useState } from 'react';
import { FaWhatsapp } from 'react-icons/fa';
import themeConfig, { buildWhatsAppUrl } from '../../config/theme';

const WhatsAppFab = () => {
  const whatsappUrl = buildWhatsAppUrl(themeConfig.contact.whatsappDefaultMessage);
  const [hiddenOnMobile, setHiddenOnMobile] = useState(false);
  const lastScrollYRef = useRef(0);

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

  return (
    <a
      href={whatsappUrl}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Consultar por WhatsApp"
      aria-hidden={hiddenOnMobile ? 'true' : undefined}
      style={{
        bottom:
          'calc(1rem + env(safe-area-inset-bottom, 0px) + var(--sticky-bar-offset, 0px))',
      }}
      className={`fixed right-4 z-30 w-11 h-11 md:w-auto md:min-w-[44px] md:min-h-[44px] md:px-3 rounded-full bg-content text-white hover:bg-brand shadow-soft motion-safe:transition-[transform,opacity,bottom,background-color] motion-safe:duration-200 inline-flex items-center justify-center gap-2 group focus:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 ${
        hiddenOnMobile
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
