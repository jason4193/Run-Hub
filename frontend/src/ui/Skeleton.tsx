export interface SkeletonProps {
  /** "list" for Runs, "cards" for every other view. */
  shape: "cards" | "list";
}

/** Blocks in the shape of the view's cards while the Snapshot loads. Never a "Loading…" line. */
export default function Skeleton({ shape }: SkeletonProps) {
  const blocks =
    shape === "list"
      ? ["row", "row", "row", "row", "row", "row"]
      : ["card", "row", "row"];
  return (
    <div className="skeleton" role="status" aria-label="Loading the runs">
      {blocks.map((b, i) => (
        <div key={i} className={`skeleton__block skeleton__block--${b}`} />
      ))}
    </div>
  );
}
