import React, { useState, useEffect } from "react";
import { useRouter } from "../context/RouterContext";
import PageHeader from "../components/PageHeader";
import ExperienceHub from "../components/ExperienceHub";

export default function ExperiencesPage() {
  const { searchParams, navigate } = useRouter();
  const initialTab = searchParams.get("tab");
  const validTabs = ["safaris", "grounds", "retreats"];
  const [activeTab, setActiveTab] = useState(
    validTabs.includes(initialTab) ? initialTab : "safaris"
  );

  useEffect(() => {
    if (validTabs.includes(initialTab)) {
      setActiveTab(initialTab);
    }
  }, [initialTab]);

  const handleSelectSafari = (zoneName) => {
    navigate("/reserve", {
      state: {
        safariRequested: true,
        message: `[Inquired Safari Zone: ${zoneName}]`,
      },
    });
  };

  const handleSelectPackage = (pkg) => {
    navigate("/reserve", {
      state: {
        message: `[Selected Package: ${pkg.title} - ${pkg.nights} (${pkg.price})]`,
      },
    });
  };

  return (
    <div>
      <PageHeader
        eyebrow="Experiences & Safaris"
        title="Corbett Wildlife &"
        highlight="Estate Grounds."
        subtitle="Explore Jim Corbett safari gates, interactive property map, and curated retreat packages."
      />

      <ExperienceHub
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onSelectSafari={handleSelectSafari}
        onSelectPackage={handleSelectPackage}
        allowedTabs={["safaris", "grounds", "retreats"]}
      />
    </div>
  );
}
