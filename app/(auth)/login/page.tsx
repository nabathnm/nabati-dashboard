import { Suspense } from "react";
import { AuthCardFallback } from "@/features/auth/components/auth-card-fallback";
import { LoginForm } from "@/features/auth/components/login-form";

export default function LoginPage() {
  return (
    <Suspense fallback={<AuthCardFallback />}>
      <LoginForm />
    </Suspense>
  );
}
