import React, { useState, useRef, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { AlertTriangle } from 'lucide-react';
import { cn } from '@/lib/utils';

interface MonitoringAlertCardProps {
  isAbnormal: boolean;
  alerts: string[];
  children: React.ReactNode;
  className?: string;
}

export const MonitoringAlertCard: React.FC<MonitoringAlertCardProps> = ({
  isAbnormal,
  alerts,
  children,
  className,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [coords, setCoords] = useState<{
    top: number;
    left: number;
    placement: 'top' | 'bottom';
  } | null>(null);

  const cardRef = useRef<HTMLDivElement>(null);
  const popupRef = useRef<HTMLDivElement>(null);
  const closeTimerRef = useRef<NodeJS.Timeout | null>(null);

  const hasAlerts = isAbnormal && alerts && alerts.length > 0;

  const updateCoordinates = useCallback(() => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();

    // Minimized compact popup width
    const popupWidth = Math.min(250, window.innerWidth - 24);

    // Compute horizontal center aligned with card, clamped to viewport
    const halfWidth = popupWidth / 2;
    const cardCenter = rect.left + rect.width / 2;
    const left = Math.max(halfWidth + 12, Math.min(window.innerWidth - halfWidth - 12, cardCenter));

    // Vertical placement: prefer above card; if space above is tight (< 120px), place below
    const spaceAbove = rect.top;
    const placement: 'top' | 'bottom' = spaceAbove < 120 ? 'bottom' : 'top';
    const top = placement === 'top' ? rect.top - 6 : rect.bottom + 6;

    setCoords({ top, left, placement });
  }, []);

  const openPopup = useCallback(() => {
    if (!hasAlerts) return;
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    updateCoordinates();
    setIsOpen(true);
  }, [hasAlerts, updateCoordinates]);

  const scheduleClose = useCallback(() => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
    }
    closeTimerRef.current = setTimeout(() => {
      setIsOpen(false);
    }, 100);
  }, []);

  const cancelClose = useCallback(() => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);

  // Update coords on window scroll or resize while open
  useEffect(() => {
    if (!isOpen) return;

    const handleScrollOrResize = () => {
      updateCoordinates();
    };

    window.addEventListener('scroll', handleScrollOrResize, true);
    window.addEventListener('resize', handleScrollOrResize);

    return () => {
      window.removeEventListener('scroll', handleScrollOrResize, true);
      window.removeEventListener('resize', handleScrollOrResize);
    };
  }, [isOpen, updateCoordinates]);

  // Dismiss on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  // Touch / Mobile outside tap handling
  useEffect(() => {
    if (!isOpen) return;

    const handlePointerDownOutside = (e: PointerEvent) => {
      const target = e.target as Node;
      if (
        cardRef.current &&
        !cardRef.current.contains(target) &&
        popupRef.current &&
        !popupRef.current.contains(target)
      ) {
        setIsOpen(false);
      }
    };

    document.addEventListener('pointerdown', handlePointerDownOutside);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDownOutside);
    };
  }, [isOpen]);

  // Cleanup timer on unmount
  useEffect(() => {
    return () => {
      if (closeTimerRef.current) {
        clearTimeout(closeTimerRef.current);
      }
    };
  }, []);

  if (!hasAlerts) {
    return (
      <div className={cn('h-full flex flex-col', className)}>
        {children}
      </div>
    );
  }

  return (
    <>
      <div
        ref={cardRef}
        className={cn('relative h-full flex flex-col cursor-pointer sm:cursor-default', className)}
        onMouseEnter={openPopup}
        onMouseLeave={scheduleClose}
        onClick={() => {
          // Allow tap-to-toggle on touch screens
          if ('ontouchstart' in window || navigator.maxTouchPoints > 0) {
            if (isOpen) {
              setIsOpen(false);
            } else {
              openPopup();
            }
          }
        }}
        aria-haspopup="dialog"
        aria-expanded={isOpen}
      >
        {children}
      </div>

      {isOpen && coords && createPortal(
        <div
          ref={popupRef}
          role="tooltip"
          onMouseEnter={cancelClose}
          onMouseLeave={scheduleClose}
          className={cn(
            'fixed z-[99999] pointer-events-auto select-text',
            'w-[230px] sm:w-[250px] max-w-[85vw] rounded-lg border py-2 px-2.5',
            'shadow-[0_8px_22px_rgba(248,113,113,0.18),0_2px_8px_rgba(0,0,0,0.12)]',
            'bg-white/95 dark:bg-[#0c181c]/95 backdrop-blur-md',
            'border-rose-300 dark:border-rose-400/60',
            'transition-all duration-150 ease-out',
            'animate-in fade-in-0 zoom-in-95'
          )}
          style={{
            top: `${coords.top}px`,
            left: `${coords.left}px`,
            transform:
              coords.placement === 'top'
                ? 'translate(-50%, -100%)'
                : 'translate(-50%, 0)',
          }}
        >
          {/* Header - Compact */}
          <div className="flex items-center gap-1.5 pb-1.5 mb-1.5 border-b border-rose-200 dark:border-rose-400/25">
            <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-rose-500 dark:text-rose-400" />
            <span className="text-[11px] sm:text-xs font-bold text-[#F87171] dark:text-[#FDA4AF] tracking-tight leading-none">
              ⚠ ALERT: Abnormal Conditions
            </span>
          </div>

          {/* List of Detected Abnormal Conditions - Minimized */}
          <ul className="space-y-1 text-[11px]">
            {alerts.map((alertText, index) => (
              <li
                key={index}
                className="flex items-center gap-1.5 leading-tight text-slate-800 dark:text-slate-200"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-[#F87171] dark:bg-[#FDA4AF] shrink-0" />
                <span className="font-semibold text-slate-800 dark:text-slate-200 break-words leading-tight">
                  {alertText}
                </span>
              </li>
            ))}
          </ul>

          {/* Pointer Arrow - Compact */}
          <div
            className={cn(
              'absolute left-1/2 -translate-x-1/2 w-0 h-0 border-x-[5px] border-x-transparent pointer-events-none',
              coords.placement === 'top'
                ? 'bottom-[-5px] border-t-[5px] border-t-rose-300 dark:border-t-rose-400/60'
                : 'top-[-5px] border-b-[5px] border-b-rose-300 dark:border-b-rose-400/60'
            )}
          />
        </div>,
        document.body
      )}
    </>
  );
};
