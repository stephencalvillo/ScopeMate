# Billing — Contractor Pro (Stripe)

Phase 6E. Contractors subscribe to **Contractor Pro** through Stripe Checkout and manage their plan in the Stripe Customer Portal. Stripe is the source of truth; a webhook copies each subscription into `contractor_subscriptions` (migration `025`), which the app reads to gate Pro features.

## Off until configured

Billing is **off** unless `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` and `STRIPE_PRICE_CONTRACTOR_PRO` are all set (`isBillingEnabled()` in `lib/billing/stripe.ts`). While it is off:

- every contractor has Pro features, so nothing is locked;
- `/contractor/billing` says billing isn't set up;
- the checkout, portal and webhook routes return 503.

So shipping this code changes nothing in an environment without Stripe keys, production included.

## What Pro gates today

| Feature | Free | Pro |
| --- | --- | --- |
| See saved rates | Yes | Yes |
| Save rates (`PUT /api/contractor/rates`) | No: upgrade banner on the rates page | Yes |
| Apply saved rates in an estimate | Yes | Yes |

Pro statuses: `active`, `trialing`, `past_due` (kept while Stripe retries the card). Anything else, including `canceled`, is free. When a plan ends, existing rates stay visible but can't be changed.

## Routes

| Route | Purpose |
| --- | --- |
| `/contractor/billing` | Plan status, Upgrade to Pro, Manage billing |
| `GET /api/contractor/billing` | Status for the signed-in contractor |
| `POST /api/contractor/billing/checkout` | Creates the Stripe customer if needed, returns a Checkout URL |
| `POST /api/contractor/billing/portal` | Returns a Customer Portal URL |
| `POST /api/webhooks/stripe` | Signature-checked sync; public in `proxy.ts` |

The webhook handles `checkout.session.completed`, `customer.subscription.created|updated|deleted|paused|resumed`, `invoice.paid` and `invoice.payment_failed`. Each event re-reads the subscription from Stripe and writes its current state, so retries and out-of-order events are safe. An event about an old, ended subscription never overwrites a newer active one.

## Local setup (test mode)

1. In the [Stripe dashboard](https://dashboard.stripe.com), switch to **Test mode**.
2. **Product:** Products → Add product → *Contractor Pro*, recurring monthly price (e.g. $29). Copy the `price_…` ID.
3. **Customer Portal:** Settings → Billing → Customer portal → turn it on, allow cancel and payment method updates, and save.
4. **Keys:** Developers → API keys → copy the test secret key (`sk_test_…`).
5. **Webhook secret (local):** install the [Stripe CLI](https://docs.stripe.com/stripe-cli), run `stripe login`, then
   `stripe listen --forward-to localhost:3100/api/webhooks/stripe`
   (use your dev server's port). It prints a `whsec_…` secret; keep it running while testing.
6. Add to `.env.local` yourself (never commit it):
   ```
   STRIPE_SECRET_KEY=sk_test_…
   STRIPE_WEBHOOK_SECRET=whsec_…
   STRIPE_PRICE_CONTRACTOR_PRO=price_…
   ```
7. Restart the dev server, sign in as a contractor, open `/contractor/billing` and upgrade with card `4242 4242 4242 4242`, any future date, any CVC.

Try also: `4000 0000 0000 0341` (card attaches but the first payment fails) and canceling in the portal.

## Going live (later)

Needs the business steps in [`BUSINESS_CHECKLIST.md`](../BUSINESS_CHECKLIST.md) first: entity, bank account, activated Stripe account, published Terms and Privacy. Then:

1. Apply migration `025_contractor_subscriptions.sql` to production.
2. Create the product and price in **live** mode and turn on the live Customer Portal.
3. Add a live webhook endpoint at `https://<production domain>/api/webhooks/stripe` with the events above, and copy its signing secret.
4. Set the three live values in Vercel production env, then redeploy.

Not in this MVP: Stripe Tax, annual plans, trials, coupons, Stripe Connect.
