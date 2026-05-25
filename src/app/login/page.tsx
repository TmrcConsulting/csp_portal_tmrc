import { Suspense } from "react";
import { LoginForm } from "@/components/auth/login-form";
import { PageLoading } from "@/components/ui/page-loading";

export default function LoginPage() {
  return (
    <Suspense
      fallback={<PageLoading fullscreen message="Loading sign-in…" />}
    >
      <LoginForm />
    </Suspense>
  );
}
