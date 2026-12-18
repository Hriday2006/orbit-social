import { Suspense } from "react";
import { SearchView } from "@/components/orbit/search-view";

export default function SearchPage() {
  return (
    <Suspense fallback={<div className="post-loading card" role="status">Loading search...</div>}>
      <SearchView />
    </Suspense>
  );
}
