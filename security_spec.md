# X-STORE Security Specification & Threat Model

## 1. Data Invariants
1. Only the verified Super Admin (`wwwjakirtj@gmail.com` with `email_verified == true` or registered `/admins/{uid}`) can create, update, or delete `apps`, `app_versions`, `websites`, `categories`, `advertisements`, `media`, `site_settings`, or read/write `activity_logs` and `contact_messages`.
2. Public visitors can ONLY read `apps` and `websites` where `status == 'Published'`, `categories` where `active == true`, `advertisements` where `enabled == true`, `app_versions`, and `site_settings/public`. Drafts, admin logs, media library, download events, and contact messages are strictly blocked from public read.
3. Public visitors can create `contact_messages` (with `read == false`, bounded lengths) and `download_events` (only for existing published items), and increment `downloadsCount` / `visitsCount` by `+1` ONLY when no other fields change.
4. No visitor can escalate privileges by creating or modifying `/admins/{uid}` documents or setting `role`.
5. All document IDs match `^[a-zA-Z0-9_\-]+$` and are bounded `<= 128` chars. All strings and arrays have strict `.size()` bounds.

## 2. Adversarial Payloads Blocked
1. **Unauthenticated App Creation**: Unauthenticated `CREATE /apps/malicious-app` -> `PERMISSION_DENIED`.
2. **Non-Admin Authenticated App Creation**: Signed-in non-admin user attempts `CREATE /apps/rogue-app` -> `PERMISSION_DENIED`.
3. **Privilege Escalation**: Non-admin user attempts `CREATE /admins/{uid}` with `role: 'super_admin'` -> `PERMISSION_DENIED`.
4. **Email Spoofing**: Token with `email: 'wwwjakirtj@gmail.com'` and `email_verified: false` -> `PERMISSION_DENIED`.
5. **Draft Leakage**: Unauthenticated `GET /apps/draft-app` where `status == 'Draft'` -> `PERMISSION_DENIED`.
6. **Draft List Scraping**: Unauthenticated `LIST /apps` without `where('status', '==', 'Published')` -> `PERMISSION_DENIED`.
7. **Shadow Field Injection on Download Increment**: Public user attempts `UPDATE /apps/app-1` changing `downloadsCount` AND `apkUrl` -> `PERMISSION_DENIED`.
8. **Arbitrary Counter Inflation**: Public user attempts `UPDATE /apps/app-1` setting `downloadsCount` to `+9999` -> `PERMISSION_DENIED`.
9. **ID Poisoning**: Document ID > 128 chars or containing `../` -> `PERMISSION_DENIED`.
10. **PII / Contact Scraping**: Unauthenticated or non-admin `GET /contact_messages/{id}` -> `PERMISSION_DENIED`.
11. **Contact Message Spoofing**: Creating `contact_messages` with `read: true` or shadow fields -> `PERMISSION_DENIED`.
12. **Admin Log Tampering**: Non-admin `LIST` or `CREATE` on `/activity_logs` -> `PERMISSION_DENIED`.
