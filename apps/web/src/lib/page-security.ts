export function pagePolicy(nonce: string, { development = false, https = false } = {}) {
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${development ? " 'unsafe-eval'" : ""}`,
    // Existing components use React style props; script execution stays nonce based.
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:", "font-src 'self'", "connect-src 'self'",
    "frame-src 'self' https://www.paytr.com https://*.paytr.com",
    "frame-ancestors 'self'", "object-src 'none'", "base-uri 'self'", "form-action 'self'",
    ...(https ? ["upgrade-insecure-requests"] : []),
  ].join("; ");
}
