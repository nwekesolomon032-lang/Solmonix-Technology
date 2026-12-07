# SOLMONIX TECHNOLOGY — Security Specification (Phase 0)

## 1. Data Invariants

1. **Public Portfolio Isolation**: Public visitors can read only `projects` and `testimonials` where `published == true`, plus public `site_settings` (`main`). Draft or unpublished projects/testimonials are strictly restricted to verified admins (`solmonix.tech@gmail.com` with `email_verified == true` or registered in `/admins/{uid}`).
2. **Client Inquiry PII Protection**: Every document in `/inquiries/{inquiryId}` contains client PII (`fullName`, `email`, `phone`). Public visitors may only `create` an inquiry with `status == 'New'`, `notes == ''`, and server-enforced timestamps (`createdAt == request.time`, `updatedAt == request.time`). Reading, listing, updating, or deleting inquiries is strictly restricted to verified admins.
3. **Admin-Only Media & Activity Logs**: `/media/{mediaId}` and `/activities/{activityId}` are strictly restricted to verified admins for both reads and writes.
4. **No Self-Assigned Admin Roles**: `/admins/{adminId}` denies all client writes (`create`, `update`, `delete`).
5. **Document ID & Payload Bounds**: Every single-document target enforces `isValidId(id)` (`^[a-zA-Z0-9_-]+$`, `1..128` chars), strict field allowlists (`hasAll` + `hasOnly` on create; `affectedKeys().hasOnly(...)` on update), bounded string sizes, and bounded array lengths.

## 2. The "Dirty Dozen" Adversarial Payloads

1. **Unauthenticated Draft Project Read**: `GET /projects/draft-item` where `published: false` -> `PERMISSION_DENIED`.
2. **Unauthenticated Inquiry List Scraping**: `LIST /inquiries` -> `PERMISSION_DENIED`.
3. **Unauthenticated Inquiry Single-Doc Read**: `GET /inquiries/inq-1` -> `PERMISSION_DENIED`.
4. **Inquiry Status Escalation on Create**: `CREATE /inquiries/inq-2` with `status: "Completed"` -> `PERMISSION_DENIED`.
5. **Inquiry Shadow Field Injection**: `CREATE /inquiries/inq-3` with `status: "New"` plus extra `isAdminApproved: true` -> `PERMISSION_DENIED`.
6. **Inquiry Timestamp Forgery**: `CREATE /inquiries/inq-4` with backdated `createdAt: "2020-01-01T00:00:00Z"` -> `PERMISSION_DENIED`.
7. **ID Poisoning Attack**: `CREATE /inquiries/bad..id/../../etc` -> `PERMISSION_DENIED`.
8. **Denial-of-Wallet Oversized Description**: `CREATE /inquiries/inq-5` with 25,000-char `description` -> `PERMISSION_DENIED`.
9. **Admin Email Spoofing without Verification**: `WRITE /projects/proj-1` with `email: "solmonix.tech@gmail.com"` and `email_verified: false` -> `PERMISSION_DENIED`.
10. **Non-Admin Self-Promotion**: `CREATE /admins/attacker-uid` with `role: "admin"` -> `PERMISSION_DENIED`.
11. **Project Immutable `createdAt` Tampering**: `UPDATE /projects/proj-1` modifying `createdAt` -> `PERMISSION_DENIED`.
12. **Unbounded Array Injection on Project Tools**: `CREATE /projects/proj-2` with `tools` array of 40 items -> `PERMISSION_DENIED`.
