/** Soft gradient orbs — Hormn-style calm backdrop, non-interactive. */
export function AppBackdrop() {
  return (
    <div aria-hidden className="sn-backdrop pointer-events-none fixed inset-0 -z-10">
      <div className="sn-backdrop-orb sn-backdrop-orb-a" />
      <div className="sn-backdrop-orb sn-backdrop-orb-b" />
    </div>
  )
}