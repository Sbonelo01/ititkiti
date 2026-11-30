"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/utils/supabaseClient";
import { isStaffOrAdmin } from "@/utils/roles";

export default function StaffLogin() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const { error: loginError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    if (loginError) {
      setError(loginError.message);
      setLoading(false);
      return;
    }
    // Check user role
    const { data: { user } } = await supabase.auth.getUser();
    if (isStaffOrAdmin(user)) {
      router.push("/dashboard/admin");
    } else {
      setError("You do not have staff or admin access.");
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-base-200 flex flex-col items-center justify-center">
      <div className="card card-border bg-base-100 shadow-md max-w-md w-full">
        <div className="card-body">
          <h1 className="text-3xl font-bold text-center text-primary mb-2">Staff Portal</h1>
          <p className="text-center text-base-content/70 mb-4">Welcome to the Tikiti staff portal. Only authorized administrators may log in.</p>
          <form onSubmit={handleLogin} className="space-y-6">
            <div className="flex flex-col gap-2">
              <label htmlFor="email" className="label text-sm font-semibold text-base-content">Email</label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                className="input w-full"
                required
                autoComplete="email"
              />
            </div>
            <div className="flex flex-col gap-2">
              <label htmlFor="password" className="label text-sm font-semibold text-base-content">Password</label>
              <input
                id="password"
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                className="input w-full"
                required
                autoComplete="current-password"
              />
            </div>
            {error && (
              <div role="alert" className="alert alert-error alert-soft text-sm">{error}</div>
            )}
            <button
              type="submit"
              disabled={loading}
              className="btn btn-primary btn-block text-lg"
            >
              {loading ? "Logging in..." : "Log In"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
