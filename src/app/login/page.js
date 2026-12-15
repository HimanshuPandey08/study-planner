import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { getServerSession } from "@/lib/auth-server";
import { LoginForm } from "@/components/auth/LoginForm";
import { SpeederLoader } from "@/components/common/SpeederLoader";

export const metadata = {
  title: "Login — Study Planner",
};

async function GuestLoginView() {
  await connection();
  const session = await getServerSession();
  if (session?.user?.id) {
    redirect("/dashboard");
  }
  return <LoginForm />;
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={<SpeederLoader fullScreen label="Checking your session..." />}
    >
      <GuestLoginView />
    </Suspense>
  );
}
