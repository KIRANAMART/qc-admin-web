import type {
  DocumentType,
  VendorApplication,
  VendorApplicationDocument,
  VendorApplicationEvent,
  VendorApplicationListItem
} from './types';

export const REQUIRED: DocumentType[] = [
  'gst_certificate',
  'pan_card',
  'fssai_licence',
  'bank_proof',
  'address_proof'
];

export const kycFile = (
  type: DocumentType,
  overrides: Partial<VendorApplicationDocument> = {}
): VendorApplicationDocument => ({
  id: `d-${type}`,
  type,
  file_name: `${type}.pdf`,
  mime_type: 'application/pdf',
  size_bytes: 1_258_291,
  uploaded_at: '2026-12-20T05:00:00Z',
  mark: 'to_check',
  marked_by: null,
  marked_at: null,
  ...overrides
});

export const okDocument = (
  type: DocumentType,
  overrides: Partial<VendorApplicationDocument> = {}
) =>
  kycFile(type, {
    mark: 'ok',
    marked_by: 'Meera Shah',
    marked_at: '2026-12-21T06:00:00Z',
    ...overrides
  });

export const event = (overrides: Partial<VendorApplicationEvent> = {}): VendorApplicationEvent => ({
  id: 'e1',
  status: 'submitted',
  submit_count: 1,
  by_vendor: true,
  by_name: 'Ramesh Gupta',
  requested_changes: [],
  reject_reason: null,
  note: null,
  happened_at: '2026-12-20T05:30:00Z',
  ...overrides
});

export const changesRequested = event({
  id: 'e2',
  status: 'changes_requested',
  by_vendor: false,
  by_name: 'Meera Shah',
  requested_changes: [
    { item: 'fssai_licence', reason: 'unreadable', message: 'Photo is blurred' },
    { item: 'shop_address', reason: 'details_do_not_match', message: null }
  ],
  happened_at: '2026-12-21T06:30:00Z'
});

/** Sent once, GST certificate OK, the other files to check. */
export function application(overrides: Partial<VendorApplication> = {}): VendorApplication {
  const documents = overrides.documents ?? [
    okDocument('gst_certificate'),
    ...REQUIRED.slice(1).map((type) => kycFile(type))
  ];
  return {
    id: 'a1',
    number: 'VA-000131',
    status: 'submitted',
    submit_count: 1,
    submitted_at: '2026-12-20T05:30:00Z',
    can_decide: true,
    can_approve: false,
    private_masked: false,
    business: {
      shop_name: 'Gupta Fresh Mart',
      legal_name: 'Gupta Traders',
      type: 'proprietorship',
      city: { id: 'blr', name: 'Bengaluru', state: 'Karnataka' },
      building_street: '18, 4th Cross',
      area: 'Jayanagar',
      pincode: '560011',
      sells: ['grocery', 'dairy'],
      delivery_mode: 'own_delivery',
      gstin: '29ABCDE1234F1Z5',
      pan: 'ABCDE1234F',
      fssai_number: '11220334000456',
      fssai_valid_until: '2028-06-30',
      address_proof_type: 'electricity_bill',
      drug_licence_number: null,
      drug_licence_valid_until: null
    },
    owner: { name: 'Ramesh Gupta', phone: '+919800000101', email: 'ramesh@example.test' },
    bank_account: { name: 'Ramesh Gupta', account_number: '•••• 4321', ifsc: 'HDFC0000123' },
    documents,
    required_documents: REQUIRED,
    documents_ok: documents.filter((one) => one.mark === 'ok').length,
    checks: {
      pan_matches_gstin: true,
      gstin_state_matches_city: true,
      tax_ids_unused: true,
      bank_name_matches_legal_name: false
    },
    vendor: null,
    previous_application: null,
    history: [event()],
    created_at: '2026-12-19T05:30:00Z',
    updated_at: '2026-12-21T06:00:00Z',
    ...overrides
  };
}

export const allOk = (overrides: Partial<VendorApplication> = {}) =>
  application({
    documents: REQUIRED.map((type) => okDocument(type)),
    can_approve: true,
    ...overrides
  });

export const row = (
  overrides: Partial<VendorApplicationListItem> = {}
): VendorApplicationListItem => ({
  id: 'a1',
  number: 'VA-000131',
  shop_name: 'Gupta Fresh Mart',
  city: { id: 'blr', name: 'Bengaluru' },
  delivery_mode: 'own_delivery',
  documents: { ok: 1, required: 5 },
  status: 'submitted',
  submit_count: 1,
  submitted_at: new Date(Date.now() - 4 * 24 * 3600 * 1000).toISOString(),
  ...overrides
});

export const page = (rows: VendorApplicationListItem[], total = rows.length, all = 21) => ({
  data: rows,
  meta: {
    current_page: 1,
    per_page: 20,
    last_page: Math.max(1, Math.ceil(total / 20)),
    total,
    status_counts: { submitted: total, changes_requested: 2, approved: 12, rejected: 1, all }
  }
});
