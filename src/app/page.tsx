import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";

async function AuthRedirector(): Promise<React.ReactNode> {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }
  if (user.role === "ADMIN") {
    redirect("/dashboard/admin");
  }
  redirect("/dashboard");
  return null;
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-background">
          <div className="flex flex-col items-center gap-3">
            <div className="flex size-12 items-center justify-center rounded-2xl bg-primary text-xl font-bold text-primary-foreground animate-pulse">
              S
            </div>
            <p className="text-sm text-muted-foreground">Loading Sarvagnya...</p>
          </div>
        </div>
      }
    >
      <AuthRedirector />
    </Suspense>
  );
}
