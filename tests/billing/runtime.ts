export const secrets = { get: (k: string) => Deno.env.get(k) };
