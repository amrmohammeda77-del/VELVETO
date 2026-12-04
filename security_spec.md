# Security Specification — Phase 0 (Payload-First Security TDD)

## 1. Core Data Invariants
1. **Admin Authority Isolation**: Only users listed in `/admins/{uid}` or the verified bootstrap administrator (`request.auth.token.email == 'amrmohameda77@gmail.com' && request.auth.token.email_verified == true`) can create, update, or delete catalog items, inventory, coupons, shipping zones, store settings, or other admins.
2. **No Self-Privilege Escalation**: Creating or updating `/users/{userId}` strictly enforces `role == 'customer'` and rejects any attempt to set `role: 'admin'`, `isAdmin: true`, or shadow fields.
3. **PII Isolation**: `/users/{userId}` and `/users/{userId}/addresses/{addressId}` and `/wishlists/{userId}` and `/carts/{userId}` are strictly readable and writable only by the owning UID (`request.auth.uid == userId`) or a verified Admin.
4. **Order & Payment Integrity**: Customers may only read/list their own orders (`resource.data.userId == request.auth.uid`), never another customer's orders. Customers cannot self-mark an order `paid` or change `orderStatus` after creation; only verified admins or server-side Paymob webhook verification can advance payment/order status.
5. **Review Anti-Spoofing**: Clients creating a review in `/reviews/{reviewId}` must set `userId == request.auth.uid`, `approved == false`, and cannot forge `verifiedPurchase: true` unless verified by an admin/server record.
6. **Path Variable Hardening & Volumetric Bounds**: All document IDs are validated with `isValidId(id)` (`^[a-zA-Z0-9_-]{1,128}$`). Every string and list enforces explicit `.size()` bounds.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Privilege Escalation on User Profile**: `POST /users/uid123` with `{ role: "admin", ... }` -> **Expected: PERMISSION_DENIED**.
2. **Shadow Ghost Field Injection**: `PATCH /users/uid123` with `{ fullName: "Ali", isSuperAdmin: true }` -> **Expected: PERMISSION_DENIED**.
3. **Cross-User PII Read**: `GET /users/victim_uid/addresses/addr1` as `attacker_uid` -> **Expected: PERMISSION_DENIED**.
4. **Cross-User Order Scraping (`allow list`)**: `LIST /orders` without `where("userId", "==", attacker_uid)` -> **Expected: PERMISSION_DENIED**.
5. **Unverified Email Spoofing**: Request with `token.email = 'amrmohameda77@gmail.com'` and `token.email_verified = false` writing to `/products/p1` -> **Expected: PERMISSION_DENIED**.
6. **Client-Side Payment Forgery**: Customer updates `/orders/ord1` setting `paymentStatus: "paid"` -> **Expected: PERMISSION_DENIED**.
7. **Client-Side Price Tampering**: Customer updates `/orders/ord1` setting `totalPiasters: 100` -> **Expected: PERMISSION_DENIED**.
8. **Negative Inventory Injection**: Non-admin attempts `PATCH /product_variants/v1` with `availableStock: 999` -> **Expected: PERMISSION_DENIED**.
9. **ID Poisoning (1.5KB Junk ID)**: `GET /products/${"a".repeat(1500)}` -> **Expected: PERMISSION_DENIED**.
10. **Review Pre-Approval Forgery**: Customer creates `/reviews/r1` with `approved: true` -> **Expected: PERMISSION_DENIED**.
11. **Temporal Timestamp Forgery**: Creating `/reviews/r1` with `createdAt` not equal to `request.time` -> **Expected: PERMISSION_DENIED**.
12. **Coupon Tampering**: Customer modifies `/coupons/SAVE20` setting `value: 100` -> **Expected: PERMISSION_DENIED**.
