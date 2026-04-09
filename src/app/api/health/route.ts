import { getStorageHealth } from "@/lib/store";

export async function GET() {
  try {
    const storage = await getStorageHealth();

    return Response.json({
      ok: true,
      service: "zhouyi",
      time: new Date().toISOString(),
      storage,
      minimax: {
        configured: Boolean(process.env.MINIMAX_API_KEY),
        model: process.env.MINIMAX_MODEL || "MiniMax-M2.7",
      },
    });
  } catch (error) {
    return Response.json(
      {
        ok: false,
        service: "zhouyi",
        time: new Date().toISOString(),
        error: error instanceof Error ? error.message : "health check failed",
      },
      { status: 500 },
    );
  }
}
