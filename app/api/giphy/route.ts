import { NextRequest, NextResponse } from "next/server";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/server";

type GiphyRendition = {
  url?: string;
  width?: string;
  height?: string;
};

type GiphyRawGif = {
  id: string;
  title?: string;
  images?: {
    fixed_height?: GiphyRendition;
    fixed_height_downsampled?: GiphyRendition;
    fixed_width?: GiphyRendition;
    downsized?: GiphyRendition;
    original?: GiphyRendition;
  };
};

export async function GET(request: NextRequest) {
  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: "Sign in to browse GIFs." }, { status: 401 });
    }
  }

  const apiKey = process.env.GIPHY_API_KEY?.trim();
  if (!apiKey) {
    return NextResponse.json(
      {
        configured: false,
        items: [],
        nextOffset: null,
        error: "Add GIPHY_API_KEY to .env.local (local) and Vercel environment variables (production) to load GIFs."
      },
      { status: 503 }
    );
  }

  const { searchParams } = request.nextUrl;
  const query = (searchParams.get("q") || "").trim().slice(0, 120);
  const rawLimit = Number(searchParams.get("limit") || "24");
  const rawOffset = Number(searchParams.get("offset") || "0");
  const limit = Number.isFinite(rawLimit) ? Math.max(1, Math.min(50, Math.floor(rawLimit))) : 24;
  const offset = Number.isFinite(rawOffset) ? Math.max(0, Math.floor(rawOffset)) : 0;

  const endpoint = query ? "https://api.giphy.com/v1/gifs/search" : "https://api.giphy.com/v1/gifs/trending";
  const upstreamUrl = new URL(endpoint);
  upstreamUrl.searchParams.set("api_key", apiKey);
  upstreamUrl.searchParams.set("limit", String(limit));
  upstreamUrl.searchParams.set("offset", String(offset));
  upstreamUrl.searchParams.set("rating", "pg-13");
  if (query) {
    upstreamUrl.searchParams.set("q", query);
    upstreamUrl.searchParams.set("lang", "en");
  }

  try {
    const upstream = await fetch(upstreamUrl.toString(), {
      headers: { Accept: "application/json" },
      next: { revalidate: query ? 60 : 120 }
    });

    if (!upstream.ok) {
      return NextResponse.json(
        { configured: true, items: [], nextOffset: null, error: "Could not load GIFs from GIPHY right now." },
        { status: upstream.status >= 500 ? 502 : upstream.status }
      );
    }

    const payload = (await upstream.json()) as {
      data?: GiphyRawGif[];
      pagination?: { total_count?: number; count?: number; offset?: number };
    };

    const items = (payload.data || [])
      .map((gif) => {
        const preview =
          gif.images?.fixed_height_downsampled?.url ||
          gif.images?.fixed_height?.url ||
          gif.images?.fixed_width?.url ||
          gif.images?.downsized?.url ||
          "";
        const full =
          gif.images?.fixed_height?.url ||
          gif.images?.downsized?.url ||
          gif.images?.original?.url ||
          preview;
        if (!full || !full.startsWith("https://")) return null;
        return {
          id: gif.id,
          title: gif.title || "GIF",
          url: full,
          previewUrl: preview && preview.startsWith("https://") ? preview : full,
          width: Number(gif.images?.fixed_height?.width || 200),
          height: Number(gif.images?.fixed_height?.height || 200)
        };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null);

    const totalCount = Number(payload.pagination?.total_count || 0);
    const returnedCount = Number(payload.pagination?.count ?? items.length);
    const nextOffset = offset + returnedCount < totalCount && returnedCount > 0 ? offset + returnedCount : null;

    return NextResponse.json({
      configured: true,
      items,
      totalCount,
      nextOffset
    });
  } catch (error) {
    console.error("GIPHY proxy request failed.", error);
    return NextResponse.json(
      { configured: true, items: [], nextOffset: null, error: "Could not reach GIPHY right now." },
      { status: 502 }
    );
  }
}
