import { useNavigate } from "react-router";
import Button from "../ui/button";
import { toast } from "react-toastify";
import { LogIn, LogOut } from "lucide-react";
import { apiEndPoints } from "../utils/apiEndpoints";
import { useMutation } from "../hooks/use-mutation";
import { useAuthStore } from "../store/authStore";

export default function Header() {
  const userLoggedIn = useAuthStore((s) => s.userLoggedIn);
  const setOpenLoginComponent = useAuthStore((s) => s.setOpenLoginComponent);
  const logout = useAuthStore((s) => s.logout);
  const navigate = useNavigate();

  const { mutate, isLoading } = useMutation();

  async function handleUserLogOut() {
    try {
      const url = apiEndPoints.LOGOUT;

      const result = await mutate(url, null, "POST");

      toast.success(result?.message);
      logout();
      navigate("/", { replace: true });
    } catch (error) {
      console.error("Error occurred in handleUserLogOut:", error);
      toast.error(`Error while logging out => ${error.message}`);
    }
  }

  return (
    <header className="bg-primary flex items-center justify-between w-full py-2 px-3 fixed top-0 z-10">
      <div className="flex items-center gap-2">
        <img src="/logo-main.png" alt="Logo" className="w-10 h-10" />
        <h1
          className="font-bold hover:underline cursor-pointer"
          onClick={() => navigate("/")}
        >
          NOTELAND
        </h1>
      </div>

      <div>
        {userLoggedIn ? (
          <Button
            onClick={handleUserLogOut}
            isLoading={isLoading}
            leftSection={<LogOut size={14} />}
            variant={"info"}
          >
            Logout
          </Button>
        ) : (
          <Button
            onClick={() => setOpenLoginComponent(true)}
            leftSection={<LogIn size={14} />}
            variant={"info"}
          >
            Login
          </Button>
        )}
      </div>
    </header>
  );
}
