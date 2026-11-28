"use client";

import { useEffect, useState } from "react";
import SellerDashboardStats from "@/components/seller/SellerDashboardStats";
import SellerDashboardGreeting from "@/components/seller/SellerDashboardGreeting";
import SellerItemsManager from "@/components/seller/SellerItemsManager";
import { getAuthSession } from "@/services/authSession";

export default function SellerDashboardPageClient() {
  const [userName, setUserName] = useState("");

  useEffect(() => {
    let active = true;
    getAuthSession()
      .then((session) => {
        if (active) setUserName(session?.user?.name ?? "");
      })
      .catch((error: unknown) => {
        if (active) {
          console.error("Could not load the seller name for the dashboard.", error);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="mx-auto w-full max-w-screen-2xl space-y-8">
      <SellerDashboardGreeting userName={userName} />
      <SellerDashboardStats />
      <SellerItemsManager mode="overview" />
    </div>
  );
}
