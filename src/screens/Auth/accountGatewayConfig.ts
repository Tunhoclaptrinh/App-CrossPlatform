// Public EveSense account Gateway endpoint.
// To reconfigure: edit GATEWAY_PUBLIC_URL in the Gateway .env and run:
//   pnpm run auth-gateway:sync-url
// (or pass a URL directly: pnpm run auth-gateway:sync-url -- https://gateway.example.com)
export const ACCOUNT_GATEWAY_URL = 'http://10.0.2.2:4001';
