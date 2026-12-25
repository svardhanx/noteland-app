import { useState } from "react";
import { useNavigate } from "react-router";
import { IconButton, ListItemIcon, Menu, MenuItem, Skeleton } from "@mui/material";
import Button from "../ui/button";
import { toast } from "react-toastify";
import { CircleUserRound, LogIn, LogOut, UserRound } from "lucide-react";
import { signOut, useAuthStore } from "../store/authStore";

export default function Header() {
  const userLoggedIn = useAuthStore((s) => s.userLoggedIn);
  const authChecked = useAuthStore((s) => s.authChecked);
  const setOpenLoginComponent = useAuthStore((s) => s.setOpenLoginComponent);
  const logoutPending = useAuthStore((s) => s.logoutPending);
  const navigate = useNavigate();
  const [profileAnchor, setProfileAnchor] = useState<HTMLButtonElement | null>(null);
  const profileMenuOpen = profileAnchor !== null;

  const [isLoading, setIsLoading] = useState(false);

  /** Signs out on this browser and reports whether the server confirmed revocation. */
  async function handleUserLogOut(): Promise<void> {
    setIsLoading(true);
    navigate("/", { replace: true });
    try {
      await signOut();
      toast.success("Logout successful.");
    } catch {
      toast.error("Signed out in this browser. Retry to finish signing out on the server.");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <header className="bg-primary flex h-14 items-center justify-between w-full px-3 fixed top-0 z-10">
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
        {authChecked === false ? (
          <Skeleton
            variant="rounded"
            width={80}
            height={36}
            sx={{ bgcolor: "rgba(255, 255, 255, 0.2)" }}
          />
        ) : userLoggedIn ? (
          <>
            <IconButton
              id="profile-menu-button"
              aria-label="Account menu"
              aria-haspopup="menu"
              aria-expanded={profileMenuOpen}
              aria-controls={profileMenuOpen ? "profile-menu" : undefined}
              disabled={isLoading}
              onClick={(event) => setProfileAnchor(event.currentTarget)}
              sx={{ color: "white", width: 44, height: 44 }}
            >
              <CircleUserRound size={24} aria-hidden="true" />
            </IconButton>
            <Menu
              anchorEl={profileAnchor}
              open={profileMenuOpen}
              onClose={() => setProfileAnchor(null)}
              anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
              transformOrigin={{ vertical: "top", horizontal: "right" }}
              slotProps={{
                list: {
                  id: "profile-menu",
                  "aria-labelledby": "profile-menu-button",
                  sx: { "& .MuiMenuItem-root": { minHeight: 44 } },
                },
              }}
            >
              <MenuItem
                onClick={() => {
                  setProfileAnchor(null);
                  navigate("/profile");
                }}
              >
                <ListItemIcon>
                  <UserRound size={18} aria-hidden="true" />
                </ListItemIcon>
                Profile
              </MenuItem>
              <MenuItem
                onClick={() => {
                  setProfileAnchor(null);
                  handleUserLogOut();
                }}
              >
                <ListItemIcon>
                  <LogOut size={18} aria-hidden="true" />
                </ListItemIcon>
                Logout
              </MenuItem>
            </Menu>
          </>
        ) : logoutPending ? (
          <Button onClick={() => void handleUserLogOut()} disabled={isLoading} isLoading={isLoading}>
            Retry sign-out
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
