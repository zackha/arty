// Public build-time config. Expo inlines EXPO_PUBLIC_* only when read as a literal `process.env.NAME`.
const required = (name: string, value: string | undefined) => {
  if (!value) throw new Error(`${name} is not set. Copy .env.example to .env.`);
  return value;
};

export const env = {
  supabaseUrl: required("EXPO_PUBLIC_SUPABASE_URL", process.env.EXPO_PUBLIC_SUPABASE_URL),
  supabaseKey: required("EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY", process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY),
  apiUrl: required("EXPO_PUBLIC_API_URL", process.env.EXPO_PUBLIC_API_URL),
};
