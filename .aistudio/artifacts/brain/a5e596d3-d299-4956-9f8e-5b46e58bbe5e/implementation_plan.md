# بيبو الكلب — Admin Operations, Egyptian Center-Level Shipping & Social Channels Upgrade

A comprehensive upgrade to the **بيبو الكلب | Bebo El-Kalb** Admin Console and Storefront that adds real-time customer sign-in tracking, streamlines product and inventory management with direct quantity control, introduces automatic Egyptian governorate-and-center shipping rules, and connects clickable WhatsApp, Instagram, TikTok, and Facebook icons across the storefront.

---

### User Review & Critical Decisions

> [!IMPORTANT]
> All core workflow decisions confirmed during clarification are locked into this plan and require your final approval before code changes begin.

- **Confirmed Decision 1 — Customers & New Sign-In Alerts**: Display a live **Total Registered Accounts** counter alongside a prominent **New Sign-In Alert Banner** (with a sidebar badge count and "Mark Reviewed" action) whenever a new user creates an account or signs in, backed by a unified table pairing registered account details with each customer's order count and total EGP spend.
- **Confirmed Decision 2 — Simplified Products & Categories**: Replace the jargon-heavy creation screen with an intuitive **4-field quick form** (**Name**, **Price in EGP**, **Stock Quantity**, **Product Image** with instant preview) plus an optional **Category** picker and side-by-side category manager. Technical details (SKU, size/unit, English text, secondary descriptions) auto-generate sensibly and remain tucked inside an optional expandable drawer.
- **Confirmed Decision 3 — Shipping Over Governorate Centers (`المراكز`)**: Use a **governorate-level default shipping fee** (with free-shipping threshold and Cash on Delivery toggle), while giving each governorate a dedicated expandable **Centers & Districts (`المراكز / المناطق`)** list where you can override the shipping price for any specific center or pause/disable delivery to that center individually. All existing zones will include official Egyptian centers, and adding any of Egypt's 27 governorates later automatically populates its official centers.
- **Confirmed Decision 4 — Social Media Placement**: Add a dedicated **وسائل التواصل (Social Media)** tab in the Admin Console for WhatsApp, Instagram, TikTok, and Facebook, and render clickable app icons in the **Footer**, on the **Contact Us page**, and via the **floating WhatsApp button** whenever configured.

---

### 1. Overview & Core Concept

- **What It Does**: Empowers the store owner of **بيبو الكلب** to manage every daily operation—monitoring newly signed-in customer accounts, adding products in seconds without SKU confusion, adjusting product stock directly while watching checkout orders deduct inventory automatically, configuring delivery rates down to specific Egyptian centers (`مراكز`), and linking store social media accounts straight to customer-facing app icons.
- **Target Audience / Persona**: Single store administrator accessing the password-protected Admin Console (Arabic RTL primary, English LTR supported), and Egyptian online shoppers browsing and checking out from any governorate and center across Egypt.
- **Key Value**: Eliminates friction in store administration (no manual center typing, no SKU hunting in inventory, no hidden customer registrations) while ensuring accurate center-level delivery pricing and one-tap social outreach for shoppers.

---

### 2. User Experience & Visual Design

- **Key User Flows**:
  1. **Customer Sign-In Tracking (`قسم العملاء`)**: When any shopper signs in or registers via Email, Google, or Facebook on the storefront, their session syncs cleanly to the server ledger. Opening the **العملاء** tab in Admin displays KPI counters (**إجمالي الحسابات المسجلة** and **حسابات جديدة**), highlights newly registered accounts inside an attention banner until marked seen, and lists all registered accounts and order-placing customers together.
  2. **Simplified Products & Categories (`قسم المنتجات والفئات`)**: Clicking **إضافة منتج جديد** opens a streamlined form asking directly for **اسم المنتج**، **السعر (ج.م.)**، **الكمية**، **القسم**، و**صورة المنتج** (URL or local file preview), keeping optional advanced fields collapsed. Category creation sits cleanly alongside in plain Arabic/English pairs with automatic URL slug generation. Inline edit lets you update name, price, category, stock, or image smoothly on existing products without losing variants.
  3. **Product-Centric Inventory (`قسم المخزون`)**: Instead of showing isolated SKU codes, the Inventory tab lists **every active storefront product** with its thumbnail, name, current **Available**, **Reserved (in active orders)**, and **Sold** counts. Every row has direct `-` / `+` buttons and an inline quantity input with an instant **حفظ الكمية** action. Whenever any customer places an order, checkout atomically deducts the ordered quantity from that product's available balance and updates both Inventory and the audit ledger immediately.
  4. **Governorates & Centers Shipping (`قسم الشحن`)**: Admin can click **إضافة محافظة جديدة** and pick or type any Egyptian governorate; selecting a governorate instantly auto-fills all its real Egyptian centers (`المراكز / الأحياء`). Expanding any governorate card reveals its centers list, where each center inherits the governorate's default rate unless an admin sets a custom center price (EGP) or unchecks the center's active toggle. On Checkout, shoppers only see active governorates and active centers, and selecting a center with a custom rate updates the live shipping fee and order total before confirmation.
  5. **Social Media (`قسم وسائل التواصل`) & Storefront Icons**: A dedicated Admin tab provides inputs and live test links for **WhatsApp**, **Instagram**, **TikTok**, and **Facebook**. Once saved, crisp custom brand SVG icons appear in the **Footer** social strip, inside a **Social Media** card on the **Contact Us** page, and via the **floating WhatsApp pill** at the bottom corner—tapping any icon opens the target app/profile safely in a new tab.
