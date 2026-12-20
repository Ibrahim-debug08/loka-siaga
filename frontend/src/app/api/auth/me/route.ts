import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json(
    { error: { code: "UNAUTHORIZED", message: "Belum masuk sesi relawan." } },
    { status: 401 },
  );
}
