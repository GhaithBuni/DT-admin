"use client";

import { authStorage } from "@/app/lib/auth";
import { useRouter } from "next/navigation";
import { use, useEffect } from "react";

const DashboardPage = () => {
  const isAuthenticated = authStorage.isAuthenticated();
  const router = useRouter();

  useEffect(() => {
    if (!isAuthenticated) {
      router.push("/login");
    }
  }, [isAuthenticated, router]);

  return (
    <div>
      <h1>Admin Dashboard</h1>
    </div>
  );
};

export default DashboardPage;
