import React from 'react';
import { FaWhatsapp } from 'react-icons/fa';
import themeConfig, { buildWhatsAppUrl } from '../../config/theme';

const WhatsAppFab = () => {
  const whatsappUrl = buildWhatsAppUrl(themeConfig.contact.whatsappDefaultMessage);
  if (!whatsappUrl) return null;

  return (
    <a
      href={whatsappUrl}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Consultar por WhatsApp"
      style={{ bottom: 'calc(1rem + var(--sticky-bar-offset, 0px))' }}
      className="fixed right-4 z-30 min-h-[44px] min-w-[44px] px-3 rounded-full bg-content text-white hover:bg-brand shadow-soft transition-[bottom,background-color] duration-200 inline-flex items-center justify-center gap-2 group focus:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2"
    >
      <FaWhatsapp size={20} className="shrink-0" aria-hidden="true" />
      <span className="hidden lg:group-hover:inline lg:group-focus-visible:inline text-xs font-medium whitespace-nowrap">
        WhatsApp
      </span>
    </a>
  );
};

export default WhatsAppFab;
