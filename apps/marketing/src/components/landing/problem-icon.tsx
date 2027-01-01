type ProblemIconProps = {
  problemId: string;
};

export function ProblemIcon({ problemId }: ProblemIconProps) {
  switch (problemId) {
    case "problem-offline":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
          <path d="M5 12.5a7 7 0 0 1 14 0" />
          <path d="M8.5 15a3.5 3.5 0 0 1 7 0" />
          <circle cx="12" cy="18" r="1" />
          <path d="m3 3 18 18" />
        </svg>
      );
    case "problem-evidence":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
          <rect x="3" y="5" width="18" height="14" rx="2" />
          <circle cx="12" cy="12" r="3" />
          <path d="M8 5V3h8v2" />
        </svg>
      );
    case "problem-hierarchy":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
          <rect x="3" y="3" width="7" height="7" rx="1" />
          <rect x="14" y="3" width="7" height="7" rx="1" />
          <rect x="8.5" y="14" width="7" height="7" rx="1" />
          <path d="M6.5 10v2.5H12" />
          <path d="M17.5 10v2.5H12" />
        </svg>
      );
    case "problem-roles":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
          <circle cx="9" cy="8" r="3" />
          <circle cx="16" cy="9" r="2.5" />
          <path d="M3 19c0-2.8 2.7-5 6-5s6 2.2 6 5" />
          <path d="M14 19c0-1.8 1.6-3.3 3.5-3.5" />
        </svg>
      );
    case "problem-visibility":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
          <path d="M4 19V5" />
          <path d="M4 19h16" />
          <path d="M8 15v4" />
          <path d="M12 11v8" />
          <path d="M16 7v12" />
        </svg>
      );
    case "problem-spares":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
          <path d="M3 7h18v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7z" />
          <path d="M3 7l2-3h14l2 3" />
          <path d="M10 12h4" />
        </svg>
      );
    default:
      return null;
  }
}
