import { useMemo, useState } from 'react';
import { Check, Copy, Lock, Share2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { useToast } from '@/components/ui/Toast';
import { buildShareUrl } from '@/sharing/shareLink';
import type { Lineup } from '@/types';

interface ShareDialogProps {
  open: boolean;
  onClose: () => void;
  lineup: Pick<
    Lineup,
    | 'name'
    | 'opponent'
    | 'matchDate'
    | 'formation'
    | 'pitchOrientation'
    | 'startingPlayers'
    | 'substitutes'
    | 'notes'
  >;
}

export function ShareDialog({ open, onClose, lineup }: ShareDialogProps) {
  const { showToast } = useToast();
  const [copied, setCopied] = useState(false);

  const shareResult = useMemo(() => {
    if (!open) return { url: '', error: null as string | null };
    try {
      return { url: buildShareUrl(lineup), error: null as string | null };
    } catch (err) {
      return {
        url: '',
        error: err instanceof Error ? err.message : 'Could not generate share link.',
      };
    }
  }, [open, lineup]);

  const canNativeShare =
    typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  const handleCopy = async () => {
    if (!shareResult.url) return;
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(shareResult.url);
      } else {
        throw new Error('Clipboard unavailable');
      }
      setCopied(true);
      showToast('Share link copied to clipboard.', 'success');
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      showToast('Could not copy automatically. Select the link and copy it manually.', 'warning');
    }
  };

  const handleNativeShare = async () => {
    if (!shareResult.url || !canNativeShare) return;
    try {
      await navigator.share({
        title: lineup.name || 'Football Lineup',
        text: `Lineup: ${lineup.name || 'Matchday Lineup'}`,
        url: shareResult.url,
      });
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return;
      showToast('Native share failed. You can copy the link instead.', 'warning');
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Share lineup"
      description="Anyone with this link can view and save a copy of this lineup without an account."
    >
      <div className="space-y-4">
        {shareResult.error ? (
          <p className="rounded-[8px] border border-error/40 bg-error-subtle px-3 py-2 text-xs text-error" role="alert">
            {shareResult.error}
          </p>
        ) : (
          <>
            <div className="space-y-1.5">
              <label htmlFor="share-link-output" className="text-[13px] font-medium text-text-primary">
                Shareable link
              </label>
              <input
                id="share-link-output"
                type="text"
                readOnly
                value={shareResult.url}
                onFocus={(e) => e.currentTarget.select()}
                className="min-h-[44px] w-full rounded-[8px] border border-border bg-bg px-3 py-2 text-xs text-text-primary select-all"
              />
            </div>

            <div className="flex flex-wrap gap-2">
              <Button variant="primary" onClick={handleCopy}>
                {copied ? (
                  <>
                    <Check className="h-4 w-4" aria-hidden="true" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" aria-hidden="true" />
                    <span>Copy link</span>
                  </>
                )}
              </Button>

              {canNativeShare && (
                <Button variant="secondary" onClick={handleNativeShare}>
                  <Share2 className="h-4 w-4" aria-hidden="true" />
                  <span>Share...</span>
                </Button>
              )}
            </div>
          </>
        )}

        <div className="flex items-start gap-2 rounded-[8px] border border-border bg-bg p-3 text-xs text-text-secondary">
          <Lock className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
          <p>
            This link contains a snapshot of this lineup only (not your full squad). Data is encoded in the URL fragment and is not uploaded to any server, though anyone with the link can read it.
          </p>
        </div>
      </div>
    </Dialog>
  );
}
