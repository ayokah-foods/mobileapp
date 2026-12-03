"use client";

import { useQuery } from "@tanstack/react-query";
import { fetchKeywordIdeas } from "@/services/searchDemands";

interface KeywordIdeasProps {
  existing: string[];
  onAdd: (keyword: string) => void;
  disabled?: boolean;
}

export function KeywordIdeas({ existing, onAdd, disabled }: KeywordIdeasProps) {
  const { data } = useQuery({
    queryKey: ["seller-keyword-ideas"],
    queryFn: ({ signal }) => fetchKeywordIdeas(signal),
    staleTime: 5 * 60_000,
  });
  const taken = new Set(existing.map((keyword) => keyword.toLowerCase()));
  const ideas = (data ?? []).filter((idea) => !taken.has(idea.toLowerCase()));

  if (ideas.length === 0) return null;

  return (
    <div className="space-y-1.5">
      <p className="text-xs text-muted">
        Buyers searched for these and found nothing. Tap to add if they fit your
        item.
      </p>
      <div className="flex flex-wrap gap-1.5">
        {ideas.slice(0, 8).map((idea) => (
          <button
            key={idea}
            type="button"
            disabled={disabled}
            onClick={() => onAdd(idea)}
            className="min-h-8 rounded-full border border-border px-3 text-xs text-foreground hover:border-primary hover:text-primary disabled:opacity-50"
          >
            + {idea}
          </button>
        ))}
      </div>
    </div>
  );
}
