import { ALL_SOURCES, ORDINARY_SOURCES } from 'ledger-tax/tax/types';

// The engine counts Treasury interest apart from other interest so a state can exempt it. This app taxes federal
// income only, where it behaves exactly like interest, so no form field or import row is shown for it.
const isShown = (source: string) => source !== 'treasuryInterest';

export const SHOWN_SOURCES = ALL_SOURCES.filter(isShown);
export const SHOWN_ORDINARY_SOURCES = ORDINARY_SOURCES.filter(isShown);
