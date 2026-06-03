import { signIn, signOut, getSession } from "next-auth/react";
import { useNavigate } from "react-router";
import { useState, useEffect } from "react";

export default function useAuth() {
  const navigate = useNavigate();

  const [session, setSession] = useState(null);
  const [status, setStatus] = useState("loading");

  useEffect(() => {
    const fetchSession = async () => {
      try {
        const s = await getSession();

        setSession(s);
        setStatus(s ? "authenticated" : "unauthenticated");
      } catch (err) {
        console.error(err);
        setStatus("unauthenticated");
      }
    };

    fetchSession();
  }, []);

  const isAuthenticated = status === "authenticated";
  const isLoading = status === "loading";
  const user = session?.user ?? null;

  // LOGIN
  const signInWithCredentials = async ({
    email,
    password,
    callbackUrl = "/home",
    redirect = true,
  }) => {
    try {
      console.log("LOGIN:", email);

      const result = await signIn("credentials", {
        email,
        password,
        redirect: false,
      });

      console.log("LOGIN RESULT:", result);

      if (!result) {
        throw new Error("No auth response");
      }

      if (result.error) {
        throw new Error(result.error);
      }

      const newSession = await getSession();

      setSession(newSession);
      setStatus("authenticated");

      if (redirect) {
        navigate(callbackUrl);
      }

      return result;
    } catch (error) {
      console.error(error);
      throw error;
    }
  };

  // REGISTER
  const signUpWithCredentials = async ({
    email,
    password,
    name,
    callbackUrl = "/",
    redirect = true,
  }) => {
    try {
      console.log("REGISTER:", {
        email,
        name,
      });

      const result = await signIn("credentials", {
        email,
        password,
        name,
        isSignup: "true",
        redirect: false,
      });

      console.log("REGISTER RESULT:", result);

      if (!result) {
        throw new Error("No auth response");
      }

      if (result.error) {
        throw new Error(result.error);
      }

      const newSession = await getSession();

      setSession(newSession);
      setStatus("authenticated");

      if (redirect) {
        navigate(callbackUrl);
      }

      return result;
    } catch (error) {
      console.error("REGISTER ERROR:", error);
      throw error;
    }
  };

  const signOutUser = async () => {
    try {
      await signOut({
        redirect: false,
      });

      setSession(null);
      setStatus("unauthenticated");

      navigate("/account/signin");
    } catch (error) {
      console.error(error);
    }
  };

  return {
    user,
    session,
    status,
    isLoading,
    isAuthenticated,

    signInWithCredentials,
    signUpWithCredentials,

    signOut: signOutUser,
  };
} 