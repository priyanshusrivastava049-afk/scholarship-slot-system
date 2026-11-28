import { useEffect, useState, type ReactNode } from "react";
import { Navigate } from "react-router-dom";

type StudentRouteProps = {
  children: ReactNode;
};

export default function StudentRoute({ children }: StudentRouteProps) {
  const [status, setStatus] = useState<
    "checking" | "authenticated" | "unauthenticated"
  >("checking");

  useEffect(() => {
    let cancelled = false;

    async function checkStudentSession() {
      try {
        const response = await fetch(
          "http://localhost:5000/api/student-auth/me",
          {
            credentials: "include",
          }
        );

        if (!response.ok) {
          throw new Error("Not authenticated");
        }

        if (!cancelled) {
          setStatus("authenticated");
        }
      } catch {
        if (!cancelled) {
          setStatus("unauthenticated");
        }
      }
    }

    checkStudentSession();

    return () => {
      cancelled = true;
    };
  }, []);

  if (status === "checking") {
    return <div>Checking student login...</div>;
  }

  if (status === "unauthenticated") {
    return <Navigate to="/student/login" replace />;
  }

  return <>{children}</>;
}