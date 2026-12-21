# Phase 4 — event and membership-card schema contract

**Date:** 2026-12-21  
**Repository:** `zerrouguiabdelaziz41-png/CLUB-ERTHE` (`main`)  
**Scope:** Read-only source inspection. No SQL or database mutation was performed.

## 1. Event row contract

The frontend currently uses `select('*')` for public event loading, staff event loading, event creation and event updates. The event mapper consumes the following fields:

| Database field | Frontend use |
|---|---|
| `id` | Stable event identifier |
| `title` | Bilingual event title |
| `description` | Bilingual event description |
| `starts_at` | Calendar day/month/year and displayed time |
| `ends_at` | Optional event end |
| `location` | Event location |
| `cover_image_url` | Public event image |
| `capacity` | Remaining seats calculation; NULL currently falls back to 100 |
| `category` | Event category; fallback is general |
| `status` | Publication/workflow status |
| `age_group` | Optional target age group |
| `supervisor_name` | Optional supervisor display name |

Direct event INSERT writes:
`title, description, category, location, starts_at, ends_at, capacity, age_group, supervisor_name, cover_image_url, status, created_by`.

Direct event UPDATE writes:
`title, description, category, location, starts_at, ends_at, capacity, age_group, supervisor_name, cover_image_url` (only when a new image is supplied), and `updated_at`.

Creation sets `status='published'`. Status mutation allows `published | cancelled | completed | draft`. The app checks nonnegative capacity and date validity/range before writes; equivalent database constraints are still required because client validation is not a security boundary.

The mapper does not consume `created_at` or `updated_at`, but other staff/public list queries order by `starts_at`, and the table should retain audit timestamps. `created_by` is set from the current Auth user and must be protected by RLS. Since the frontend uses `select('*')`, any future extra columns will be returned automatically; this report records the known consumed contract, not a claim that the table has no additional columns.

## 2. Membership-card registry RPC — exact returned row shape

The admin page declares and consumes the following exact row shape from `admin_list_membership_cards()`:

- `profile_id uuid`
- `full_name text`
- `membership_number text | null`
- `membership_status text`
- `token_issued_at timestamptz | null`
- `token_expires_at timestamptz | null`
- `token_revoked_at timestamptz | null`
- `last_action_at timestamptz | null`
- `last_note text | null`

The frontend derives card states:
- `suspended` when membership status is suspended;
- `revoked` when a revocation timestamp exists;
- `not_issued` when no issue timestamp exists;
- `expired` when expiry has passed or membership is not approved;
- `active` only when membership is approved, issue timestamp exists, no revocation timestamp exists, and expiry is in the future.

The registry RPC is admin-only in the UI, but the database function must independently enforce admin authorization. It must not expose raw token secrets. The revocation RPC receives `p_profile_id uuid` and `p_note text`, is invoked only for a currently active card, and must audit the action.

## 3. Membership token and verification RPC contracts

### `get_my_membership_card_token()`
The frontend expects a scalar non-empty string. It creates a verification URL using that token. The function must only return the caller's own token and must not return a token for an arbitrary profile.

### `verify_membership_card(p_token text)`
The verification page expects a single JSON/object-like result with:
- `valid boolean`
- `name text` (optional)
- `membership_number text` (optional)
- `status text` (optional)
- `issued_at timestamptz` (optional)
- `expires_at timestamptz` (optional)
- `message text` (optional)

Invalid or unavailable tokens are rendered as an invalid result. The public verification response should disclose only the minimum card fields above, never the token itself, private contact details, or internal audit notes. The function should use a cryptographically random high-entropy token, store only a secure digest where feasible, compare safely, and enforce expiry/revocation/current membership status.

### `admin_revoke_membership_card_token(p_profile_id uuid, p_note text)`
The frontend expects no return payload. It must require trusted administrator authorization, revoke only the target profile's current token, and record the timestamp and note in an audit trail.

## 4. Registration review status mapping requires deliberate normalization

The frontend's UI-level `RequestStatus` is `approved | pending | rejected`. The review RPC callers send `approved` or `rejected`, while the registration table mappers recognize stored lifecycle values such as `pending`, `registered`, `attended`, `waitlisted`, `rejected`, and `cancelled`.

Therefore, SQL must not blindly create an enum containing only the three UI values. Each workflow RPC must explicitly map review decisions to the persistent registration lifecycle (for example, approval may transition a pending request to a registered state, while capacity may require waitlisting). The exact transition matrix and concurrency/capacity invariants must be verified against the approved business rules and legacy reference before implementation.

## 5. Current blocker assessment

The event fields consumed by the mapper and event write payloads are now source-identified. The membership-card RPC return shape is also source-identified. This removes two previously open contract questions, but does not make the database migration-ready by itself.

Still required before writing a first executable migration:
1. Complete the table-by-table SELECT/INSERT/UPDATE/DELETE policy matrix, including nested relationship joins and exact FK constraint names.
2. Extract all remaining RPC return shapes and state transitions, especially registration review, certificates and membership request review.
3. Verify the Auth profile bootstrap trigger and normalized phone unique index contract.
4. Freeze the admin bootstrap and role/responsibility authorization model.
5. Decide and test public-read behavior for `club-media` and all per-folder write permissions.
6. Implement a complete migration plus tests for RLS, RPC grants, concurrency, and Storage.

No files in the application and no database objects were changed in this inspection.
