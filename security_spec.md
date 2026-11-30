# ScaleVault Security Specification

## 1. Data Invariants
1. **Strict Owner Isolation**: Every diecast model, photo, valuation snapshot, goal, and preference document resides under `/users/{userId}/...` and may only be read, listed, created, updated, or deleted by the verified authenticated user whose `request.auth.uid == userId` and `request.auth.token.email_verified == true`.
2. **Master Gate Integrity**: Every photo document in `/users/{userId}/diecasts/{diecastId}/photos/{photoId}` must belong to an existing (or atomically created via `existsAfter`/`getAfter`) parent diecast owned by the same `request.auth.uid`.
3. **Immutable Lineage**: `id`, `ownerId`, `diecastId`, and `createdAt` cannot be modified after creation.
4. **Temporal Integrity**: `createdAt` and `updatedAt` must equal `request.time` on creation, and `updatedAt` must equal `request.time` on update.
5. **Volumetric & Type Bounds**: Every string enforces a `.size()` limit, numeric prices/counts/targets enforce positive or non-negative upper bounds, `condition` is restricted to `['Carded', 'Loose', 'Boxed', 'Mint']`, `editionTier` and `bodyStyle` are restricted to curated allowlists, goal `type` is restricted to `['total_count', 'target_value']`, `isWishlist` is boolean, and document IDs match `^[a-zA-Z0-9_\-]+$`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Cross-Tenant Read/Write**: User B attempts `get`/`create` under `/users/userA/diecasts/item_1`. -> `PERMISSION_DENIED`.
2. **Unverified Email Spoof**: User with `email_verified: false` attempts to write a diecast or goal. -> `PERMISSION_DENIED`.
3. **OwnerId Spoofing**: User A creates a diecast or goal under `/users/userA/...` with `ownerId: "userB"`. -> `PERMISSION_DENIED`.
4. **Shadow Ghost Field**: User A creates or updates a diecast or goal with an extra `isAdmin: true` field. -> `PERMISSION_DENIED` (`hasOnly` rejection).
5. **Missing Required Field**: User A omits `marketValueInr` or `targetAmount` on create. -> `PERMISSION_DENIED` (`hasAll` rejection).
6. **ID Poisoning**: User A attempts to write to `/users/userA/diecasts/bad$id..!` or 200-char ID. -> `PERMISSION_DENIED` (`isValidId` rejection).
7. **Timestamp Forgery**: User A supplies a backdated `createdAt` instead of `request.time`. -> `PERMISSION_DENIED`.
8. **Immutable Field Mutation**: User A attempts to change `createdAt` or `ownerId` during `update`. -> `PERMISSION_DENIED`.
9. **Negative / Zero Goal Injection**: User A sets `marketValueInr: -500` or goal `targetAmount: 0`. -> `PERMISSION_DENIED`.
10. **Invalid Enum Condition / Goal Type**: User A sets `condition: "Scraped"` or goal `type: "arbitrary"`. -> `PERMISSION_DENIED`.
11. **Oversized Photo Payload**: User A attempts to store a 900KB `dataUrl` inside a photo doc (`> 450000` bytes). -> `PERMISSION_DENIED`.
12. **Orphaned Photo Creation**: User A creates a photo under a non-existent `diecastId`. -> `PERMISSION_DENIED` (`existsAfter`/`getAfter` Master Gate rejection).
