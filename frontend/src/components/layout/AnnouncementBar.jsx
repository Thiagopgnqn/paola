import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { FiX } from 'react-icons/fi';
import client from '../../api/client';
import { hasUnresolvedPlaceholder } from '../../utils/placeholders';
import { isDemoMode, loadDemoState } from '../../api/demo/demoAdapter';
import { getEffectiveCampaignStatus } from '../../pricing-engine/index.js';

const STORAGE_KEY = 'paola_dismissed_announcement';
const SESSION_CACHE_KEY = 'paola_cached_announcement';

export const DEFAULT_ANNOUNCEMENT = {
  id: 'default-store-announcement',
  name: 'Mayorista desde 6 pares',
  announcementText: 'Mayorista desde 6 pares · Envíos a todo el país',
  compactText: 'Mayorista desde 6 pares · Todo el país',
  announcementLink: '/catalogo',
  showCountdown: false,
};

const getSyncInitialCampaign = () => {
  if (typeof window === 'undefined') return DEFAULT_ANNOUNCEMENT;
  try {
    const dismissedId = localStorage.getItem(STORAGE_KEY);

    if (isDemoMode()) {
      const demo = loadDemoState();
      const now = new Date();
      const activeList = (demo?.campaigns || [])
        .map((c) => ({ ...c, effectiveStatus: getEffectiveCampaignStatus(c, now) }))
        .filter((c) => c.effectiveStatus === 'ACTIVE' && c.active !== false)
        .sort((a, b) => (b.priority || 0) - (a.priority || 0));
      const active = activeList[0] || null;
      if (active) {
        return active.id !== dismissedId ? active : null;
      }
      return dismissedId !== DEFAULT_ANNOUNCEMENT.id ? DEFAULT_ANNOUNCEMENT : null;
    }

    const cachedRaw = sessionStorage.getItem(SESSION_CACHE_KEY);
    if (cachedRaw) {
      const parsed = JSON.parse(cachedRaw);
      if (parsed && parsed.id !== dismissedId) return parsed;
    }

    return dismissedId !== DEFAULT_ANNOUNCEMENT.id ? DEFAULT_ANNOUNCEMENT : null;
  } catch {
    return DEFAULT_ANNOUNCEMENT;
  }
};

const formatCountdownBrief = (endsAt) => {
  if (!endsAt) return null;
  const diff = new Date(endsAt).getTime() - Date.now();
  if (!Number.isFinite(diff) || diff <= 0) return null;

  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((diff / (1000 * 60)) % 60);
  const pad = (n) => String(n).padStart(2, '0');
  return days > 0 ? `${days}d ${pad(hours)}:${pad(minutes)}` : `${pad(hours)}:${pad(minutes)}`;
};

const AnnouncementBar = () => {
  const [campaign, setCampaign] = useState(() => getSyncInitialCampaign());
  const [dismissed, setDismissed] = useState(() => !getSyncInitialCampaign());
  const [countdownText, setCountdownText] = useState(() => {
    const init = getSyncInitialCampaign();
    return init?.showCountdown && init?.endsAt ? formatCountdownBrief(init.endsAt) : null;
  });

  useEffect(() => {
    let isMounted = true;

    const checkActiveCampaign = async () => {
      try {
        const res = await client.get('/campaigns/active');
        const active = res.data;
        if (!isMounted) return;

        let dismissedId = null;
        try {
          dismissedId = localStorage.getItem(STORAGE_KEY);
        } catch {
          // ignore
        }

        if (active && active.id) {
          try {
            sessionStorage.setItem(SESSION_CACHE_KEY, JSON.stringify(active));
          } catch {
            // ignore
          }
          if (dismissedId !== active.id) {
            setCampaign(active);
            setDismissed(false);
            if (active.showCountdown && active.endsAt) {
              setCountdownText(formatCountdownBrief(active.endsAt));
            }
            return;
          }
          setCampaign(null);
          setDismissed(true);
          return;
        }

        if (dismissedId !== DEFAULT_ANNOUNCEMENT.id) {
          setCampaign(DEFAULT_ANNOUNCEMENT);
          setDismissed(false);
        } else {
          setCampaign(null);
          setDismissed(true);
        }
      } catch {
        // Fallback silencioso si no hay campaña activa
      }
    };

    checkActiveCampaign();
    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    if (!campaign?.showCountdown || !campaign?.endsAt) {
      setCountdownText(null);
      return undefined;
    }
    setCountdownText(formatCountdownBrief(campaign.endsAt));
    const timer = setInterval(() => {
      setCountdownText(formatCountdownBrief(campaign.endsAt));
    }, 30000);
    return () => clearInterval(timer);
  }, [campaign?.showCountdown, campaign?.endsAt]);

  const hasValidCountdown = Boolean(campaign?.showCountdown && countdownText);
  const fullText = hasValidCountdown
    ? `${campaign.name} · finaliza en ${countdownText}`
    : campaign?.announcementText;
  const compactText = hasValidCountdown
    ? `${campaign.name} · ${countdownText}`
    : campaign?.compactText || campaign?.announcementText;

  const isVisible = Boolean(
    !dismissed && campaign && fullText && !hasUnresolvedPlaceholder(fullText)
  );

  useEffect(() => {
    if (typeof document === 'undefined') return undefined;
    const root = document.documentElement;
    root.style.setProperty('--announcement-height', isVisible ? '36px' : '0px');
    return () => {
      root.style.setProperty('--announcement-height', '0px');
    };
  }, [isVisible]);

  const handleDismiss = () => {
    if (campaign?.id) {
      try {
        localStorage.setItem(STORAGE_KEY, campaign.id);
      } catch {
        // ignore
      }
    }
    setDismissed(true);
  };

  if (!isVisible) return null;

  return (
    <aside
      aria-label="Aviso destacado"
      className="relative z-40 h-9 w-full bg-content text-white flex items-center"
    >
      <div className="max-w-7xl mx-auto w-full px-3 sm:px-6 lg:px-8 flex items-center justify-between gap-2 text-xs">
        <div className="w-7 hidden sm:block shrink-0" aria-hidden="true" />

        <div className="flex-1 min-w-0 flex items-center justify-center gap-2">
          {/* Versión compacta en <400px: sin "…" ni recorte de countdown */}
          {campaign.announcementLink ? (
            <Link
              to={campaign.announcementLink}
              className="min-[400px]:hidden font-normal text-[11px] min-[360px]:text-xs whitespace-nowrap tabular-nums hover:underline underline-offset-4"
            >
              {compactText}
            </Link>
          ) : (
            <span className="min-[400px]:hidden font-normal text-[11px] min-[360px]:text-xs whitespace-nowrap tabular-nums">
              {compactText}
            </span>
          )}

          {/* Versión completa en >=400px */}
          <span className="hidden min-[400px]:inline truncate font-normal tabular-nums">
            {fullText}
          </span>
          {campaign.announcementLink && (
            <Link
              to={campaign.announcementLink}
              className="hidden min-[400px]:inline shrink-0 font-medium underline underline-offset-4 hover:text-white/80 transition-colors"
            >
              Ver más
            </Link>
          )}
        </div>

        <button
          type="button"
          onClick={handleDismiss}
          className="w-8 h-8 -mr-1 inline-flex items-center justify-center rounded-md text-white/80 hover:text-white hover:bg-white/10 transition-colors shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
          title="Cerrar aviso"
          aria-label="Cerrar aviso"
        >
          <FiX size={14} />
        </button>
      </div>
    </aside>
  );
};

export default AnnouncementBar;
