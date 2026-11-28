import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { FiX } from 'react-icons/fi';
import client from '../../api/client';
import { hasUnresolvedPlaceholder } from '../../utils/placeholders';
import { isDemoMode, loadDemoState } from '../../api/demo/demoAdapter';
import { getEffectiveCampaignStatus } from '../../pricing-engine/index.js';

const STORAGE_KEY = 'paola_dismissed_announcement';
const SESSION_CACHE_KEY = 'paola_cached_announcement';

const getSyncInitialCampaign = () => {
  if (typeof window === 'undefined') return null;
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
      if (active && active.id !== dismissedId) return active;
      return null;
    }

    const cachedRaw = sessionStorage.getItem(SESSION_CACHE_KEY);
    if (cachedRaw) {
      const parsed = JSON.parse(cachedRaw);
      if (parsed && parsed.id !== dismissedId) return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return null;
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

        if (active && active.id) {
          try {
            sessionStorage.setItem(SESSION_CACHE_KEY, JSON.stringify(active));
          } catch {
            // ignore
          }
          const dismissedId = localStorage.getItem(STORAGE_KEY);
          if (dismissedId !== active.id) {
            setCampaign(active);
            setDismissed(false);
            if (active.showCountdown && active.endsAt) {
              setCountdownText(formatCountdownBrief(active.endsAt));
            }
            return;
          }
        }
        setCampaign(null);
        setDismissed(true);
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

  if (dismissed || !campaign) return null;

  const hasValidCountdown = Boolean(campaign.showCountdown && countdownText);
  const rawBaseText = hasValidCountdown
    ? `${campaign.name} · finaliza en ${countdownText}`
    : campaign.announcementText;

  if (!rawBaseText || hasUnresolvedPlaceholder(rawBaseText)) {
    return null;
  }

  return (
    <aside
      aria-label="Aviso destacado"
      className="relative z-40 h-9 w-full bg-content text-white flex items-center"
    >
      <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-3 text-xs">
        <div className="w-7 hidden sm:block shrink-0" aria-hidden="true" />

        <div className="flex-1 min-w-0 flex items-center justify-center gap-2">
          <span className="truncate font-normal tabular-nums">{rawBaseText}</span>
          {campaign.announcementLink && (
            <Link
              to={campaign.announcementLink}
              className="shrink-0 font-medium underline underline-offset-4 hover:text-white/80 transition-colors"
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
