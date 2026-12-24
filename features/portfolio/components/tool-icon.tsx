import { cn } from "@/lib/utils";

/** Dirender lewat <img> agar script di dalam SVG dari API tidak pernah dijalankan. */
export function ToolIcon({ svg, className }: { svg: string; className?: string }) {
  const source = /<svg[^>]*\sxmlns=/i.test(svg)
    ? svg
    : svg.replace(/<svg/i, '<svg xmlns="http://www.w3.org/2000/svg"');

  return (
    // eslint-disable-next-line @next/next/no-img-element -- data URI tidak perlu dioptimasi
    <img
      src={`data:image/svg+xml;utf8,${encodeURIComponent(source.trim())}`}
      alt=""
      width={20}
      height={20}
      className={cn("size-5 shrink-0 object-contain", className)}
    />
  );
}
