# Truelist Make.com Integration — Customer Guide

Validate email addresses and manage bulk verification batches directly from your Make.com scenarios using the Truelist app.

## Quick Start

1. **Install the app** — click the link below to add Truelist to your Make account:

   **[Install Truelist on Make.com](https://www.make.com/en/hq/app-invitation/46a171224d2c20bfcb93281dac151c2e)**

2. **Get your API key** — go to [Settings → API Keys](https://app.truelist.io/settings/api-keys) in your Truelist dashboard and create a key.

3. **Connect** — when you add a Truelist module to a scenario for the first time, click **Add** next to the connection field, paste your API key, and click **Save**.

---

## Available Modules

| Module | Type | Description |
|---|---|---|
| **Watch Completed Batches** | Polling Trigger | Fires when a batch finishes processing |
| **Validate Email** | Action | Validates a single email address instantly |
| **Create Batch** | Action | Submits a list of emails for bulk verification |
| **Get Batch** | Search | Retrieves a batch by ID, including download URLs |
| **List Batches** | Search | Lists all batches for your account |
| **Delete Batch** | Action | Deletes a batch from your account |
| **Estimate Batch** | Action | Returns estimated processing time and credit cost |
| **List Email Addresses** | Search | Queries validated emails with optional filters |

---

## Validating a Single Email

Use the **Validate Email** module to check one email address inline in a scenario:

1. Add **Truelist → Validate Email** to your scenario.
2. Map the email address from a previous module (e.g. a form submission or CRM record).
3. The module outputs `email_state` and `email_sub_state` — use these to update a record, send a notification, or branch with a Router.

---

## Running Bulk Verification (Batches)

For large lists, use the **Create Batch → Watch Completed Batches** pattern:

1. In one scenario, add **Truelist → Create Batch** and pass in your list of emails (see [formatting](#formatting-email-data) below).
2. In a separate scenario, add **Truelist → Watch Completed Batches** as the trigger — it fires automatically when any batch finishes.
3. Follow it with **Truelist → Get Batch** to retrieve fresh download URLs, then use **HTTP → Make a request** to download the results.

### Formatting email data

The Truelist API expects emails as a JSON string of single-element arrays:

```
[["alice@example.com"],["bob@example.com"],["carol@example.com"]]
```

To build this dynamically from a data source:

1. Add an **Array aggregator** module upstream.
2. Set the **Source module** to the module that produces email addresses one at a time.
3. In the aggregator's value field, enter `["{{item}}"]` to wrap each address.
4. The aggregator output is correctly formatted — map it directly into **Create Batch**.

---

## Downloading CSV Results

The **Get Batch** module returns pre-signed download URLs for four CSV variants:

| Field | Contents |
|---|---|
| `safest_bet_csv_url` | Confirmed valid emails only |
| `highest_reach_csv_url` | Valid + accept-all domain emails |
| `only_invalid_csv_url` | Failed/invalid emails only |
| `annotated_csv_url` | All emails with full verification results |

> **Important:** Download these files using Make's **HTTP → Make a request** module pointed at the URL directly. Do **not** add an Authorization header — S3 pre-signed URLs reject requests that include auth headers. Links expire after approximately one hour.

---

## Understanding Verification Results

### email_state

| Value | Meaning |
|---|---|
| `ok` | Email is valid and deliverable |
| `risky` | May be deliverable but carries some risk |
| `invalid` | Not deliverable |
| `unknown` | Could not determine deliverability |

### email_sub_state

| Value | Meaning |
|---|---|
| `email_ok` | Confirmed deliverable |
| `is_disposable` | Temporary or throwaway address |
| `is_role` | Role address (e.g. info@, admin@) |
| `failed_mx_check` | No MX record found for the domain |
| `failed_smtp_check` | SMTP connection failed |
| `failed_no_mailbox` | Mailbox does not exist |
| `failed_greylisted` | Temporarily deferred by the mail server |
| `failed_syntax_check` | Invalid email format |

---

## Validation Strategies

Set the **Strategy** field in Validate Email or Create Batch to control the depth of verification:

| Strategy | Speed | Depth |
|---|---|---|
| `fast` | Fastest | MX record + syntax check |
| `accurate` | Balanced | SMTP + MX + syntax (default) |
| `enhanced` | Slower | Adds browser-based verification |
| `thorough` | Slowest | Full verification suite |

---

## Watch Completed Batches — Notes

The polling trigger fetches all batches and filters for newly completed ones on each poll cycle.

- **Poll interval** — set to at least 5 minutes for most accounts. The trigger pages through your full batch history on every run.
- **High-volume accounts** — if you complete more than 300 batches between poll cycles, the oldest may be missed. Consider using the `webhook_url` parameter in **Create Batch** to receive an immediate callback instead, then handle it with an HTTP trigger in Make.

---

## Need help?

Contact us at [truelist.io/contact](https://truelist.io/contact) or email support@truelist.io.
