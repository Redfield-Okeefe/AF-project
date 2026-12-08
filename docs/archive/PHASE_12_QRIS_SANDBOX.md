# Phase 12B — QRIS Sandbox backend candidate

Core API conventional, GoPay acquirer; no BI-SNAP credentials needed for this Sandbox candidate. Production not supported. Use a staging database only and fictional invoices; only active, verified player accounts ending @bnr.test may create or refresh QRIS. Sandbox receipts are recorded in staging invoices/reports and must never be treated as real receipts or copied to production. Keep QRIS_ENABLED=false until tests and migration are complete.

## Deploy / migration
1. Run backend npm ci and npm test; check GitHub CI including existing failures. Test on an isolated PostgreSQL fixture/branch first. Migration 012 is additive; run as database owner after backup, not via automatic startup. bnr_app receives SELECT/INSERT/UPDATE on the new table.
2. Hostless runtime: QRIS_ENABLED=false, MIDTRANS_ENVIRONMENT=sandbox, MIDTRANS_SERVER_KEY and MIDTRANS_SIGNATURE_SECRET_KEY. No keys in GitHub/Cloudflare/VITE_ variables.
3. After verified migration and deployment, enable QRIS only on staging and set Payment Notification URL to the actual Hostless origin + /api/v1/webhooks/midtrans in Sandbox Settings > Payment. No BI SNAP URL. Keep registration policy unchanged.
4. Use fake player invoices only. Test QR generation, simulator, GET settlement and webhook independently. Confirm payment and invoice changes and manual regression. Disable QRIS if problems occur; disabling routes does not release a reserved payment.

## Frontend contract for Gopas
Authenticated player bearer token:
- POST /api/v1/me/finance/invoices/:id/qris with {} (no amount or account from browser).
- GET same path to read and reconcile latest QRIS; returns {ok:true,qris:null} when no attempt. Rate limit 12 requests/min/player shared across both routes; poll no faster than 10 seconds and stop on terminal result or page exit.
- Both return {ok:true,qris:{payment_id,invoice_id,order_id,transaction_id,environment,status,payment_status,amount,qr_code_url,review_required,settlement_at}}. Amount is integer rupiah string, environment is sandbox. QR URL is nullable and must be rendered only when present; show Sandbox label and do not scan with a real wallet.
- Existing GET /api/v1/me/finance provides Owner/Pemain payments and invoice status; qris payment_method already exists. Display "Menunggu pembayaran QRIS" instead of manual verification. Do not show upload/approve/reject controls for QRIS. Reload finance after confirmed terminal result.
- 503 disabled, 403 not test player, 404 wrong invoice, 409 invoice not payable, 429 rate limited, 502 gateway uncertain. On 502 use GET status, not a new order. No cancellation endpoint in this candidate; use confirmed gateway expiry.
- Do not change UI design here; Gopas owns UI work.

## Safety / known limitations
The existing finance advisory lock plus pending payment row prevents manual/cash/cancel and QRIS collisions. Network charge happens after reservation commits. Ambiguous charge or missing QR image remains reserved; do not auto-release on 404/timeout, or auto-retry charge. Operator must reconcile with Midtrans. Only authenticated GET status can confirm settlement or terminal failure, even after signed webhook. Duplicate and out-of-order notices do not downgrade a final payment; contradictory final states flag review_required. No refund/cancel implementation, no background reconciliation job, no auto-recovery of missing QR image, no registration-payment integration, no production. Operator review and PostgreSQL integration tests are required before real cloud activation. Signed notifications for unrelated orders are ignored. Secret verification follows new separate Signature Secret Key (28 Oct 2026).
