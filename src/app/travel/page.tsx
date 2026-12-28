"use client";

import React, { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { PerlaWorkspace } from "@/components/PerlaWorkspace";
import { SEED_TRAVEL_PROJECTS } from "@/data/seedProjects";

function TravelProjectContent() {
  const searchParams = useSearchParams();
  const shareCode = searchParams.get("share");
  const initialPearlId = searchParams.get("pearl");
  const projectId =
    searchParams.get("id") || (shareCode ? "" : SEED_TRAVEL_PROJECTS[0].id);
  return (
    <PerlaWorkspace
      projectId={projectId}
      shareCode={shareCode}
      initialPearlId={initialPearlId}
    />
  );
}

export default function TravelWorkspacePage() {
  return (
    <Suspense
      fallback={
        <div className="flex h-screen w-screen items-center justify-center bg-paper text-sm text-plum-600">
          Opening your Travel Journal…
        </div>
      }
    >
      <TravelProjectContent />
    </Suspense>
  );
}
