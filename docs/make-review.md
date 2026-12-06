# Make verification review packet

Tracking: [Truelist MCP issue #7](https://github.com/Truelist-Labs/truelist-mcp/issues/7).

## Current status

This repository contains source for a shared custom app, not proof of a verified Make integration. The existing invitation in the README is not a public catalog listing. These changes have not been uploaded, executed in Make, published, or submitted for review.

`review-manifest.json` records intended labels, descriptions and module kinds. It is a local review manifest, not a Make API payload. `app.json` is historical metadata; its name, version and visibility must not be used to select or create a remote app automatically.

## Source and API contracts

- API origin: `https://api.truelist.io`; documentation: <https://apidocs.truelist.io>.
- Connection: API key, tested with read-only `GET /api/v1/account`. It does not validate an email, run a finder or buy credits.
- Validate an Email: `POST /api/v1/verify_inline`, with `email` in the query string. Emits the single returned email object. `unknown` and `risky` are preserved; they are not confirmed deliverable.
- Find a Work Email: `POST /api/v1/email_finder`, JSON `first_name`, `last_name`, `domain`. Requires a paid v7 plan and 25 available Enhanced credits. Both `verified` and `no_match` cost 25 Enhanced credits. `catch_all`, `no_mx` and invalid input are free. Keep `best_match: null`, zero credits and false catch-all values intact.
- Universal module: URL paths relative to `https://api.truelist.io`, e.g. `/api/v1/account`. Authorization comes from the connection. Follow the API documentation: arbitrary calls can mutate data or spend credits.
- Batch index currently returns all batches; it does not support `page`/`per_page`. The app must not repeatedly request nonexistent pages. Email-address search does support pages of up to 100.
- The polling trigger requires the API addition exposing stored `created_at`, `updated_at` and nullable `completed_at`. Verify that addition is deployed before testing or releasing the trigger. The trigger filters completed batches, uses their real completion timestamp and does not assume the API is sorted by completion time.

## Local validation

Run `npm ci --ignore-scripts`, `npm run lint`, then `npm run package`.

Lint compiles the TypeScript tooling and validates every communication, parameter and interface section against the vendored Make editor schemas. Packaging includes only the reviewed source files, checks ZIP integrity, compares archive membership and verifies every SHA-256 checksum. Neither command contacts Make or Truelist.

The ZIP is a source review bundle, not a supported one-click Make import. Editor schemas do not execute IML or validate remote metadata, bindings, output coercion, dates or provider responses.

## Private staging and runtime QA

1. The Truelist maintainer identifies the existing Make owner, origin zone, app name/version and test organization/team. Inventory the installed SDK app before writes. Do not create a duplicate app or overwrite the published app from a guessed name.
2. Supply Make access through the approved secret store or local environment, never an issue or chat. Keep the Make token separate from the Truelist API key. App source management requires `sdk-apps:read` and `sdk-apps:write`; scenario execution needs its own authorized access.
3. Use the current [Make TypeScript SDK](https://developers.make.com/make-sdk/make-typescript-sdk), `make.sdk`, to stage an explicitly private copy. Keep write retries disabled. Record the returned app version and connection identifier; use those exact identifiers for bindings. Read every uploaded section back and verify complete app/module/connection metadata and component counts. Stop after an uncertain write and inspect the app before retrying.
4. The local module `parameters.json` files describe mappable inputs for actions/searches, which belong in Make's `expect` section. The polling trigger's inputs are static parameters. Add the connection selector and bind every module to the actual returned connection identifier. `communication.json` maps to `api`; `interface.json` maps to `interface`. Never upload a local directory name as an unverified remote identifier.
5. Create a connection using an authorized test account. Check success and invalid-key rejection; inspect logs to confirm the authorization value is hidden. Use synthetic, authorized data throughout. Do not include account users or credentials in review evidence.
6. Run each module in a scenario. Verify validation states, query encoding for `+` addresses, missing/malformed results, finder no-match/catch-all/verified outcomes, zero/false/null outputs, and HTTP 400/401/402/403/429/5xx error behavior. Confirm errors produce no success bundle. Obtain approval for any credit-consuming test before running it; a successful connection check is not permission to run paid lookups.
7. Verify every date appears as the correct Make date value, including null completion dates and the finder's ISO timestamps, and adjust date parsing before review if needed. Run email search across multiple pages with a result limit. Check batch lists do not repeat. Run the trigger twice without duplicates, then complete an older pending batch and confirm it appears once. Test more completions than the configured limit without loss. Make's trigger/record limits still apply; use batch completion webhooks for workloads exceeding them.
8. Create a synthetic batch, estimate it, retrieve it, download authorized results with a separate unauthenticated HTTP request, then delete only that test batch. Do not use customer batches. Keep search/list modules on separate terminal routes to avoid multiplying later paid actions.
9. Record current scenario URLs, run IDs, pass/fail results and sanitized screenshots. Re-run after changes so logs remain within Make's retention window. Local checks cannot replace these runs.

## Review submission and publication

[Make's prerequisites](https://developers.make.com/custom-apps-documentation/app-review/prerequisites) require working modules, a universal module, pagination where supported, limits, correct interfaces, sanitized credentials, error handling and test scenarios covering every module.

After staging passes, prepare the [review form](https://developers.make.com/custom-apps-documentation/app-review/request-app-review) with API docs, fresh test-scenario links, service URL, vendor-authorized developer relationship, support/partnership contacts, categories and the approved company logo. Confirm `support@truelist.io` is monitored before using it as the support contact. Do not promise a particular SEO metric or link attribute.

Request owner approval for the exact app/version, production changes and public submission. Make's Publish action is irreversible and generates an invitation; it does not itself mean Make has verified the integration. Submit for review only after that approval. The integration is complete when Make approves it and the actual catalog page is live; record that URL in issue #7.
