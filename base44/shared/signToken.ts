// A sign token is the only credential on the public signing endpoints. It must be a plain
// string: an object from the JSON body would reach the database as a query operator
// (for example {"$ne": null}) and match somebody else's agreement.
export function cleanSignToken(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const token = value.trim();
  return /^[A-Za-z0-9_-]{16,200}$/.test(token) ? token : null;
}
