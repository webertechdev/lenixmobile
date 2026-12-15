"use client";

import { Loader2, Search } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

type SearchInputProps = {
  value?: string;
  placeholder?: string;
  className?: string;
  onSearchStart?: () => void;
};

export function SearchInput({
  value = "",
  placeholder = "Search...",
  className = "",
  onSearchStart,
}: SearchInputProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [query, setQuery] = useState(value);
  const [isSearching, setIsSearching] = useState(false);

  useEffect(() => {
    setQuery(value);
    setIsSearching(false);
  }, [value]);

  useEffect(() => {
    const normalizedQuery = query.trim();
    const currentQuery = searchParams.get("q")?.trim() || "";
    if (normalizedQuery === currentQuery) return;

    const timeout = window.setTimeout(() => {
      setIsSearching(true);
      onSearchStart?.();
      const params = new URLSearchParams(searchParams.toString());
      if (normalizedQuery) params.set("q", normalizedQuery);
      else params.delete("q");
      params.set("page", "1");
      router.replace(`${pathname}?${params.toString()}`);
    }, 300);

    return () => window.clearTimeout(timeout);
  }, [onSearchStart, pathname, query, router, searchParams]);

  return (
    <div className={`relative w-full md:w-80 ${className}`}>
      {isSearching ? (
        <Loader2 className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 animate-spin text-primary" />
      ) : (
        <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
      )}
      <input
        type="search"
        value={query}
        onChange={(event) => {
          setIsSearching(true);
          setQuery(event.target.value);
        }}
        placeholder={placeholder}
        aria-label={placeholder}
        className="h-9 w-full rounded-md border border-input bg-transparent pl-9 pr-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
      />
    </div>
  );
}
