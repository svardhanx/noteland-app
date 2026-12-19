import { useEffect } from "react";
import Header from "./Header";
import LoginComponent from "./Auth/LoginComponent";
import SignUpComponent from "./Auth/SignUpComponent";
import WarningToastComponent from "../toasts/WarningToastComponent";
import MainSection from "./MainSection";
import { useAuthStore } from "../store/authStore";

export default function ApplicationLayout() {
  const authChecked = useAuthStore((s) => s.authChecked);

  const initializeAuth = useAuthStore((s) => s.initializeAuth);

  useEffect(() => {
    initializeAuth();
  }, [initializeAuth]);

  if (!authChecked) return null;

  return (
    <>
      <div className="flex flex-col min-h-dvh relative overflow-hidden">
        <Header />
        <MainSection />
        <LoginComponent />
        <SignUpComponent />
      </div>
      <WarningToastComponent />
    </>
  );
}
