/**
 * Security Rules Specification Tests (Dirty Dozen Adversarial Suite)
 * Verifies invariants documented in security_spec.md against firestore.rules.
 */

export interface DirtyDozenCase {
  id: number;
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  auth: { uid?: string; email?: string; email_verified?: boolean } | null;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const dirtyDozenPayloads: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Unauthenticated Draft Project Read',
    operation: 'get',
    path: '/projects/draft-item',
    auth: null,
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Unauthenticated Inquiry List Scraping',
    operation: 'list',
    path: '/inquiries',
    auth: null,
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Unauthenticated Inquiry Single-Doc Read',
    operation: 'get',
    path: '/inquiries/inq-1',
    auth: null,
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Inquiry Status Escalation on Create',
    operation: 'create',
    path: '/inquiries/inq-2',
    auth: null,
    payload: {
      fullName: 'Test Client',
      email: 'client@example.com',
      phone: '+2349161407826',
      businessName: 'Acme',
      serviceRequired: 'Website Design',
      budget: '$1,500 - $3,000',
      timeline: '4 Weeks',
      description: 'Need a modern corporate website.',
      attachmentName: '',
      attachmentUrl: '',
      source: 'contact_form',
      status: 'Completed',
      notes: '',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Inquiry Shadow Field Injection',
    operation: 'create',
    path: '/inquiries/inq-3',
    auth: null,
    payload: {
      fullName: 'Test Client',
      email: 'client@example.com',
      phone: '+2349161407826',
      businessName: 'Acme',
      serviceRequired: 'Website Design',
      budget: '$1,500 - $3,000',
      timeline: '4 Weeks',
      description: 'Need a modern corporate website.',
      attachmentName: '',
      attachmentUrl: '',
      source: 'contact_form',
      status: 'New',
      notes: '',
      isAdminApproved: true,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Inquiry Timestamp Forgery',
    operation: 'create',
    path: '/inquiries/inq-4',
    auth: null,
    payload: {
      fullName: 'Test Client',
      email: 'client@example.com',
      phone: '+2349161407826',
      businessName: 'Acme',
      serviceRequired: 'Website Design',
      budget: '$1,500 - $3,000',
      timeline: '4 Weeks',
      description: 'Need a modern corporate website.',
      attachmentName: '',
      attachmentUrl: '',
      source: 'contact_form',
      status: 'New',
      notes: '',
      createdAt: '2020-01-01T00:00:00Z',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'ID Poisoning Attack',
    operation: 'create',
    path: '/inquiries/bad..id',
    auth: null,
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Oversized Description Payload',
    operation: 'create',
    path: '/inquiries/inq-5',
    auth: null,
    payload: {
      description: 'x'.repeat(25000),
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Unverified Admin Email Spoofing',
    operation: 'create',
    path: '/projects/proj-1',
    auth: { uid: 'spoof-uid', email: 'solmonix.tech@gmail.com', email_verified: false },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Non-Admin Self-Promotion',
    operation: 'create',
    path: '/admins/attacker-uid',
    auth: { uid: 'attacker-uid', email: 'attacker@example.com', email_verified: true },
    payload: { email: 'attacker@example.com', role: 'admin' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Project Immutable createdAt Tampering',
    operation: 'update',
    path: '/projects/proj-1',
    auth: { uid: 'admin-uid', email: 'solmonix.tech@gmail.com', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Unbounded Array Injection on Project Tools',
    operation: 'create',
    path: '/projects/proj-2',
    auth: { uid: 'admin-uid', email: 'solmonix.tech@gmail.com', email_verified: true },
    payload: { tools: Array.from({ length: 40 }, (_, i) => `Tool-${i}`) },
    expected: 'PERMISSION_DENIED',
  },
];
