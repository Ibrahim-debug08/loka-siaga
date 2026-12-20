import { NextResponse } from "next/server";
import { DISCLAIMER, SOURCE_LABEL } from "@loka/shared";

export async function GET() {
  return NextResponse.json({
    status: "ok",
    time: new Date().toISOString(),
    provider: "magma",
    data_mode: "resmi",
    source: SOURCE_LABEL,
    disclaimer: DISCLAIMER,
  });
}
