"use client";

import { useState, useEffect } from "react";
import AuthGate from "@/components/AuthGate";
import Dashboard from "@/components/Dashboard";

export default function Home() {
  const [authenticated, setAuthenticated] = useState<boolean | null>(null);

  useEffect(() => {
    // Check if already authenticated this session
    const stored = sessionStorage.getItem("eb-admin-auth");
    setAuthenticated(stored === "1");
  }, []);

  // Loading state while we check sessionStorage
  if (authenticated === null) return null;

  if (!authenticated) {
    return <AuthGate onAuthenticated={() => setAuthenticated(true)} />;
  }

  return <Dashboard />;
}
