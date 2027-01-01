# @repo/payments/headless (template scaffold)

Second DDA reference domain after `@repo/projections/headless`.

Add to existing `packages/payments/package.json`:

```json
"./headless": "./src/headless/index.ts"
```

## Headless exports

- `PaymentNetworkAdapter` — plans, subscribe, cancel, top-up checkout
- `useBillingTopUp` — credit package list + checkout mutation
- `useBillingSubscription` — payment methods, subscribe, cancel

## Headless contract

```ts
export interface PaymentNetworkAdapter {
  fetchTopUpPackages, startTopUpCheckout, fetchPaymentMethods, subscribe, cancelSubscription
}
```

## Web adapter pattern (RozeBud)

Apps implement HTTP wiring in a single adapter; billing UI consumes hooks only:

```ts
// apps/web/lib/web-payment-queries.ts
export const webPaymentNetworkAdapter: PaymentNetworkAdapter = {
  async fetchTopUpPackages() { /* apiClient.get("/api/credits/top-up/packages") */ },
  async startTopUpCheckout(packageId) { /* apiClient.post(...) */ },
  async fetchPaymentMethods() { /* apiClient.get("/api/user/payment-methods") */ },
  async subscribe(request) { /* apiClient.post("/api/subscribe", ...) */ },
  async cancelSubscription() { /* apiClient.post("/api/user/subscription/cancel") */ },
};
```

Billing pages in `apps/web/components/app-components/billing/*` pass `webPaymentNetworkAdapter` into `useBillingTopUp` / `useBillingSubscription`.

See [template-extraction-plan.md](../../template-extraction-plan.md) TE-5.

## Weekly billing experiments

B2C forks can pre-configure weekly plans (disabled by default) and run rollout experiments before live checkout. Full plan: [plans/billing-experiments/README.md](../../plans/billing-experiments/README.md).

Domain: `packages/payments/src/billing-experiments/` + headless hooks (`useWeeklyPlanOffer`, `useBillingExperimentAdmin`).
