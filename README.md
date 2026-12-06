# Truelist Make.com App

[![Free tier](https://img.shields.io/badge/free_plan-100_validations-4A7C59?style=flat-square)](https://truelist.io/pricing)
A Make.com custom app for [Truelist](https://truelist.io) email verification. Validate single emails and manage bulk validation batches directly from your Make.com scenarios.

This branch contains source changes for verification review, including a work-email finder and a universal API module. They have not been uploaded or tested in Make. The shared custom app below is separate from a verified catalog listing. See the [review packet and runtime test plan](docs/make-review.md).

## Modules

| Module | Type | Description |
|---|---|---|
| **Watch Completed Batches** | Polling Trigger | Fires when a batch finishes processing |
| **Validate an Email** | Action | Validates a single email address |
| **Find a Work Email** | Action | Finds a work email from a name and company domain; requires a paid v7 plan and Enhanced credits |
| **Create a Batch** | Action | Submits a list of emails for bulk validation |
| **Get a Batch** | Action | Retrieves a batch by ID (including download URLs) |
| **List Batches** | Search | Lists all batches for the account |
| **Delete a Batch** | Action | Soft-deletes a batch |
| **Estimate a Batch** | Action | Returns estimated processing time |
| **List Email Addresses** | Search | Queries validated emails with optional filters |
| **Make an API Call** | Universal | Calls the Truelist API using the connected account |

> **Start free** — 100 validations + 10 enhanced credits, no credit card required.
> [Get your API key →](https://app.truelist.io/signup?utm_source=github&utm_medium=readme&utm_campaign=free-plan&utm_content=truelist-make)
> Test your workflow with the free plan's 100 validations.

## Installation

**Existing shared custom app:**
[https://www.make.com/en/hq/app-invitation/46a171224d2c20bfcb93281dac151c2e](https://www.make.com/en/hq/app-invitation/46a171224d2c20bfcb93281dac151c2e)

Click the link, accept the invitation, then create a connection using your Truelist API key. This invitation does not confirm that the app is verified or that it contains the source changes on this branch.

**Source review and development:**
1. Run `npm ci --ignore-scripts`, `npm run lint` and `npm run package`.
2. Review the source ZIP and checksum manifest in `dist/`. The ZIP is a review bundle, not a one-click Make import file.
3. Follow the [private staging and runtime QA plan](docs/make-review.md#private-staging-and-runtime-qa). Confirm the owning Make account and exact app identifiers before uploading.
4. A connection requires a Truelist API key from **Settings → API Keys** in [app.truelist.io](https://app.truelist.io). Its read-only check calls `GET /api/v1/account` and uses the account name as the connection label.

Local checks do not execute IML, Make scenarios or Truelist requests.

The finder requires 25 available Enhanced credits. `verified` and `no_match` each cost 25; `catch_all`, `no_mx` and invalid input are free.

## Downloading CSV Results

The **Get Batch** module returns pre-signed S3 URLs for four CSV variants:

| Field | Contents |
|---|---|
| `safest_bet_csv_url` | Confirmed valid emails only |
| `highest_reach_csv_url` | Valid + accept-all domain emails |
| `only_invalid_csv_url` | Failed/invalid emails only |
| `annotated_csv_url` | All emails with validation results |

> **Important:** Download these files using Make's built-in **HTTP → Make a request** module
> pointed at the URL directly — do **not** add an Authorization header. S3 pre-signed URLs
> reject requests that include auth headers. The URLs expire after ~1 hour.

Typical pattern: **Watch Completed Batches** → **Get Batch** (to refresh URLs) → **HTTP module** (to download).

## Email Data Format (Create Batch & Estimate Batch)

The Truelist API expects emails as a JSON string of single-element arrays:

```json
[["alice@example.com"],["bob@example.com"],["carol@example.com"]]
```

### Default mode (works out of the box)

Paste or map a JSON string into the **Email Data (JSON)** field. For a dynamic list, build the array upstream and serialize it as JSON before mapping it to this text field. An Array aggregator returns a native array; it does not directly produce a JSON string. Use JSON serialization to escape mapped values correctly.

### Enhanced mode (requires Make.com support)

The `functions/formatEmailData.iml` file defines a custom IML function that accepts plain
comma- or newline-separated email addresses and converts them automatically:

```
{{formatEmailData(parameters.emails)}}
```

Custom IML functions must be enabled by Make.com for your app. Contact
[Make.com support](https://www.make.com/en/help/contact-us) and reference this function.
Once enabled, swap the `data` parameter for a plain-text `emails` textarea in the module.

## Watch Completed Batches — Known Limitations

The polling trigger fetches batches from `GET /api/v1/batches` and filters completed ones. The API does not support pagination on that endpoint. The updated trigger depends on the API exposing its stored completion timestamps; confirm that addition is deployed before release.

Its result limit is configurable. Make also imposes trigger and record limits. Before release, test repeated polls, batches that complete out of creation order and more new completions than the configured limit. High-volume accounts should use completion webhooks rather than rely on an untested polling limit.

If real-time triggering matters, set `webhook_url` in **Create Batch** to receive an immediate
`POST {"batch_id": "..."}` when each batch finishes — then use **Webhooks → Custom webhook** in Make to receive it.

## Validation States

**`email_state`** values: `ok`, `email_invalid`, `risky`, `unknown`. Only `ok` confirms deliverability; preserve risky and unknown outcomes in downstream decisions.

**`email_sub_state`** values:

| Value | Meaning |
|---|---|
| `email_ok` | Confirmed deliverable |
| `is_disposable` | Temporary/throwaway address |
| `is_role` | Role address (info@, admin@, etc.) |
| `failed_mx_check` | No MX record for domain |
| `failed_smtp_check` | SMTP connection failed |
| `failed_no_mailbox` | Mailbox does not exist |
| `failed_greylisted` | Greylisted (temporarily deferred) |
| `failed_syntax_check` | Invalid email format |

## Validation Strategies

| Strategy | Speed | Accuracy |
|---|---|---|
| `fast` | Fastest | MX + syntax only |
| `accurate` | Balanced | SMTP + MX + syntax |
| `enhanced` | Slower | Adds browser-based verification |
| `thorough` | Slowest | Full verification suite |

## Getting Started

Sign up for a [free Truelist account](https://app.truelist.io/signup?utm_source=github&utm_medium=readme&utm_campaign=free-plan&utm_content=truelist-make) to get your API key. The free plan includes 100 validations and 10 enhanced credits — no credit card required.
