# Review of mymi14s/frappe_paystack

Branch `version-16`, commit `9562e6a134` (12 August 2026). A first read of the payment paths, not a full audit. Nothing was run against Paystack.

## What is sound

- The webhook verifies `x-paystack-signature` with HMAC-SHA512 and a constant-time comparison, with an optional IP allowlist and rate limit.
- The secret key and webhook secret are stored in encrypted Password fields.
- Python and JavaScript sources reference no unexpected payment host. A search found no `eval`, `exec`, `subprocess` or pickle use.
- Repeat deliveries are skipped by event ID and by the payment's settled status.
- A captured amount that does not match the outstanding amount is held for manual settlement.

## To address before real money

- **Failed processing is not retried by Paystack.** The charge handler catches every exception and logs it, so the webhook still answers 200. Test that the app's own reconciliation recovers these.
- **No row lock on the payment record.** Two simultaneous deliveries could both pass the duplicate checks. Test this.
- **The checkout link exposes customer name and email** to anyone who has it. Treat links as private.
- It uses `ignore_permissions` widely (88 uses) and commits manually (38 uses). Review the paths we rely on.
- It assumes Naira when a currency is missing. Check that every record carries GHS.
- Its default branch is `version-15`. Always pin the `version-16` commit.

## Not yet checked

Refunds, saved-card charging, payout reconciliation, and whether Mobile Money appears at checkout for a Ghana account. That last one needs a Paystack test key.
