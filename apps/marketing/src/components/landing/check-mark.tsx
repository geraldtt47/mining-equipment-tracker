type CheckMarkProps = {
  size?: "sm" | "lg";
};

export function CheckMark({ size = "sm" }: CheckMarkProps) {
  const sizeClassName =
    size === "lg" ? "landing-check-mark landing-check-mark-lg" : "landing-check-mark";

  return (
    <span className={sizeClassName} aria-hidden="true">
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M5 12l5 5L20 7" />
      </svg>
    </span>
  );
}
