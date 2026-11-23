# Payments guide (Stripe + Safepay)

## How it works
| | Safepay (Pakistan) | Stripe (international) |
|---|---|---|
| Currency | PKR, at the PKR prices you set per plan | USD |
| Customer pays with | Local debit/credit cards, bank account, wallets | Cards worldwide |
| Renewal | **Manual**: paid in advance for one period; customers get a reminder and a Renew button | **Automatic** every month or year until renewal is turned off |
| Who can sign up | A Pakistani business approved by Safepay | Only businesses registered in a Stripe-supported country (not Pakistan); you need a company abroad, e.g. US or UK |

**Safety rules built in:**
- The price is always taken from the database, never from the browser.
- A plan changes only after the server confirms the payment with the gateway's API, using the secret key. The return page and webhooks never trust what they are told.
- Webhook signatures are checked: Stripe with HMAC-SHA256 plus a 5-minute replay window, Safepay with HMAC-SHA512.
- Each gateway event and each payment ID is applied only once. If processing fails, the gateway's retry is handled correctly.
- The amount and currency paid must match the checkout exactly, or nothing is applied and the payment is recorded as failed.
- Test keys don't work in live mode, and the reverse. Live events are ignored in test mode.
- Card details never reach the app.

## 1. Test mode first
1. `PAYMENTS_MODE=test`
2. **Stripe:**
   - Use your test secret key (`sk_test_…`).
   - Developers → Webhooks → add the endpoint `https://yourdomain.com/api/webhooks/stripe` with these events:
     - `checkout.session.completed`
     - `invoice.paid`
     - `invoice.payment_failed`
     - `customer.subscription.updated`
     - `customer.subscription.deleted`
   - Copy the signing secret into `STRIPE_WEBHOOK_SECRET`.
   - Settings → Billing → **Customer portal**: turn it on (used by the "Update Card" button).
3. **Safepay:**
   - Sandbox account → Developers: API key, secret key.
   - Endpoints → add `https://yourdomain.com/api/webhooks/safepay` and copy the shared secret.
4. Redeploy and check **Admin → Settings → Launch readiness**: both gateways should show "Connected (test)".

## 2. Test every flow (sandbox)
Use the gateways' test cards. With Stripe, `4242 4242 4242 4242` succeeds and `4000 0000 0000 0341` fails on renewal.
1. A Free user buys Premium monthly with Safepay. The plan becomes active, an invoice appears in Billing, and the payment shows in Admin → Subscriptions.
2. Same with Stripe. Then in the Stripe dashboard, use "advance the test clock" or create a renewal; a second invoice appears.
3. Cancel on the payment page. Nothing changes.
4. Upgrade Premium → Pro. The change is immediate.
5. Downgrade Pro → Premium. It's scheduled for the end of the period.
6. Turn renewal off and on (Stripe). The change shows in the Stripe dashboard too.
7. Failed card renewal. The status becomes "Payment failed" with a 3-day grace period.
8. **Safepay only:** confirm the amount on Safepay's page is Rs 1,999 for Premium.
   - If it shows Rs 19.99 or Rs 199,900, set `SAFEPAY_AMOUNT_UNIT` accordingly.
   - If the checkout page doesn't open, ask Safepay for the hosted checkout address and set `SAFEPAY_CHECKOUT_URL`.

## 3. Go live
Only after all of the above works:
1. Swap in the live keys and live webhook secrets. Create new webhook endpoints in live mode; they have different secrets.
2. Set `PAYMENTS_MODE=live` and redeploy.
3. Make one small real purchase yourself, then refund it (see below).

## Refunds (see the public Refund Policy at /refunds)
1. Refund the money in the **Stripe or Safepay dashboard**.
2. In **Admin → Subscriptions → Payment history**, click **Mark refunded** on that payment. Choose whether to end the plan now. This updates the payment and invoice and writes the audit log. (Super admins only.)
3. For a Stripe subscription, also cancel it in Stripe if the customer shouldn't be charged again.

## Prices
- **Admin → Subscriptions → Plans:** USD per month, USD per month billed yearly, PKR per month, PKR per month billed yearly.
- Yearly is charged as 12 × the yearly monthly price.
- A plan with PKR price 0 isn't sold through Safepay.
- New prices apply to new checkouts. Existing Stripe subscriptions keep their price until they're changed.

## Files
| File | Purpose |
|---|---|
| `src/lib/payments/stripe.ts`, `safepay.ts` | Gateway API clients (server only) |
| `src/lib/payments/crypto.ts` | Webhook signature checks |
| `src/lib/payments/service.ts` | Checkout, confirmation, webhooks, cancel/renew |
| `src/app/api/webhooks/*` | Webhook endpoints |
| `src/app/api/cron/billing` | Daily housekeeping (expire ended plans, start scheduled ones) |
| `supabase/migrations/…009_payments.sql` | Tables and `billing_*` functions |
