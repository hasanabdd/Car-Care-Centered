import { useRef, useState, useEffect } from 'react';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from './dialog';

interface Section {
  title: string;
  body: string;
}

interface LegalDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  sections: Section[];
}

export function LegalDialog({ open, onOpenChange, title, sections }: LegalDialogProps) {
  const [hasReadToBottom, setHasReadToBottom] = useState(false);
  const contentRef = useRef<HTMLDivElement>(null);

  // Reset read state each time the dialog opens
  useEffect(() => {
    if (open) setHasReadToBottom(false);
  }, [open]);

  const handleScroll = () => {
    const el = contentRef.current;
    if (!el) return;
    const pct = el.scrollTop / (el.scrollHeight - el.clientHeight);
    if (pct >= 0.99 && !hasReadToBottom) setHasReadToBottom(true);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="flex flex-col gap-0 p-0 sm:max-h-[min(640px,80vh)] sm:max-w-lg [&>button:last-child]:top-3.5"
        style={{ background: '#F5F1EB', border: '1px solid rgba(28,26,23,0.1)' }}
      >
        <DialogHeader className="contents space-y-0 text-left">
          <DialogTitle
            className="border-b px-6 py-4 text-base font-semibold"
            style={{
              fontFamily: 'Cormorant Garamond, Georgia, serif',
              fontSize: '1.2rem',
              fontWeight: 400,
              color: '#1C1A17',
              borderColor: 'rgba(28,26,23,0.08)',
            }}
          >
            {title}
          </DialogTitle>

          <div
            ref={contentRef}
            onScroll={handleScroll}
            className="overflow-y-auto"
          >
            <DialogDescription asChild>
              <div className="px-6 py-5">
                <p
                  className="text-[10px] font-bold uppercase tracking-widest mb-5"
                  style={{ color: '#8B7355', fontFamily: 'Syne, sans-serif' }}
                >
                  Last updated: March 2026
                </p>
                <div className="space-y-5">
                  {sections.map((s, i) => (
                    <div key={i} className="space-y-1.5">
                      <p
                        className="text-sm font-semibold"
                        style={{ color: '#1C1A17', fontFamily: 'Syne, sans-serif' }}
                      >
                        {s.title}
                      </p>
                      <p
                        className="text-sm leading-relaxed"
                        style={{ color: 'rgba(28,26,23,0.55)', fontWeight: 300 }}
                      >
                        {s.body}
                      </p>
                    </div>
                  ))}
                  <div className="h-2" />
                </div>
              </div>
            </DialogDescription>
          </div>
        </DialogHeader>

        <DialogFooter
          className="border-t px-6 py-4 sm:items-center gap-3"
          style={{ borderColor: 'rgba(28,26,23,0.08)' }}
        >
          {!hasReadToBottom && (
            <span
              className="grow text-xs max-sm:text-center"
              style={{ color: 'rgba(28,26,23,0.4)' }}
            >
              Scroll to read before accepting.
            </span>
          )}

          <DialogClose asChild>
            <button
              type="button"
              className="px-4 py-2 rounded-xl text-sm font-semibold transition-colors"
              style={{
                background: 'transparent',
                border: '1px solid rgba(28,26,23,0.15)',
                color: 'rgba(28,26,23,0.6)',
              }}
            >
              Cancel
            </button>
          </DialogClose>

          <DialogClose asChild>
            <button
              type="button"
              disabled={!hasReadToBottom}
              className="px-4 py-2 rounded-xl text-sm font-semibold transition-all"
              style={
                hasReadToBottom
                  ? {
                      background: '#1C1A17',
                      color: '#F5F1EB',
                      boxShadow: '0 4px 14px rgba(28,26,23,0.2)',
                    }
                  : {
                      background: 'rgba(28,26,23,0.08)',
                      color: 'rgba(28,26,23,0.3)',
                      cursor: 'not-allowed',
                    }
              }
            >
              I agree
            </button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
