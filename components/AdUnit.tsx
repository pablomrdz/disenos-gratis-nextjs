'use client';

import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { trackEvent } from '@/lib/analytics';

interface AdUnitProps {
  slot: string;
  format?: string;
  layoutKey?: string;
  style?: React.CSSProperties;
  className?: string;
}

export default function AdUnit(props: AdUnitProps) {
  if (process.env.NEXT_PUBLIC_ADSENSE_ENABLED !== 'true') return null;
  return <EnabledAdUnit {...props} />;
}

function EnabledAdUnit(props: AdUnitProps) {
  const pathname = usePathname();
  return <AdSenseUnit key={`${pathname}:${props.slot}:${props.format}:${props.layoutKey}`} {...props} />;
}

function AdSenseUnit({ slot, format, layoutKey, style, className }: AdUnitProps) {
  const adRef = useRef<HTMLModElement>(null);
  const requested = useRef(false);
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  useEffect(() => {
    const unit = adRef.current;
    if (!isMounted || !unit) return;

    let frame = 0;
    let lastStatus = '';
    const reportStatus = () => {
      const status = unit.getAttribute('data-ad-status');
      if (!status || status === lastStatus) return;
      lastStatus = status;
      trackEvent('dg_ad_slot_status', { ad_slot_id: slot, ad_slot_status: status });
    };
    const request = () => {
      if (requested.current || !unit.isConnected) return;
      if (unit.hasAttribute('data-adsbygoogle-status')) {
        requested.current = true;
        return;
      }
      // A hidden desktop sidebar can become visible long after initial hydration.
      if (unit.getBoundingClientRect().width <= 0 || unit.getClientRects().length === 0 ||
          getComputedStyle(unit).visibility === 'hidden') return;

      // Mark before enqueueing, including while the AdSense script is still loading.
      requested.current = true;
      try {
        const adWindow = window as Window & { adsbygoogle?: object[] };
        (adWindow.adsbygoogle = adWindow.adsbygoogle || []).push({});
      } catch (error) {
        console.error('AdSense Error:', error);
        trackEvent('dg_ad_slot_status', { ad_slot_id: slot, ad_slot_status: 'push_error' });
      }
    };
    const schedule = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(request);
    };
    const sizeObserver = new ResizeObserver(schedule);
    sizeObserver.observe(unit);
    if (unit.parentElement) sizeObserver.observe(unit.parentElement);
    const statusObserver = new MutationObserver(reportStatus);
    statusObserver.observe(unit, { attributes: true, attributeFilter: ['data-ad-status'] });
    schedule();
    reportStatus();

    return () => {
      cancelAnimationFrame(frame);
      sizeObserver.disconnect();
      statusObserver.disconnect();
    };
  }, [isMounted, slot]);

  const adStyle = { display: 'block', width: '100%', ...(style || { minHeight: '250px' }) };
  if (!isMounted) return <div style={adStyle} className={className || ''} />;

  return (
    <ins
      ref={adRef}
      className={`adsbygoogle ${className || ''}`}
      style={adStyle}
      data-ad-client="ca-pub-1784471620247875"
      data-ad-slot={slot}
      data-full-width-responsive="true"
      {...(format ? { 'data-ad-format': format } : {})}
      {...(layoutKey ? { 'data-ad-layout-key': layoutKey } : {})}
    />
  );
}