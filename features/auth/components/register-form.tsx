"use client";

import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Lock, Mail, User, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/lib/supabase";
import { registerSchema, type RegisterFormValues } from "../schemas";
import { AuthCard } from "./auth-card";
import { AuthField, AuthSubmitButton } from "./auth-form-parts";

export function RegisterForm() {
  const router = useRouter();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
  });

  const onSubmit = async (values: RegisterFormValues) => {
    const { error } = await supabase.auth.signUp({
      email: values.email,
      password: values.password,
      options: {
        data: {
          full_name: values.full_name,
        },
      },
    });

    if (error) {
      toast.error(error.message);
      return;
    }

    toast.success("Account created! Please check your email to verify.");
    router.push("/login");
  };

  return (
    <AuthCard
      title="Create Account"
      description="Start managing your finances today"
      footer={{
        text: "Already have an account?",
        linkLabel: "Sign in",
        href: "/login",
      }}
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <AuthField
          id="full_name"
          label="Full Name"
          type="text"
          placeholder="John Doe"
          icon={User}
          error={errors.full_name?.message}
          {...register("full_name")}
        />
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
        <AuthField
          id="confirm_password"
          label="Confirm Password"
          type="password"
          placeholder="••••••••"
          icon={Lock}
          error={errors.confirm_password?.message}
          {...register("confirm_password")}
        />
        <AuthSubmitButton
          isSubmitting={isSubmitting}
          icon={UserPlus}
          label="Create Account"
          pendingLabel="Creating account..."
        />
      </form>
    </AuthCard>
  );
}
