import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { LoginClient } from "@/components/auth/LoginClient";

async function LoginGate() {
  const user = await getCurrentUser();
  if (user) {
    redirect(user.role === "ADMIN" ? "/dashboard/admin" : "/dashboard");
  }
  return <LoginClient />;
}

export default function LoginPage() {
  return (
    <Suspense fallback={<LoginClient />}>
      <LoginGate />
    </Suspense>
  );
}
