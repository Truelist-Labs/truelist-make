# Truelist Make.com App

[![Free tier](https://img.shields.io/badge/free_plan-100_validations-4A7C59?style=flat-square)](https://truelist.io/pricing)
A Make.com custom app for [Truelist](https://truelist.io) email verification. Validate single emails and manage bulk validation batches directly from your Make.com scenarios.

## Modules

| Module | Type | Description |
|---|---|---|
| **Watch Completed Batches** | Polling Trigger | Fires when a batch finishes processing |
| **Validate Email** | Action | Validates a single email address |
| **Create Batch** | Action | Submits a list of emails for bulk validation |
| **Get Batch** | Search | Retrieves a batch by ID (including download URLs) |
| **List Batches** | Search | Lists all batches for the account |
| **Delete Batch** | Action | Soft-deletes a batch |
| **Estimate Batch** | Action | Returns estimated processing time and credit cost |
| **List Email Addresses** | Search | Queries validated emails with optional filters |

> **Start free** — 100 validations + 10 enhanced credits, no credit card required.
> [Get your API key →](https://app.truelist.io/signup?utm_source=github&utm_medium=readme&utm_campaign=free-plan&utm_content=truelist-make)
> Test your workflow with the free plan's 100 validations.

## Installation

**Install via link (recommended):**
[https://www.make.com/en/hq/app-invitation/46a171224d2c20bfcb93281dac151c2e](https://www.make.com/en/hq/app-invitation/46a171224d2c20bfcb93281dac151c2e)

Click the link, accept the invitation, then create a connection using your Truelist API key.

**Manual import (for development):**
1. In Make.com, go to **Apps** → **Create a new app** → **Import from file**
2. Import the files from this directory
3. Create a **connection** using your Truelist API key (find it at **Settings → API Keys** in [app.truelist.io](https://app.truelist.io))
4. The credential test calls `GET /api/v1/account` — your account name appears as the connection label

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

Paste or map a JSON string directly into the **Email Data (JSON)** field. You can build this
dynamically by using Make's **Array aggregator** module upstream:

1. Use any module that returns email addresses one by one
2. Add an **Array aggregator** → set **Source module** to that module, **Target structure** to `text`
3. Wrap each item: in the aggregator's value field enter `["{{item}}"]`
4. The aggregator output is `[["alice@..."],["bob@..."]]` — map it directly into Create Batch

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

The polling trigger works by fetching **all** batches from `GET /api/v1/batches` and
filtering client-side for completed ones. Two limitations to be aware of:

- **300-item cap per poll cycle.** If more than 300 batches complete between poll runs, the
  oldest beyond the cap will be missed. Mitigate by setting the polling interval to ≥5 minutes.
  Accounts with very high batch volume should use the **List Batches** search module manually.

- **Pagination overhead.** The trigger pages through all batches (100 per page) until it finds
  none newer than the last seen epoch. For accounts with many batches, polling may be slow.

If real-time triggering matters, set `webhook_url` in **Create Batch** to receive an immediate
`POST {"batch_id": "..."}` when each batch finishes — then use an HTTP trigger in Make to receive it.

## Validation States

**`email_state`** values: `ok`, `invalid`, `risky`, `unknown`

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
