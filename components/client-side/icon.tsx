import Image from "next/image";

/** Icon exported from Figma into /public/client-side/<name>.svg. Decorative by default. */
export function QIcon({
  name,
  size,
  width,
  height,
  alt = "",
  className,
}: {
  name: string;
  size?: number;
  width?: number;
  height?: number;
  alt?: string;
  className?: string;
}) {
  const w = width ?? size ?? 18;
  const h = height ?? size ?? 18;
  return (
    <Image
      src={`/client-side/${name}.svg`}
      width={w}
      height={h}
      alt={alt}
      aria-hidden={alt === "" ? true : undefined}
      unoptimized
      className={className}
      style={{ width: w, height: h }}
    />
  );
}
