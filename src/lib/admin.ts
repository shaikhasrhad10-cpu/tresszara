const configuredAdmins = (import.meta.env.VITE_ADMIN_EMAILS ?? '')
  .split(',')
  .map((email: string) => email.trim().toLowerCase())
  .filter(Boolean);

export function isConfiguredStoreAdmin(email: string | undefined): boolean {
  return Boolean(email && configuredAdmins.includes(email.toLowerCase()));
}

export const hasConfiguredStoreAdmins = configuredAdmins.length > 0;
