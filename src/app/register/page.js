import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { getServerSession } from "@/lib/auth-server";
import { RegisterForm } from "@/components/auth/RegisterForm";
import { SpeederLoader } from "@/components/common/SpeederLoader";

export const metadata = {
  title: "Register — Study Planner",
};

async function GuestRegisterView() {
  await connection();
  const session = await getServerSession();
  if (session?.user?.id) {
    redirect("/dashboard");
  }
  return <RegisterForm />;
}

export default function RegisterPage() {
  return (
    <Suspense
      fallback={<SpeederLoader fullScreen label="Preparing registration..." />}
    >
      <GuestRegisterView />
    </Suspense>
  );
}
