// ADDED: gen-ui-interrupt/page.tsx imports generateFallbackSlots from ../_shared/interrupt-fallback-slots, which
// the page never shows. Returns a few upcoming slots in the TimeSlot shape ({ label, iso }) the card renders.
export function generateFallbackSlots(): { label: string; iso: string }[] {
  const plan: [number, number, number][] = [
    [1, 10, 0],
    [1, 14, 0],
    [3, 9, 0],
    [3, 15, 30],
  ];
  return plan.map(([days, hour, minute]) => {
    const d = new Date();
    d.setDate(d.getDate() + days);
    d.setHours(hour, minute, 0, 0);
    const label = d.toLocaleString("en-US", {
      weekday: "short",
      hour: "numeric",
      minute: "2-digit",
    });
    return { label, iso: d.toISOString() };
  });
}
