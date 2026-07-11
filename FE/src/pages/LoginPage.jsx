import { useAuthStore } from "../store/useAuthStore";
import { MessageSquare } from "lucide-react";
import { useEffect, useRef } from "react";

const LoginPage = () => {
  const { googleLogin, isLoggingIn } = useAuthStore();
  const googleButtonRef = useRef(null);

  useEffect(() => {
    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.defer = true;
    document.body.appendChild(script);

    script.onload = () => {
      if (window.google && googleButtonRef.current) {
        window.google.accounts.id.initialize({
          client_id: import.meta.env.VITE_GOOGLE_CLIENT_ID,
          callback: (response) => {
            googleLogin(response.credential);
          },
        });
        window.google.accounts.id.renderButton(googleButtonRef.current, {
          theme: "outline",
          size: "large",
          text: "signin_with",
          shape: "pill",
          width: 320,
        });
      }
    };

    return () => {
      document.body.removeChild(script);
    };
  }, [googleLogin]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 via-white to-purple-50">
      <div className="w-full max-w-md mx-4">
        {/* Card */}
        <div className="bg-white rounded-3xl shadow-xl shadow-gray-200/50 p-8 border border-gray-100">
          {/* Logo */}
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-500 to-purple-600 mb-4 shadow-lg shadow-blue-500/30">
              <MessageSquare className="w-8 h-8 text-white" />
            </div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Chatty</h1>
            <p className="text-gray-500 text-sm">
              Connect and chat with your friends
            </p>
          </div>

          {/* Illustration */}
          <div className="flex justify-center mb-8">
            <div className="relative">
              <div className="w-48 h-32 bg-gradient-to-br from-blue-100 to-purple-100 rounded-2xl flex items-center justify-center">
                <div className="flex gap-3">
                  <div className="w-10 h-10 rounded-full bg-blue-400 opacity-60"></div>
                  <div className="w-10 h-10 rounded-full bg-purple-400 opacity-80 -mt-2"></div>
                  <div className="w-10 h-10 rounded-full bg-pink-400 opacity-60"></div>
                </div>
              </div>
              <div className="absolute -bottom-2 -right-2 w-8 h-8 bg-green-400 rounded-full flex items-center justify-center">
                <span className="text-white text-xs">✓</span>
              </div>
            </div>
          </div>

          {/* Google Sign-In */}
          <div className="flex flex-col items-center gap-4">
            <div ref={googleButtonRef} className="flex justify-center"></div>
            {isLoggingIn && (
              <div className="flex items-center gap-2 text-sm text-gray-500">
                <div className="w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
                Signing in...
              </div>
            )}
          </div>

          {/* Footer */}
          <p className="text-center text-xs text-gray-400 mt-8">
            By signing in, you agree to our Terms of Service
          </p>
        </div>
      </div>
    </div>
  );
};
export default LoginPage;