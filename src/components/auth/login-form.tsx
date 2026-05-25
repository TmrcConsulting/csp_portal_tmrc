"use client";

import { signIn } from "next-auth/react";
import { useSearchParams } from "next/navigation";
import { Building2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const errorMessages: Record<string, string> = {
  Configuration:
    "Sign-in is not configured correctly. Check server environment variables.",
  AccessDenied: "Access was denied. Your account may not be allowed to sign in.",
  OAuthSignin: "Could not start Microsoft sign-in. Try again.",
  OAuthCallback: "Microsoft sign-in failed during callback. Check redirect URI in Entra.",
  OAuthAccountNotLinked:
    "This account is already linked to another sign-in method.",
  Default: "Sign-in failed. Please try again.",
};

export function LoginForm() {
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get("callbackUrl") ?? "/";
  const errorCode = searchParams.get("error");
  const errorMessage = errorCode
    ? (errorMessages[errorCode] ?? errorMessages.Default)
    : null;

  return (
    <div className="bg-background flex min-h-screen items-center justify-center p-6">
      <Card className="w-full max-w-md">
        <CardHeader className="space-y-4 text-center">
          <div className="mx-auto flex size-12 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <Building2 className="size-6" />
          </div>
          <div className="space-y-1">
            <CardTitle className="text-xl">CSP Portal</CardTitle>
            <CardDescription>
              Sign in with your Microsoft work account to access Partner Center
              data.
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {errorMessage ? (
            <p className="text-destructive rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm">
              {errorMessage}
            </p>
          ) : null}

          <Button
            className="w-full"
            size="lg"
            onClick={() =>
              signIn("microsoft-entra-id", { callbackUrl, redirect: true })
            }
          >
            <MicrosoftIcon />
            Sign in with Microsoft
          </Button>

          <p className="text-muted-foreground text-center text-xs">
            Uses your organization&apos;s Microsoft Entra ID tenant.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

function MicrosoftIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 21 21" className="size-4">
      <rect x="1" y="1" width="9" height="9" fill="#f25022" />
      <rect x="11" y="1" width="9" height="9" fill="#7fba00" />
      <rect x="1" y="11" width="9" height="9" fill="#00a4ef" />
      <rect x="11" y="11" width="9" height="9" fill="#ffb900" />
    </svg>
  );
}
