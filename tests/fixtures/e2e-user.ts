/** The user the E2E suite signs in as. CI and local runs can override it. */
export const E2E_USER = {
  email: process.env['E2E_EMAIL'] ?? 'e2e@example.com',
  password: process.env['E2E_PASSWORD'] ?? 'e2e-password-not-secret',
  name: 'E2E',
};
