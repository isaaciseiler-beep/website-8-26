export default function RouteLoader({ overlay = false }: { overlay?: boolean }) {
  return <div className={`screen-loader${overlay ? ' screen-loader--overlay' : ''}`} role="status" aria-label="Loading" aria-busy="true">
    <span className="sr-only">Loading</span>
  </div>;
}
