# Known Limitations

## Overview

This document captures the current limitations of the project without changing the application behavior.

## Major Limitations

- Security model is not strong enough for production use
- Role-based route authorization has been added; broader integration tests and a staff-management interface remain
- Environment secrets are part of local config and are not safe for version control
- Automated testing is limited to focused backend unit tests
- PhonePe requires merchant sandbox/production credentials and a configured webhook; Razorpay is not integrated
- Home-page and admin product lists still use the full, unpaginated catalog endpoint
- Stock is tracked at the product level, not per size; existing products must have their stock initialized in the admin panel
- COD stock deduction uses MongoDB transactions, so the database must run as a replica set
- Rate limiting uses an in-memory store and does not coordinate across backend instances
- No formal performance benchmark was performed
- No deployment configuration has been verified as production-ready
- The project is best understood as a working tutorial/portfolio-style app, not an enterprise commerce platform

## Conclusion

The project is educationally useful and technically coherent, but it still has significant engineering gaps that should be documented honestly.
