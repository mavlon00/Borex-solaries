export function credentialedCorsOptions(origins: string[]) {
  return {
    origin: origins,
    credentials: true,
  };
}
