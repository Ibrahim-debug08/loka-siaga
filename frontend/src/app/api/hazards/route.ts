import { NextResponse } from "next/server";
import { fetchLiveHazardsResponse } from "@/lib/live-hazards";

export const revalidate = 60;

export async function GET() {
  try {
    const payload = await fetchLiveHazardsResponse();
    return NextResponse.json(payload, {
      headers: {
        "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
      },
    });
  } catch {
    return NextResponse.json(
      { error: { code: "UPSTREAM_UNAVAILABLE", message: "Sumber data langsung sementara tidak dapat dijangkau." } },
      { status: 503 },
    );
  }
}
