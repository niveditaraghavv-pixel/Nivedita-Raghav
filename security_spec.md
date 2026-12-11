# RetenSight Security Specification & Payload-First TDD

## 1. Data Invariants
1. **Owner-Only Profile & PII Isolation**: Only the authenticated, email-verified user whose `request.auth.uid` matches `{userId}` may read (`get`), create, or update `/users/{userId}` or `/users/{userId}/private/info`. Unauthenticated users and other signed-in users are strictly denied.
2. **Split-Collection PII**: Email addresses (`email`) never appear in `/users/{userId}`; they are stored exclusively in `/users/{userId}/private/info` with `docId == 'info'` and `isOwner(userId)` enforcement.
3. **Immutable Identity & Creation Timestamps**: `uid` must equal `request.auth.uid` and `createdAt` must equal `request.time` on creation; both `uid` and `createdAt` are immutable on update, and `updatedAt` must equal `request.time`.
4. **No Blanket Collection Listing**: `allow list` is explicitly denied (`false`) on both `/users` and `/users/{userId}/private` to prevent user enumeration or scraping.
5. **Strict Key & Volumetric Bounds**: No shadow fields (`keys().hasOnly(...)` on create, `affectedKeys().hasOnly(...)` on update) and explicit `.size()` bounds on every string.

## 2. The "Dirty Dozen" Attack Payloads (Expected: `PERMISSION_DENIED`)
1. **Unauthenticated read** on `/users/user_1` -> Denied (`isSignedIn()` false).
2. **Cross-user read** on `/users/user_2` signed in as `user_1` -> Denied (`isOwner` false).
3. **Cross-user private PII read** on `/users/user_2/private/info` as `user_1` -> Denied.
4. **Blanket list query** (`collection(db, 'users')`) -> Denied (`allow list: if false`).
5. **Unverified email write** (`email_verified == false`) on `/users/user_1` -> Denied (`isVerifiedUser()` false).
6. **Shadow field injection** on create (`{ ...validProfile, isAdmin: true }`) -> Denied (`keys().hasOnly` rejects `isAdmin`).
7. **Shadow field injection** on update (`{ preferredSection: 'story', role: 'superadmin' }`) -> Denied (`affectedKeys().hasOnly` rejects `role`).
8. **Identity spoofing** (`{ ...validProfile, uid: 'victim_uid' }`) on `/users/attacker_uid` -> Denied (`data.uid == request.auth.uid` false).
9. **ID poisoning / oversized path** on `/users/${'a'.repeat(200)}` -> Denied (`isValidId` rejects `> 128` chars).
10. **Invalid enum value** (`preferredSection: 'admin_panel'`) -> Denied (`in ['overview', 'explorer', 'signals', 'story', 'ask', 'data']`).
11. **Client-forged timestamp** (`createdAt: new Date('2020-01-01')`) -> Denied (`incoming().createdAt == request.time`).
12. **Immutable field tampering** on update (`uid` or `createdAt` modified) -> Denied (`incoming().uid == existing().uid && incoming().createdAt == existing().createdAt`).

## 3. Rules Verification Reference (`firestore.rules.test.ts` Blueprint)
Every create/update on `/users/{userId}` and `/users/{userId}/private/{docId}` is validated via `isValidUserProfile(incoming())` and `isValidPrivateUserAccount(incoming())`, enforcing `isVerifiedUser()`, `isValidId()`, exact key allowlists, field types/sizes, and server `request.time` timestamps.
