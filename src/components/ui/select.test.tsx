import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/react';
import { Modal } from 'ledger-kit';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './select';

/**
 * An open Select (defaultOpen sidesteps simulating a Radix pointer open in jsdom).
 * `position="popper"` avoids item-aligned's heavier measurement, which jsdom can't do.
 */
function OpenSelect() {
  return (
    <Select defaultOpen>
      <SelectTrigger>
        <SelectValue placeholder="Pick" />
      </SelectTrigger>
      <SelectContent position="popper">
        <SelectItem value="alpha">Alpha</SelectItem>
        <SelectItem value="beta">Beta</SelectItem>
      </SelectContent>
    </Select>
  );
}

describe('Modal + Select portal wiring (regression: inert dropdown)', () => {
  // jsdom models neither the top layer nor `inert`, so it can't reproduce the
  // unclickable-dropdown symptom directly. It CAN prove the mechanism that prevents
  // it: inside a Modal, the Select content must portal INTO the dialog subtree (not
  // document.body) so it lands in the same non-inert top-layer node as the dialog.
  it('portals Select content into the dialog element when inside a Modal', () => {
    render(
      <Modal open onClose={() => {}}>
        <OpenSelect />
      </Modal>,
    );
    const dialog = document.querySelector('dialog');
    const content = document.querySelector('[data-slot="select-content"]');
    expect(dialog).not.toBeNull();
    expect(content).not.toBeNull();
    expect(dialog!.contains(content)).toBe(true);
  });

  it('portals Select content to document.body (not a dialog) outside a Modal', () => {
    render(<OpenSelect />);
    const content = document.querySelector('[data-slot="select-content"]');
    expect(content).not.toBeNull();
    // No modal → useModalContainer() is null → default body portal, not inside a dialog.
    expect(content!.closest('dialog')).toBeNull();
    expect(document.querySelector('dialog')).toBeNull();
  });
});
