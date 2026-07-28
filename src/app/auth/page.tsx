"use client";

import { RegisterForm } from "@/components/auth/RegisterForm";

export default function AuthPage() {
  return (
    <main className="min-h-screen bg-gray-50/50 flex items-center justify-center p-4">
      <RegisterForm />
    </main>
  );
}