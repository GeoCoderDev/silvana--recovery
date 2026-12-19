/** Fondo vino con aura cálida y una viñeta suave. Sin elementos animados. */
export function Backdrop() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-0 overflow-hidden bg-aura">
      <div className="absolute inset-0 bg-[radial-gradient(transparent_55%,rgba(0,0,0,0.55))]" />
    </div>
  );
}
