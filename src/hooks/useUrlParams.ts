"use client";

import { useCallback } from "react";
import { useSearchParams } from "next/navigation";

/**
 * 画面の状態（フィルター・並び順など）を URL クエリで管理する共通フック。
 *
 * 静的書き出しでは、クエリ付き URL を直接開いた後の router.replace が変更後のクエリを
 * 反映しないことがある。サーバーから取り直すものもないため、Next.js のルーターと連動する
 * history.replaceState を使う。
 */
export function useUrlParams() {
  const searchParams = useSearchParams();

  const updateParams = useCallback(
    (updates: Record<string, string | null>) => {
      const params = new URLSearchParams(searchParams.toString());
      for (const [key, value] of Object.entries(updates)) {
        if (value === null || value === "") {
          params.delete(key);
        } else {
          params.set(key, value);
        }
      }
      const query = params.toString();
      window.history.replaceState(null, "", query ? `?${query}` : window.location.pathname);
    },
    [searchParams]
  );

  return { searchParams, updateParams };
}
