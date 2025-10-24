## Frontend Simplification Changelog

- Simplified API client paths to avoid duplicate `/api` segments.
- Standardized `UserService.allCustomers` to `/users/customers` to match backend.
- Left environment variables untouched; defaults continue to point to `http://localhost:3500/api` when not set.
- Clarified README with minimal run instructions and API base notes.

