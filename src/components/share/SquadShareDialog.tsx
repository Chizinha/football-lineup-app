import { useMemo, useState } from 'react';
import { Check, Copy, Lock, Share2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { Input } from '@/components/ui/Input';
import { useToast } from '@/components/ui/Toast';
import { buildSquadShareUrl } from '@/sharing/squadShareLink';
import type { Player } from '@/types';

interface SquadShareDialogProps {
  open: boolean;
  onClose: () => void;
  players: Player[];
}

export function SquadShareDialog({ open, onClose, players }: SquadShareDialogProps) {
  const { showToast } = useToast();
  const [squadName, setSquadName] = useState('');
  const [copied, setCopied] = useState(false);

  const shareResult = useMemo(() => {
    if (!open) return { url: '', error: null as string | null };
    try {
      return {
        url: buildSquadShareUrl(players, squadName),
        error: null as string | null,
      };
    } catch (err) {
      return {
        url: '',
        error: err instanceof Error ? err.message : 'Could not generate squad share link.',
      };
    }
  }, [open, players, squadName]);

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
      showToast('Squad share link copied to clipboard.', 'success');
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      showToast('Could not copy automatically. Select the link and copy it manually.', 'warning');
    }
  };

  const handleNativeShare = async () => {
    if (!shareResult.url || !canNativeShare) return;
    try {
      await navigator.share({
        title: squadName.trim() || 'Football Squad',
        text: `Squad (${players.length} players)`,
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
      title="Share squad"
      description="Share your player roster with another coach or device so they can review and merge changes per player."
    >
      <div className="space-y-4">
        <Input
          id="share-squad-name"
          label="Squad label (optional)"
          value={squadName}
          onChange={(e) => setSquadName(e.target.value)}
          placeholder="e.g. U14 First Team"
          maxLength={60}
        />

        {shareResult.error ? (
          <p
            className="rounded-[8px] border border-error/40 bg-error-subtle px-3 py-2 text-xs text-error"
            role="alert"
          >
            {shareResult.error}
          </p>
        ) : (
          <>
            <div className="space-y-1.5">
              <label
                htmlFor="squad-share-link-output"
                className="text-[13px] font-medium text-text-primary"
              >
                Shareable squad link ({players.length}{' '}
                {players.length === 1 ? 'player' : 'players'})
              </label>
              <input
                id="squad-share-link-output"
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
            Only your squad list (names, shirt numbers, and preferred positions) is encoded in this URL fragment. Nothing is sent to a server.
          </p>
        </div>
      </div>
    </Dialog>
  );
}
