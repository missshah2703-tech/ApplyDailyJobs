import { GoogleLogin, CredentialResponse } from "@react-oauth/google";
import { jwtDecode } from "jwt-decode";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { API_BASE_URL } from "@/lib/utils";

interface GoogleUser {
  email: string;
  given_name: string;
  family_name: string;
  picture: string;
  sub: string; // Google ID
}

interface GoogleSignInProps {
  onSuccess?: () => void;
}

export default function GoogleSignIn({ onSuccess }: GoogleSignInProps) {
  const { login } = useAuth();
  const { toast } = useToast();

  const handleSuccess = async (credentialResponse: CredentialResponse) => {
    try {
      console.log("Google Sign-In Success!", credentialResponse);
      
      if (!credentialResponse.credential) {
        throw new Error("No credential received");
      }

      // Decode JWT token to get user info
      const decoded = jwtDecode<GoogleUser>(credentialResponse.credential);
      console.log("Decoded user:", decoded);

      const userData = {
        email: decoded.email,
        firstName: decoded.given_name,
        lastName: decoded.family_name,
        picture: decoded.picture,
        googleId: decoded.sub,
      };

      // Call backend to upsert user in PostgreSQL and get JWT
      const res = await fetch(`${API_BASE_URL}/api/auth/google`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: userData.email,
          firstName: userData.firstName,
          lastName: userData.lastName,
        }),
      });
      let data: unknown = {};
      let rawText = "";
      try {
        rawText = await res.text();
        data = rawText ? JSON.parse(rawText) : {};
      } catch (parseError) {
        console.error("Failed to parse /api/auth/google response", parseError, rawText);
        throw new Error("Server returned invalid response (Google signup)");
      }

      if (!res.ok) {
        toast({
          title: "Google sign-in failed",
          description: (data as { message?: string })?.message || "Please try again.",
          variant: "destructive",
        });
        return;
      }

      const typed = data as {
        user: {
          id: string;
          email: string;
          firstName?: string | null;
          lastName?: string | null;
          role: string;
        };
        token: string;
        isNewUser?: boolean;
        passwordSetupToken?: string | null;
      };

      const backendUser = typed.user;

      login(
        {
          id: backendUser.id,
          email: backendUser.email,
          firstName: backendUser.firstName || userData.firstName,
          lastName: backendUser.lastName || userData.lastName,
          picture: userData.picture,
          googleId: userData.googleId,
          role: backendUser.role,
        },
        typed.token
      );

      toast({
        title: "Signed in with Google 🎉",
        description: `Welcome ${userData.firstName} ${userData.lastName}`,
      });

      // If this is a brand new Google signup, redirect them to the
      // password creation flow using the magic-link style screen.
      if (typed.isNewUser && typed.passwordSetupToken) {
        window.location.href = `/magic-login?token=${encodeURIComponent(
          typed.passwordSetupToken
        )}`;
        return;
      }

      if (onSuccess) {
        onSuccess();
      }

    } catch (error) {
      console.error("Google Sign-In Error:", error);
      toast({
        title: "Sign-In Failed",
        description: error instanceof Error ? error.message : "Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleError = () => {
    console.error("Google Sign-In Error - Button clicked but failed");
    toast({
      title: "Sign-In Failed",
      description: "Could not sign in with Google. Please try email/password signup or refresh the page.",
      variant: "destructive",
    });
  };

  return (
    <div className="flex justify-center w-full">
      <GoogleLogin
        onSuccess={handleSuccess}
        onError={handleError}
        useOneTap={false}
        theme="outline"
        size="large"
        text="continue_with"
        shape="rectangular"
        width="100%"
        ux_mode="popup"
        auto_select={false}
      />
    </div>
  );
}
