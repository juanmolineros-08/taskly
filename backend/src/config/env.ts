const REQUIRED = ['DB_HOST', 'DB_PORT', 'DB_USER', 'DB_PASSWORD', 'DB_NAME', 'JWT_SECRET'];

export function validateEnv(env: Record<string, unknown>): Record<string, unknown> {
  const missing = REQUIRED.filter((k) => !env[k]);
  if (missing.length) throw new Error(`Faltan variables de entorno: ${missing.join(', ')}. Copia .env.example a .env.`);
  if (String(env.JWT_SECRET).length < 16) throw new Error('JWT_SECRET debe tener al menos 16 caracteres.');
  return env;
}
