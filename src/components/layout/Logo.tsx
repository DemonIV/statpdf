import { SITE_NAME } from "@/lib/site";

/** A sheet of paper with a density curve on it: both meanings of "PDF". */
export function LogoMark({ size = 28 }: { size?: number }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 32 32"
      width={size}
      height={size}
      aria-hidden="true"
      focusable="false"
    >
      <path d="M7 2.5h12.5L26 9v20.5H7z" fill="var(--surface)" stroke="var(--ink)" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M19.5 2.5V9H26" fill="none" stroke="var(--ink)" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M10 24.5c3 0 3.6-10 6.5-10s3.5 10 6.5 10z" fill="var(--mark)" />
      <path
        d="M10 24.5c3 0 3.6-10 6.5-10s3.5 10 6.5 10"
        fill="none"
        stroke="var(--cobalt)"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function Logo() {
  return (
    <span className="inline-flex items-center gap-2">
      <LogoMark />
      <span className="font-serif text-[1.35rem] font-semibold leading-none tracking-tight">
        {SITE_NAME}
      </span>
    </span>
  );
}
