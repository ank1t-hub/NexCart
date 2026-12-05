# Security Evaluation

## Summary

JWT role checks, selected request validation/rate limits, a CORS allowlist, and bounded image uploads have been added. The security model is still not production-grade; credential handling, deployment configuration, shared rate limiting, and broader route tests remain important concerns.

## Findings

### Critical

#### 1. Secrets and environment management need verification

- Location: `Backend/.env`
- Issue: The local environment file must not contain committed or production credentials.
- Recommendation: Verify Git tracking, rotate any exposed credentials, and use deployment secret storage.

### High

#### 3. CORS deployment configuration

- Location: `Backend/Server.js`
- Issue: CORS now checks the `CORS_ORIGINS` allowlist, but deployed frontend/admin origins must be configured correctly.
- Recommendation: Configure only the exact trusted origins for each environment.

#### 4. Validation and rate-limit coverage

- Location: API routes and controllers
- Issue: Zod request validation and in-memory rate limits now cover selected authentication, cart, order, and product write routes; coverage is not yet comprehensive.
- Recommendation: Add tests for all protected request paths and use a shared store for multiple backend instances.

#### 5. File upload content checks are incomplete

- Location: `Backend/middleware/MulterMiddleware.js`
- Issue: Uploads are limited to 5 MB and JPEG/PNG/WebP MIME-extension matches, but these headers/extensions do not prove file contents.
- Recommendation: Inspect file signatures and keep Cloudinary-side validation enabled.

### Medium

#### 6. Authorization requires broader verification

- Location: backend route protection and middleware
- Issue: Customer/staff/admin claims and role guards have been added, but staff provisioning has no dashboard and endpoint-level integration tests are pending.
- Recommendation: Add tests for every role/route combination and a staff-management UI if needed.

#### 7. PhonePe deployment prerequisites

- Location: PhonePe checkout environment configuration
- Issue: Online checkout remains unavailable until merchant OAuth credentials and the authenticated SHA webhook are configured in deployment secrets and the dashboard.
- Recommendation: Complete sandbox/UAT verification before setting `PHONEPE_ENV=production`.

## Security Status

This project is functional, but it should not be described as secure or production-safe. The current state is closer to a learning/prototype implementation than a hardened application.
