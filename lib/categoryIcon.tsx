"use client";

import React from "react";
import Image from "next/image";
import {
  Baby,
  BookOpen,
  Car,
  Fish,
  Flame,
  Gift,
  HeartPulse,
  Home,
  Layers,
  Leaf,
  Package,
  Shirt,
  ShoppingBag,
  Smartphone,
  Sparkles,
  Utensils,
  Wheat,
  Wrench,
  type LucideIcon,
} from "lucide-react";

export interface CategoryIconInput {
  name?: string | null;
  slug?: string | null;
  description?: string | null;
  type?: "PRODUCT" | "SERVICE" | string | null;
  icon_url?: string | null;
}

interface IconRule {
  keywords: string[];
  Icon: LucideIcon;
}

const CATEGORY_RULES: IconRule[] = [
  {
    keywords: ["beauty", "personal-care", "personal care", "skincare", "makeup", "grooming", "hair", "glow", "cosmetic"],
    Icon: Sparkles,
  },
  {
    keywords: ["wellness", "health", "supplement", "herbal", "pharmacy", "fitness"],
    Icon: HeartPulse,
  },
  {
    keywords: ["grocery", "groceries", "supermarket", "pantry", "staple"],
    Icon: ShoppingBag,
  },
  {
    keywords: ["food", "meal", "restaurant", "catering", "dish", "cook", "kitchen", "snack", "drink", "beverage"],
    Icon: Utensils,
  },
  {
    keywords: ["rice", "grain", "flour", "yam", "cassava", "garri", "semolina", "plantain", "bean", "maize", "millet"],
    Icon: Wheat,
  },
  {
    keywords: ["fish", "seafood", "smoked", "shrimp", "prawn", "meat", "poultry", "beef", "goat"],
    Icon: Fish,
  },
  {
    keywords: ["fashion", "cloth", "clothing", "wear", "ankara", "aso-ebi", "apparel", "shoe", "footwear", "dress"],
    Icon: Shirt,
  },
  {
    keywords: ["spice", "pepper", "seasoning", "sauce", "oil", "palm", "chili", "ginger", "suya"],
    Icon: Flame,
  },
  {
    keywords: ["organic", "natural", "shea", "botanical", "eco", "leaf", "plant"],
    Icon: Leaf,
  },
  {
    keywords: ["home", "household", "decor", "furniture", "craft", "handmade", "pottery"],
    Icon: Home,
  },
  {
    keywords: ["electronic", "phone", "gadget", "tech", "device", "appliance"],
    Icon: Smartphone,
  },
  {
    keywords: ["baby", "kid", "child", "infant", "maternity", "diaper"],
    Icon: Baby,
  },
  {
    keywords: ["gift", "hamper", "bundle", "box", "festive", "holiday"],
    Icon: Gift,
  },
  {
    keywords: ["auto", "car", "transport", "logistics", "delivery", "shipping"],
    Icon: Car,
  },
  {
    keywords: ["book", "education", "course", "guide", "stationery"],
    Icon: BookOpen,
  },
  {
    keywords: ["service", "repair", "cleaning", "booking", "consultation", "event"],
    Icon: Wrench,
  },
  {
    keywords: ["pack", "bulk", "wholesale", "box", "parcel"],
    Icon: Package,
  },
];

export function resolveCategoryIcon(
  category?: CategoryIconInput | null,
  size = 18,
  className = "",
  strokeWidth?: number
): React.ReactNode {
  if (!category) {
    return <Layers size={size} strokeWidth={strokeWidth} className={`shrink-0 ${className}`} />;
  }

  if (category.icon_url && category.icon_url.trim().length > 0) {
    return (
      <Image
        src={category.icon_url}
        alt={category.name ? `${category.name} icon` : "Category icon"}
        width={size}
        height={size}
        unoptimized
        className={`object-contain shrink-0 ${className}`}
      />
    );
  }

  // Prioritize slug and name over long descriptions so accidental words
  // (like "wellness" inside a beauty description) don't hijack a more specific match
  const slugAndName = `${category.slug ?? ""} ${category.name ?? ""}`.toLowerCase();
  const description = (category.description ?? "").toLowerCase();

  let bestMatch: LucideIcon | null = null;
  let bestScore = 0;

  for (const rule of CATEGORY_RULES) {
    let score = 0;
    for (const kw of rule.keywords) {
      if (slugAndName.includes(kw)) {
        score += 3;
      } else if (description.includes(kw)) {
        score += 1;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      bestMatch = rule.Icon;
    }
  }

  if (bestMatch) {
    const MatchedIcon = bestMatch;
    return <MatchedIcon size={size} strokeWidth={strokeWidth} className={`shrink-0 ${className}`} />;
  }

  const FallbackIcon: LucideIcon =
    category.type?.toUpperCase() === "SERVICE" ? Wrench : Layers;
  return <FallbackIcon size={size} strokeWidth={strokeWidth} className={`shrink-0 ${className}`} />;
}

