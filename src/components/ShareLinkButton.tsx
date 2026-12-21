import { useState } from 'react';
import { shareHash } from '../shareLink';
import type { TaxInput } from 'ledger-tax/tax/types';

/** Copies a shareable link that encodes the current inputs in the URL hash. */
export function ShareLinkButton({ input }: { input: TaxInput }) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    const url = `${window.location.origin}${window.location.pathname}${shareHash(input)}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // clipboard unavailable (e.g. insecure context) — no-op
    }
  };

  return (
    <button type="button" className="button w-full" onClick={copy}>
      {copied ? 'Link copied' : 'Copy share link'}
    </button>
  );
}
