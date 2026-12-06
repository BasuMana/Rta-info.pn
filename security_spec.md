# Security Specification — Ṛta Wealth Firestore Rules

## 1. Data Invariants
1. No investor can read or modify another investor's PII (`users/{uid}/private/info`), KYC submission, investment applications, holdings, ledger entries, or support tickets.
2. Only verified admins (`/admins/{uid}` or verified bootstrap super-admin `joshi.pashupati@gmail.com`) can approve/reject KYC submissions, publish/edit products, update CMS content, read public enquiries, or write immutable audit logs.
3. Ledger entries and audit logs are strictly append-only (no `update` or `delete` allowed from clients).
4. Public visitors can only read published CMS content, investment products, and research articles, and can submit public contact enquiries with strict schema validation.

## 2. Adversarial "Dirty Dozen" Payloads Tested Against Rules
1. Shadow role injection (`role: "Super Administrator"`) inside `users/{uid}` create payload -> Rejected by `hasOnly`.
2. Unverified email spoof claiming admin email (`email_verified: false`) -> Rejected by `isVerified()`.
3. Reading another user's `users/{otherUid}/private/info` -> Rejected by `isOwner(userId)`.
4. Unfiltered `list` on `investmentApplications` without `userId == request.auth.uid` -> Rejected by rule `allow list`.
5. Oversized 10KB string injected into `kycId` path -> Rejected by `isValidId()`.
6. Client setting `status: "Approved"` when creating own KYC submission -> Rejected (`status in ['Draft', 'Submitted']`).
7. Updating `kycSubmissions` after status reached `'Approved'` by non-admin -> Rejected by terminal state lock.
8. Client tampering with `amountNpr` after `investmentApplications` reached `'Payment Confirmed'` -> Rejected.
9. Client deleting or updating an immutable `ledgerEntries` record -> Rejected (`allow update, delete: if false`).
10. Client deleting or updating an immutable `auditLogs` record -> Rejected (`allow update, delete: if false`).
11. Unauthenticated client reading `enquiries` PII -> Rejected (`allow read: if isAdmin()`).
12. Client modifying `createdAt` or `userId` on update -> Rejected by immutability guards.
