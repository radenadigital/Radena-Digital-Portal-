# Security Specification (`Mesin Digital` Firestore)

## 1. Data Invariants
1. **Admin Authority**: Only verified Google accounts matching the bootstrapped admin (`rocky.sastradjumena@gmail.com` with `email_verified == true`) or listed in `/admins/{uid}` may create, edit, or delete `/courses` and `/catalogItems`.
2. **Course & Catalog Integrity**: Every `/courses/{courseId}` and `/catalogItems/{itemId}` document must match `id == courseId`/`itemId`, enforce strict field key allowlists (`hasAll` + `hasOnly`), enforce string/array length limits, and verify `createdAt == request.time` / `updatedAt == request.time`.
3. **Immutable Ownership & Timestamps**: `id`, `createdBy`, and `createdAt` can never be mutated on update.
4. **PII Isolation & Verified Email Binding**: `/users/{userId}` and `/fullAccessMembers/{memberKey}` contain private PII (`email`, `phone`, `city`, `bio`, `completedLessons`). Non-admin users may only create or update their own `/users/{userId}` document when email-verified (`request.auth.token.email_verified == true`) and with `email == request.auth.token.email.lower()`; `get` is restricted to owner or `isAdmin()`, and `list` is strictly restricted to `isAdmin()`. Verified admins (`isAdmin()`) may create, edit, and delete `/users/{userId}` records within strict schema validation bounds. `/fullAccessMembers/{memberKey}` can only be created/deleted/listed broadly by `isAdmin()`, while verified users may only read/query the record matching their own verified `request.auth.token.email`.
5. **No Self-Privilege Escalation**: Regular users cannot create or delete `/admins/{uid}` or `/fullAccessMembers/{memberKey}` documents; only admins can grant Full Akses and only the bootstrapped admin can manage `/admins`.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return PERMISSION_DENIED)
1. **Unauthenticated Course Write**: Anonymous user attempts `create` on `/courses/hack-1`.
2. **Non-Admin Authenticated Course Write**: Regular signed-in member attempts `create` or `delete` on `/courses/course-1`.
3. **Unverified Admin Email Spoof**: User claims admin email with `email_verified: false` and tries `create` on `/catalogItems/item-1`.
4. **Shadow Field Injection on Course**: Admin payload includes `"isFeatured": true` on `/courses/course-1` create (`hasOnly` rejects).
5. **ID Poisoning**: Document ID contains spaces or exceeds 128 chars (`isValidId` rejects).
6. **Oversized Lessons Array**: Course submitted with 51 lessons (`lessons.size() <= 50` rejects).
7. **Unsafe URL Injection**: Catalog item submitted with `url: "javascript:alert(1)"` (`^https?://.+` rejects).
8. **Client Timestamp Forgery**: Payload attempts to spoof `createdAt` or `updatedAt` != `request.time`.
9. **Immutable Owner Tampering**: Update attempts to change `createdBy` on `/courses/course-1`.
10. **Cross-User PII Read & Email Spoof**: Authenticated User A attempts `get` on `/users/userB`, writes a mismatched `email` on `/users/userA`, or queries `/fullAccessMembers` for User B's email.
11. **User List Scraping**: Non-admin authenticated user attempts `list` on `/users` or unrestrained `list` on `/fullAccessMembers`.
12. **Self-Admin / Self-Full-Access Escalation**: Authenticated User A attempts `create` on `/admins/userA` or `/fullAccessMembers/hashA`, or unverified user attempts `create` on `/users/userA`.
