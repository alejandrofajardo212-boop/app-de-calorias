import { NextResponse } from "next/server";
import { hasKey, modelName, provider } from "@/lib/ai";

export const dynamic = "force-dynamic";

export function GET() {
  return NextResponse.json({ ai: hasKey(), provider: provider(), model: modelName() });
}
