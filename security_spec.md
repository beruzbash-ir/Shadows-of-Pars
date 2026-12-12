# Security Specification — Survival Arena Global Leaderboard

## 1. Data Invariants
1. **Zero PII Storage**: `/arena_scores/{userId}` documents NEVER store `email`, `phone`, `address`, or private account metadata. Only public warrior nickname (`displayName`), optional avatar URL (`photoUrl`), and Survival Arena combat telemetry (`score`, `wave`, `kills`, `maxCombo`, `biomeIndex`, `biomeName`, `heroLevel`, `weaponName`) are stored.
2. **Owner-Bound Identity & Verified Auth**: Creating or updating `/arena_scores/{userId}` requires `request.auth != null`, `request.auth.token.email_verified == true`, `isValidId(userId)`, `request.auth.uid == userId`, and `incoming().uid == request.auth.uid`, unless performed by a verified admin (`isAdmin()`).
3. **Banned User Gate**: Users whose `/users/{uid}` profile has `status == 'banned'` are blocked from submitting or updating scores.
4. **Strict Schema & Size Bounds**: Every string field enforces `.size()` limits (`displayName` 1..40, `photoUrl` 0..512, `biomeName` 1..64, `weaponName` 1..64, `uid` 1..128 regex-validated), every integer field enforces domain bounds (`score` 0..10,000,000, `wave` 1..999, `kills` 0..100,000, `maxCombo` 0..10,000, `biomeIndex` 0..6, `heroLevel` 1..20), and no extra/shadow keys are permitted (`hasAll` + `hasOnly` + `affectedKeys().hasOnly(...)`).
5. **Immutable Origin & Temporal Integrity**: `createdAt == request.time` and `updatedAt == request.time` on `create`. On `update`, `uid` and `createdAt` remain immutable and `updatedAt == request.time`.
6. **Monotonic High-Score Integrity & Admin Moderation**: Non-admin updates only succeed when improving or matching personal best. Client deletes are disabled for non-admins; `isAdmin()` may edit or delete fraudulent/test entries.

---

# Security Specification — Time Attack Speedrun Global Leaderboard

## 1. Data Invariants
1. **Zero PII Storage**: `/time_attack_scores/{entryId}` stores only public nickname (`displayName`), optional avatar URL (`photoUrl`), and stage speedrun metrics (`levelIndex`, `levelName`, `timeMs`, `deaths`, `kills`, `heroLevel`, `weaponName`).
2. **Composite Key Binding (`{levelIndex}_{uid}`)**: Creating or updating `/time_attack_scores/{entryId}` requires `isVerifiedUser()`, `isValidId(entryId)`, `incoming().uid == request.auth.uid`, and `entryId == string(incoming().levelIndex) + '_' + request.auth.uid` (plus `isNotBanned()`), or `isAdmin()` override.
3. **Admin Moderation**: Only `isAdmin()` may update arbitrary fields or delete records.

---

# Security Specification — Users, Admins, Ads, Announcements, Runtime Config & Audit Logs

## 1. Data Invariants
1. **PII Isolation (Split Collection)**: `/users/{userId}` stores zero PII (`uid`, `displayName`, `photoUrl`, `role`, `status`, `banReason`, `notes`, `heroLevel`, `maxKhan`, `shards`, `totalScore`, `lastSeenAt`, `createdAt`, `updatedAt`). Email addresses are isolated in `/users/{userId}/private/info` with `Master Gate` parent check (`exists(/users/{userId})`). Neither collection permits blanket `isSignedIn()` reads—only `isOwner(userId) || isAdmin()`.
2. **Anti-Privilege Escalation**: Non-admin users creating `/users/{uid}` MUST set `role == 'player'`, `status == 'active'`, `banReason == ''`, `notes == ''`. Updates by non-admins cannot alter `role`, `status`, `banReason`, or `notes`, and are blocked if `existing().status == 'banned'`.
3. **Bootstrapped Super Admin & Email Verification Guard**: `isBootstrappedAdmin()` strictly enforces BOTH `request.auth.token.email == 'beruzbash.ir@gmail.com'` AND `request.auth.token.email_verified == true`. Delegated `/admins/{userId}` records can only be created/updated/deleted by `isBootstrappedAdmin()`.
4. **Query Enforcer (Zero `get()`/`exists()` in `allow list`)**: Every `allow list` block strictly bounds `request.query.limit` (`1..200`) and filters `resource.data` (e.g., `resource.data.active == true || isBootstrappedAdmin()`) with zero DB lookups inside `list` rules.
5. **Ad & Announcement Integrity**: `/ads/{adId}` and `/announcements/{announcementId}` allow public `get` and `active == true` `list`, while all mutations (`create`, `update`, `delete`) require `isAdmin()`, strict key allowlisting (`hasAll`/`hasOnly`/`affectedKeys().hasOnly`), URL scheme regex (`^https?://.+`), integer range bounds (`durationSec` 5..60, `priority` 1..100), and `request.time` server timestamps.
6. **Immutable Audit Trail**: `/audit_logs/{logId}` allows `create` only by `isAdmin()` with `actorUid == request.auth.uid` and `createdAt == request.time`, and forbids all `update` and `delete`.

## 2. Adversarial "Dirty Dozen" Payloads (All Must Yield `PERMISSION_DENIED`)
1. **Unauthenticated Write to `/ads`**: Guest attempts `setDoc('/ads/evil', ...)`.
2. **Self-Admin Privilege Escalation**: Player `alice` writes `/users/alice` with `role: 'admin'`.
3. **Self-Unban Attack**: Banned player `alice` updates `/users/alice` setting `status: 'active'`.
4. **Unverified Admin Email Spoof**: User with `email: 'beruzbash.ir@gmail.com'` and `email_verified: false` tries to list `/users` or write `/ads`.
5. **Cross-User PII Read**: Player `alice` attempts `getDoc('/users/bob/private/info')`.
6. **Blanket User Directory Scrape**: Player `alice` runs `getDocs(collection(db, 'users'))`.
7. **Orphaned Private Info Write**: Client writes `/users/ghost/private/info` before parent `/users/ghost` exists.
8. **Shadow Ghost Field on Ad**: Admin or attacker includes `{ internalFlag: true }` on `/ads/didban`.
9. **XSS / `javascript:` URL in Ad**: Write `/ads/bad` with `url: 'javascript:alert(1)'`.
10. **Duration Out-of-Bounds**: Write `/ads/spam` with `durationSec: 9999` or `-5`.
11. **Non-SuperAdmin Delegating Admin**: Delegated admin tries to create `/admins/friend`.
12. **Audit Log Tampering**: Admin attempts `updateDoc` or `deleteDoc` on `/audit_logs/{logId}`.
