'use client';

import { createContext, useContext } from 'react';
import type { Vendor, VendorAbilities } from '../types';

export interface VendorPageData {
  vendor: Vendor;
  abilities: VendorAbilities;
}

/** The vendor the layout loaded, so changing tabs loads (and audits) nothing again. */
export const VendorPageContext = createContext<VendorPageData | null>(null);

/** Null until the vendor is loaded: a tab then draws nothing, the layout shows the skeleton. */
export const useVendorPage = () => useContext(VendorPageContext);
