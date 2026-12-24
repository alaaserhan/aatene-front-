# Aatene Frontend

Next.js frontend for Aatene. See [AGENTS.md](./AGENTS.md) for architecture, commands, and conventions.

## Recent Updates

- **Virtual Try-On room:** Added the maximum items hint (`يمكنك تجربة حتى <max_items> قطع معًا`) beneath "المنتجات المضافة" and updated the daily balance banner to show remaining coins out of the daily limit (e.g., `متبقي 2 من 2 رصيد اليوم`).
- **Merchant dashboard coins widgets:** Temporarily hid the coins balance in the merchant dashboard navbar, the points card on the merchant dashboard home page, and the `النقاط` / `السجل المالي` user-menu links via `isMerchantCoinsWidgetsEnabled()` in `src/config/features.ts`, without turning off the global coins system (`NEXT_PUBLIC_COINS_ENABLED`). Stretched the profile views card to fill the remaining column height cleanly.
