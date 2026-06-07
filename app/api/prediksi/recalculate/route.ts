// app/api/prediksi/recalculate/route.ts — Trigger recalculate semua obat
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { recalculateAll } from "@/lib/forecasting";

export async function POST() {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const results = await recalculateAll();
    return NextResponse.json({ message: "Recalculate selesai", count: results.length, results });
  } catch (error) {
    console.error("Recalculate error:", error);
    return NextResponse.json({ error: "Gagal recalculate" }, { status: 500 });
  }
}
