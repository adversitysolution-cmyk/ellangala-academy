# Homepage release and security review

This review covers the current React and Express code, published and draft content access, admin and member sessions, checkout, forms, uploads, database configuration, dependency advisories and Git history. Checks ran against an isolated local application and used synthetic accounts and orders.

| Area | Change in this PR |
| --- | --- |
| Admin sign-in | Removed known fallback credentials. Admin API requests require a valid session. Browser sessions use an HttpOnly, SameSite cookie and logout revokes the session. A replacement session store keeps only token digests outside the public uploads directory. |
| Content and member access | Unpublished events, articles and products are retrieved through authenticated editor endpoints. Community interactions identify the member from their session, and public comment responses exclude email addresses and visitor IDs. Deactivated members lose access. |
| Passwords | New and reset member passwords use salted scrypt. Existing hashes are upgraded on successful sign-in. Administrators can use a server-side scrypt hash or retain a unique password in the server-only environment during migration. |
| Forms, requests and XSS | Added limits on sign-in and public writes, server-side contact and checkout validation, file signature checks and a response-header policy for active browser content. Public rich-text rendering uses DOMPurify. |
| Checkout | The server calculates prices, shipping and discounts from its catalog and issues a signed checkout proof. The payment endpoints require the proof and limit the information they return. |
| Environment and repository | Account data and notification files move out of Git and public assets. A VPS deployment step copies existing files to private storage before updating the checkout. Production sets Node’s production mode. Environments can opt into database TLS with certificate validation. |
| Dependencies | Updated dependencies to address all reported moderate, high and critical advisories in the scan. Two low audit entries remain for Quill and its wrapper, both tied to Quill’s HTML export advisory. Verify editor behavior before changing its supported versions. |

## Production review before merging

- Check that the VPS has `ADMIN_EMAIL` and either a unique `ADMIN_PASSWORD` or `ADMIN_PASSWORD_HASH` in its private environment. Admins will need to sign in again after the cookie migration. Verify admin sign-in, sign-out, draft previews and uploads during release testing.
- Set `DB_TLS=true` for an off-host database and supply `DB_TLS_CA_FILE` if required. Confirm the database account has access only to the Academy schema and network access is restricted to known hosts. The current startup process runs schema initialization and requires schema permissions. Production database grants and firewall rules need a separate check on the VPS.
- The redacted Git history scan reported no provider-key matches. Manual review found legacy fallback credentials and tracked community records. Removing data from the current branch does not remove historical copies. Verify which records are genuine and address the existing exposure before approving any history rewrite. Rotate credentials that were previously shared or reused.
- Keep payment and SMTP secrets on the server. Razorpay’s checkout key ID is a public identifier. Verify online payment, webhook delivery and transactional mail in the provider sandboxes before deploying. The local checks did not have access to those production services. Member sessions still use bearer tokens in the current browser client, and request limits are per process.
