import { LoginForm } from "@/components/auth/LoginForm";
import { supabaseAnonKey, supabaseUrl } from "@/lib/supabase/env";

export const dynamic = "force-dynamic";

export default function LoginPage({
  searchParams,
}: {
  searchParams: { error?: string; reason?: string };
}) {
  return (
    <LoginForm
      supabaseUrl={supabaseUrl()}
      supabaseAnonKey={supabaseAnonKey()}
      initialError={searchParams.error}
      initialReason={searchParams.reason}
    />
  );
}
