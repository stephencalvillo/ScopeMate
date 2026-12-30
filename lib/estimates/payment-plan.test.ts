import assert from "node:assert/strict";
import { test } from "node:test";
import {
  STARTER_PAYMENT_PLAN,
  parsePaymentPlan,
  paymentPlanAmounts,
  paymentPlanProblem,
  paymentStepPercent,
  toUsualPaymentPlan,
  usualPaymentPlanProblem,
  type PaymentPlan,
} from "./payment-plan";

const fixedDeposit: PaymentPlan = [
  { label: "Deposit", unit: "amount", value: 1000 },
  { label: "Halfway", unit: "percent", value: 50 },
  { label: "Final", unit: "balance", value: 0 },
];

test("splits a flat total by percent", () => {
  const amounts = paymentPlanAmounts(STARTER_PAYMENT_PLAN, {
    minTotal: 20000,
    maxTotal: 20000,
  });
  assert.deepEqual(
    amounts.map((amount) => amount.maxTotal),
    [2000, 8000, 8000, 2000]
  );
  assert.equal(paymentStepPercent(STARTER_PAYMENT_PLAN, 3), 10);
});

test("always adds up, including odd totals and ranges", () => {
  const plan: PaymentPlan = [
    { label: "A", unit: "percent", value: 33.3 },
    { label: "B", unit: "percent", value: 33.3 },
    { label: "C", unit: "balance", value: 0 },
  ];
  const amounts = paymentPlanAmounts(plan, { minTotal: 9999, maxTotal: 12345.67 });
  assert.equal(amounts.reduce((sum, amount) => sum + amount.minTotal, 0), 9999);
  assert.equal(amounts.reduce((sum, amount) => sum + amount.maxTotal, 0), 12346);
});

test("mixes a fixed deposit with percentages", () => {
  assert.deepEqual(
    paymentPlanAmounts(fixedDeposit, { minTotal: 8000, maxTotal: 10000 }),
    [
      { minTotal: 1000, maxTotal: 1000 },
      { minTotal: 4000, maxTotal: 5000 },
      { minTotal: 3000, maxTotal: 4000 },
    ]
  );
  assert.equal(paymentStepPercent(fixedDeposit, 2), null);
});

test("refuses plans that leave nothing for the last payment", () => {
  assert.ok(paymentPlanProblem(fixedDeposit, { minTotal: 1500, maxTotal: 9000 }));
  assert.equal(
    paymentPlanProblem(fixedDeposit, { minTotal: 8000, maxTotal: 9000 }),
    null
  );
  assert.ok(
    paymentPlanProblem([
      { label: "All", unit: "percent", value: 100 },
      { label: "Final", unit: "balance", value: 0 },
    ])
  );
});

test("reads stored plans", () => {
  assert.deepEqual(parsePaymentPlan([]), []);
  assert.equal(parsePaymentPlan(undefined), null);
  assert.equal(parsePaymentPlan([{ label: "x", unit: "percent", value: 10 }]), null);
  assert.equal(parsePaymentPlan(fixedDeposit)?.length, 3);
});

test("a usual plan keeps only the deposit in dollars", () => {
  const plan: PaymentPlan = [
    { label: "Deposit", unit: "amount", value: 1000 },
    { label: "Halfway", unit: "amount", value: 5000 },
    { label: "Final", unit: "balance", value: 0 },
  ];
  assert.ok(usualPaymentPlanProblem(plan));
  const usual = toUsualPaymentPlan(plan, { minTotal: 18000, maxTotal: 22000 });
  assert.equal(usualPaymentPlanProblem(usual), null);
  assert.deepEqual(usual[0], plan[0]);
  assert.deepEqual(usual[1], { label: "Halfway", unit: "percent", value: 25 });
});
