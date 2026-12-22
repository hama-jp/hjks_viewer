"use client";

import { Suspense, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";

/** 旧 URL。タイムラインは停止情報ページの表示形式の一つに統合したため転送する。 */
function TimelineRedirect() {
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("view", "timeline");
    params.delete("page");
    router.replace(`/outages?${params.toString()}`);
  }, [router, searchParams]);

  return null;
}

export default function TimelinePage() {
  return (
    <Suspense>
      <TimelineRedirect />
    </Suspense>
  );
}
