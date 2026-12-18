export function Skeleton({
  width,
  height,
  rounded = "md",
  className = ""
}: {
  width?: string | number;
  height?: string | number;
  rounded?: "sm" | "md" | "lg" | "full";
  className?: string;
}) {
  return (
    <span
      aria-hidden="true"
      className={`ui-skeleton ui-skeleton--${rounded} ${className}`.trim()}
      style={{ width, height }}
    />
  );
}
