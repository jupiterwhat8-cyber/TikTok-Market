import { settleDueOrders } from "@/lib/finance";

declare global {
  var settlementTimerStarted: boolean | undefined;
}

export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs" || globalThis.settlementTimerStarted) return;
  globalThis.settlementTimerStarted = true;
  setInterval(() => {
    void settleDueOrders().catch((error: unknown) => {
      console.error("Order settlement worker failed:", error);
    });
  }, 5000);
}
