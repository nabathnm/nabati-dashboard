"use client";

import { useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Lock, LogIn, Mail } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/lib/supabase";
import { loginSchema, type LoginFormValues } from "../schemas";
import { AuthCard } from "./auth-card";
import { AuthField, AuthSubmitButton } from "./auth-form-parts";

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();

  // Periksa apakah pengguna sudah memiliki sesi aktif
  useEffect(() => {
    const checkSession = async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (session) {
        router.replace("/dashboard");
      }
    };
    checkSession();
  }, [router]);

  // Tangani error redirect jika ada (dari OAuth callback)
  useEffect(() => {
    const error = searchParams.get("error");
    const errorDescription = searchParams.get("error_description");
    if (error || errorDescription) {
      const msg = errorDescription || error;
      toast.error(decodeURIComponent(msg || "Gagal masuk"));
    }
  }, [searchParams]);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (values: LoginFormValues) => {
    const { error } = await supabase.auth.signInWithPassword({
      email: values.email,
      password: values.password,
    });

    if (error) {
      toast.error(error.message);
      return;
    }

    toast.success("Welcome back!");
    router.push("/dashboard");
    router.refresh();
  };

  return (
    <AuthCard
      title="Welcome Back"
      description="Sign in to your financial dashboard"
      redirectNext={searchParams.get("next") ?? undefined}
      footer={{
        text: "Don't have an account?",
        linkLabel: "Create account",
        href: "/register",
      }}
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <AuthField
          id="email"
          label="Email"
          type="email"
          placeholder="name@example.com"
          icon={Mail}
          error={errors.email?.message}
          {...register("email")}
        />
        <AuthField
          id="password"
          label="Password"
          type="password"
          placeholder="••••••••"
          icon={Lock}
          error={errors.password?.message}
          {...register("password")}
        />
        <AuthSubmitButton
          isSubmitting={isSubmitting}
          icon={LogIn}
          label="Sign In"
          pendingLabel="Signing in..."
        />
      </form>
    </AuthCard>
  );
}
