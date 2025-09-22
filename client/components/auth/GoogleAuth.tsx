import { useState } from "react";
import { Button } from "../ui/button";
import { Alert, AlertDescription } from "../ui/alert";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import { Mail, CheckCircle, AlertCircle, Shield, Chrome } from "lucide-react";
import { signInWithGoogle } from "../../lib/firebase";
import { useAuth } from "../../hooks/useAuth";   // ⬅️ add
// remove: useFirebaseAuth() direct login, we'll save backend JWT

interface GoogleAuthProps {
  userType?: string;
  onSuccess?: () => void;
  onError?: (error: string) => void;
  className?: string;
  variant?: "card" | "button";
}

export default function GoogleAuth({
  userType = "buyer",
  onSuccess,
  onError,
  className = "",
  variant = "card",
}: GoogleAuthProps) {
  const { login } = useAuth();                 // ⬅️ add (to store app JWT/user)
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleGoogleLogin = async () => {
    setLoading(true);
    setError("");
    setSuccess("");

    try {
      // 1) Firebase popup → idToken + profile
      const { idToken, profile } = await signInWithGoogle();
      if (!idToken) throw new Error("Failed to get Firebase ID token");

      // 2) Backend verify (server/routes/auth.ts → googleAuth)
      const res = await fetch("/api/auth/google", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idToken, userType }),
      });

      const data = await res.json();

      if (!res.ok || !data?.success) {
        throw new Error(data?.error || "Google login failed");
      }

      // 3) Save app JWT + user (our API uses localStorage 'token'/'user')
      // data = { success:true, token:<appJWT>, user:{...} }
      if (!data?.token || !data?.user) {
        throw new Error("Invalid server response");
      }

      login(data.token, data.user);        // sets localStorage + context

      setSuccess("You're signed in with Google!");
      if (onSuccess) onSuccess();
    } catch (e: any) {
      const msg = e?.message || "Google authentication failed. Please try again.";
      setError(msg);
      if (onError) onError(msg);
    } finally {
      setLoading(false);
    }
  };

  // UI (same as before) → just ensure button calls handleGoogleLogin
  if (variant === "button") {
    return (
      <div className={className}>
        {error && (
          <Alert className="mb-3 border-red-200 bg-red-50">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription className="text-red-800">{error}</AlertDescription>
          </Alert>
        )}
        {success && (
          <Alert className="mb-3 border-green-200 bg-green-50">
            <CheckCircle className="h-4 w-4" />
            <AlertDescription className="text-green-800">{success}</AlertDescription>
          </Alert>
        )}
        <Button
          type="button"
          onClick={handleGoogleLogin}
          disabled={loading}
          className="w-full flex items-center justify-center gap-2"
          variant="outline"
        >
          <Chrome className="w-5 h-5" />
          {loading ? "Signing in..." : "Continue with Google"}
        </Button>
      </div>
    );
  }

  // ...card variant stays same, just use handleGoogleLogin on button
  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Shield className="w-5 h-5" />
          Sign in with Google
        </CardTitle>
      </CardHeader>
      <CardContent>
        {error && (
          <Alert className="mb-3 border-red-200 bg-red-50">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription className="text-red-800">{error}</AlertDescription>
          </Alert>
        )}
        {success && (
          <Alert className="mb-3 border-green-200 bg-green-50">
            <CheckCircle className="h-4 w-4" />
            <AlertDescription className="text-green-800">{success}</AlertDescription>
          </Alert>
        )}
        <Button
          type="button"
          onClick={handleGoogleLogin}
          disabled={loading}
          className="w-full flex items-center justify-center gap-2"
        >
          <Chrome className="w-5 h-5" />
          {loading ? "Signing in..." : "Continue with Google"}
        </Button>
        <p className="text-xs text-gray-500 mt-2">
          By continuing, you agree to our Terms and Privacy Policy.
        </p>
      </CardContent>
    </Card>
  );
}
