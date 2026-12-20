import { useEffect, useState } from 'react';
import { ModalContainerContext } from './modal-context';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  /** id of the element labelling the dialog, for aria-labelledby. */
  labelledBy?: string;
  className?: string;
  /** Fixed (non-scrolling) region pinned to the top — e.g. a title + close button. */
  header?: React.ReactNode;
  /** Fixed (non-scrolling) region pinned to the bottom — e.g. an action row. */
  footer?: React.ReactNode;
  children: React.ReactNode;
}

/**
 * A modal built on the native `<dialog>` element's `showModal()`. Chosen over a
 * portal/overlay library because it gives us, for free: rendering in the browser's
 * top layer (no z-index juggling), a `::backdrop` (dimmed by `.dialog::backdrop`), focus
 * trapping, an inert background, and exactly the dismissal we want —
 * Esc closes (the native default), a backdrop click does not (there is no native
 * light-dismiss, so we simply don't add one). The only bridge to React is syncing the
 * imperative open/close with the `open` prop below.
 */
export function Modal({ open, onClose, labelledBy, className = '', header, footer, children }: ModalProps) {
  // A callback ref (state) rather than useRef so the container context updates once the
  // dialog mounts, giving portaled overlays a target to render into.
  const [dialog, setDialog] = useState<HTMLDialogElement | null>(null);

  useEffect(() => {
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    else if (!open && dialog.open) dialog.close();
  }, [open, dialog]);

  // Lock background scroll while the modal is open.
  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, [open]);

  return (
    <dialog
      ref={setDialog}
      aria-labelledby={labelledBy}
      onClose={onClose}
      // A flex column so the header and footer stay fixed while only the body scrolls. `open:flex`
      // (not plain `flex`) so a closed dialog keeps the user-agent `display: none`. p-0 because the
      // padding lives on the regions.
      className={`dialog flex-col overflow-hidden p-0 open:flex ${className}`}
    >
      <ModalContainerContext.Provider value={dialog}>
        {header && <div className="shrink-0 border-b px-5 py-4">{header}</div>}
        <div className={`min-h-0 overflow-y-auto px-5 ${header ? 'pt-4' : 'pt-5'} ${footer ? 'pb-4' : 'pb-5'}`}>
          {children}
        </div>
        {footer && <div className="shrink-0 border-t px-5 py-4">{footer}</div>}
      </ModalContainerContext.Provider>
    </dialog>
  );
}
