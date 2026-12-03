# Security Specification: Weekly Torah Portion Admin Overrides

## 1. Data Invariants
1. **Default-Deny Baseline**: Every unspecified path in Firestore is denied (`read, write: if false`).
2. **Admin-Only Mutations**: Only verified administrators (`isBootstrappedAdmin()` with `email` in `['urimdesign7@gmail.com', 'urimday@gmail.com']` and `email_verified == true` OR an existing `/admins/{request.auth.uid}` record with verified email) may `create`, `update`, or `delete` documents in `/portion_overrides/{portionId}`, `/portion_reading_overrides/{portionId}`, `/portion_scripture_videos/{portionId}`, `/portion_memory_verse_videos/{portionId}`, or `/remittance_settings/{settingId}`.
3. **Bootstrapped-Admin-Only RBAC Registry**: Only the bootstrapped primary administrators may `create`, `update`, or `delete` `/admins/{userId}` records. Regular users cannot self-assign or escalate roles.
4. **No PII or Account Number Exposure**: `/portion_overrides`, `/portion_reading_overrides`, `/portion_scripture_videos`, `/portion_memory_verse_videos`, and `/remittance_settings` store zero private user PII and zero bank account numbers (`settingId`, `recipientLabel`, `remittanceUrl`, `secondaryRemittanceUrl`, `noticeMessage`, `isPublished`, `updatedByUid`, `createdAt`, `updatedAt`). Legacy `/donation_settings` is denied by default. `/admins/{userId}` contains no email/phone and is only readable (`get`) by the document owner (`request.auth.uid == userId`) or an admin.
5. **Path & Payload Validation**: Every write enforces `isValidId()` on document IDs, strict `keys().hasAll(...)` / `keys().hasOnly(...)` checks on creation, `affectedKeys().hasOnly(...)` on update, immutable `createdAt`/`portionId`/`settingId`/`uid`/`isPublished`, strict `request.time` timestamps, bounded string lengths (`<= 60` for recipient label, `<= 400` for notice, `<= 200` for reading ranges and video title, `<= 500` for URLs), and HTTPS / YouTube URL regex validation.

## 2. The "Dirty Dozen" Attack Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated Write to `portion_overrides` or `portion_reading_overrides`**: Anonymous client attempts `setDoc`. Denied by `isVerifiedUser()` & `isAdmin()`.
2. **Signed-In Non-Admin Write**: Regular Google user (not bootstrapped email, not in `/admins`) attempts `setDoc`/`updateDoc` on `portion_reading_overrides`. Denied by `isAdmin()`.
3. **Unverified Email Spoof**: User with matching email but `email_verified: false` attempts write. Denied by `request.auth.token.email_verified == true`.
4. **Self-Assigned Admin Escalation**: Non-admin user attempts `setDoc` on `/admins/{myUid}` with `role: "admin"`. Denied by `isBootstrappedAdmin()`.
5. **Shadow Field Injection on Create**: Admin sends `portion_reading_overrides` create payload with extra ghost field `isVerified: true`. Denied by `data.keys().hasOnly(...)`.
6. **Shadow Field Injection on Update**: Admin sends `portion_reading_overrides` update touching `createdAt` or `ghostField`. Denied by `affectedKeys().hasOnly(['parashahReading', 'haftarahReading', 'britChadashahReading', 'updatedByUid', 'updatedAt'])`.
7. **Malicious Non-YouTube / `javascript:` URL**: Admin submits `videoUrl: "javascript:alert(1)"` or `"https://evil.example.com/phish"`. Denied by regex check in `isValidPortionVideoOverride`.
8. **Resource Exhaustion / String Poisoning**: Admin submits `parashahReading` > 200 chars, `videoTitle` > 200 chars, or `videoUrl` > 500 chars. Denied by `.size()` checks.
9. **Path ID Poisoning**: Attacker targets `/portion_reading_overrides/bad$id..with..slash` or > 128 chars. Denied by `isValidId(portionId)`.
10. **Identity Spoofing**: Admin submits `updatedByUid` matching another user's UID instead of `request.auth.uid`. Denied by `data.updatedByUid == request.auth.uid`.
11. **Backdated / Forged Timestamp**: Admin submits client-supplied `Date` for `createdAt` or `updatedAt` instead of `serverTimestamp()`. Denied by `== request.time`.
12. **PII / Admin Registry Enumeration**: Non-admin authenticated user tries `getDocs(collection(db, 'admins'))` or `getDoc(doc(db, 'admins', otherUid))`. Denied by `allow list: if isBootstrappedAdmin() ...` and `allow get: if request.auth.uid == userId || isAdmin()`.
