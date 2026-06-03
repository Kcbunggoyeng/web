import { useSession } from "next-auth/react";

export default function useStreamyUser() {
  const { data: session, status } = useSession();

  const isGuest = status === "unauthenticated";
  const isAuthenticated = status === "authenticated";
  const isLoading = status === "loading";

  const user = session?.user ?? null;
  const role = session?.user?.role ?? "guest";

  const isAdmin = role === "admin";
  const isCreator = role === "creator";

  return {
    user,
    role,
    isGuest,
    isAuthenticated,
    isLoading,
    isAdmin,
    isCreator,
    session,
  };
}