- **Visual Identity & Theme**:
  - *Aesthetic Direction*: Warm Editorial Luxury Commerce paired with a high-clarity, single-elevation Admin Operations Console.
  - *Color Palette & Mood*: Light canvas `#FAF8F5` Ivory / `#FFFFFF` elevated panels paired with deep Charcoal `#141210` primary actions and Champagne Gold `#C6A15B` highlights (`dark:` mode maps to `#0D0C0B` obsidian surfaces and `#F4EFE6` crisp text). Semantic alerts use Emerald `#16A34A` (active/in-stock), Amber `#D97706` (new customer notice / low stock), and Crimson `#DC2626` (disabled / out of stock).
  - *Typography & Hierarchy*: Cairo + Tajawal (`font-display` / body) in Arabic RTL and Cormorant Garamond + Plus Jakarta Sans in English LTR. All prices, stock balances, registered customer counters, and timestamps enforce `tabular-nums` / monospace figures so rows stay aligned without layout shift.
  - *Component Styling & Layout*: Flat 1px `#E6DFD3` / `#26221D` borders without nested card clutter; uncluttered metadata rows using crisp inline status indicators rather than repetitive pill badges; responsive grids scaling cleanly from mobile to desktop sidebar consoles.
- **Interactive Feedback & Motion**: Real-time Arabic/English toast confirmations on every save, live shipping recalculation as governorate/center changes at checkout, inline stock save indicators, and optimistic state refreshes synced with backend persistence.

---

### 3. Key Product Decisions & Trade-Offs

- **Decision 1 — Server-Synchronized Customer Registration Ledger**:
  - *Chosen Approach*: Record customer logins/registrations automatically via an authenticated storefront session ping on sign-in, persisting account records on the Express engine alongside order totals.
  - *Why*: Previously the Customers tab derived rows only from placed orders, meaning registered accounts who hadn't ordered yet were invisible—and Firestore admin reads were intentionally separated when Admin moved to single-password access. Server-side registration tracking guarantees immediate, consistent account counts and new-sign-in alerts regardless of whether a user has ordered yet.
  - *Alternatives Considered*: Reading Firestore user collections directly from the Admin client (would weaken single-password isolation from customer Firebase accounts).
- **Decision 2 — Built-in 27-Governorate Egyptian Center Directory + Per-Center Overrides**:
  - *Chosen Approach*: Bundle a comprehensive bilingual lookup of all 27 Egyptian governorates and their official administrative centers (`المراكز / المدن / الأحياء`) shared by both client and server, extending each center with optional `feeOverridePiasters` and `active` fields.
  - *Why*: Eliminates tedious manual data entry when the store expands to Dakahlia, Sharkia, Gharbia, Qalyubia, Upper Egypt, or Canal cities—while still allowing full custom center additions, per-center pricing, and center pausing at checkout.
  - *Alternatives Considered*: Free-text center fields (error-prone for shipping calculation and prevents disabling specific centers).
- **Decision 3 — Unified Product View for Inventory & Simple Form**:
  - *Chosen Approach*: Keep single-variant default creation seamless inside the simplified product form and roll up/manage stock directly per product in Inventory (while keeping multi-size variants working seamlessly underneath if added via Advanced/Bulk CSV).
  - *Why*: Store owners think in terms of products ("منتج × كمية") rather than internal SKUs; presenting product thumbnails and names alongside atomic reservation-aware stock deduction matches mental models while preserving concurrency safety.
  - *Alternatives Considered*: Removing variant architecture completely (would break atomic reservation tracking and CSV bulk import compatibility).

---

