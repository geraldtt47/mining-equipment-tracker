# Template preset — weekly plans (pre-configured, disabled)

B2C forks can ship weekly billing experiment support with plans **off by default**:

```ts
billing: {
  intervals: ["month", "year", "week"],
  weeklyPlans: {
    enabled: false,
    visibleInCheckout: false,
    prices: {
      basic: { week: 79 },
      pro: { week: 149 },
    },
    defaultChurnMultiplier: 1.35,
    defaultConversionLiftFactor: 2.5,
  },
},
```

RozeBud reference product keeps `enabled: false` until a fork opts in.

See [plans/billing-experiments/README.md](../../plans/billing-experiments/README.md).