### 4. Technical Architecture & Data Strategy *(Technical Reference)*

- **Architecture & Component Diagram**:

```
┌────────────────────────────────────────────────────────────────────────────┐
│                        BEBO EL-KALB CLIENT LAYER                           │
├─────────────────────────────────┬──────────────────────────────────────────┤
│   Storefront & Checkout UI      │        Password-Protected Admin UI       │
│  ┌───────────────────────────┐  │  ┌────────────────────────────────────┐  │
│  │ Footer / Contact / Float  │  │  │ Sidebar + Unread Customer Badge    │  │
│  │ (WA · IG · TikTok · FB)   │  │  ├─────────────────┬──────────────────┤  │
│  └─────────────┬─────────────┘  │  │ Customers Tab   │ Products & Cats  │  │
│  ┌─────────────▼─────────────┐  │  │ (Counter+Alerts)│ (4-Field Simple) │  │
│  │ 5-Step Egypt Checkout     │  │  ├─────────────────┼──────────────────┤  │
│  │ (Gov -> Active Centers -> │  │  │ Inventory Tab   │ Shipping Tab     │  │
│  │  Per-Center Fee Override) │  │  │ (Product Stock) │ (Gov + Centers)  │  │
│  └─────────────┬─────────────┘  │  ├─────────────────┴──────────────────┤  │
│  ┌─────────────▼─────────────┐  │  │ Social Media Tab (WA/IG/TT/FB)     │  │
│  │ Auth Session Sync Hook    │  │  └─────────────────┬──────────────────┘  │
│  └─────────────┬─────────────┘  │                    │ Bearer Admin Token  │
└────────────────┼────────────────┴────────────────────┼─────────────────────┘
                 │ Customer Firebase Token / Public    │
                 ▼                                     ▼
┌────────────────────────────────────────────────────────────────────────────┐
│                     EXPRESS API & COMMERCE ENGINE                          │
├────────────────────────────────────────────────────────────────────────────┤
│ • Customer Session Ledger (POST session sync + Admin mark-seen endpoints)  │
│ • Simplified Product + Variant + Direct Stock Set/Adjust Handlers          │
│ • Atomic Order Submission (deducts availableStock by ordered quantity)     │
│ • Egypt 27-Gov Center Lookup (auto-populates missing centers + fee calc)   │
│ • Store Settings & Sanitized Social Media URL Builder                      │
└────────────────────────────────────┬───────────────────────────────────────┘
                                     ▼
┌────────────────────────────────────────────────────────────────────────────┐
│                   PERSISTENT JSON STATE + AUDIT LEDGER                     │
│  Products · Variants · Categories · Registered Customers · Orders ·        │
│  Inventory Logs · Shipping Zones & Centers · Social Channel Settings       │
└────────────────────────────────────────────────────────────────────────────┘
```

- **Data Model & State**:
  - **Registered Customer Record**: Stores UID, full name, email, login provider, `firstSeenAt`, `lastLoginAt`, `loginCount`, and `seenByAdmin` flag so the Admin Console tracks total accounts and highlights newly registered sign-ins cleanly.
  - **Shipping Zone & Center (`ShippingCity`)**: Each governorate zone keeps default `feePiasters`, `freeThresholdPiasters`, `codAvailable`, and `active`, while each nested center entry carries `nameAr`, `nameEn`, `areas`, optional `feeOverridePiasters`, and `active` flag. Existing seed zones expand with real Egyptian centers, backed by a canonical 27-governorate dictionary for auto-population on add.
  - **Social Channels on Store Settings**: Extends settings with sanitized `whatsappNumber`, `instagramHandle`, `tiktokUrl`, and `facebookUrl`, formatted at render time into safe external `https://` links (blocking `javascript:`/`data:` schemes).
- **Interactive Component & State Mapping**:
  - *Auth Session Sync*: On authenticated user state resolution, the client submits the user's Firebase token once per session to record or refresh their registered customer entry without blocking storefront load. Admin can dismiss/acknowledge new-account alerts via an authenticated Admin endpoint.
  - *Simplified Product & Direct Inventory Flows*: Submitting the simplified product form sends atomic product creation/update plus initial/updated default variant pricing and stock; editing stock inline on the Inventory tab triggers an exact-stock or delta mutation on the backend with full audit logging and automatic storefront refresh.
  - *Center-Aware Shipping & Checkout*: Adding a governorate auto-fills its centers from the Egypt governorate directory (plus server-side fallback if centers are omitted); Checkout recalculation sends both selected governorate and selected center so per-center fee overrides, center active status validation, and free-shipping thresholds stay 100% server-authoritative.
