import Image from "next/image";

export type AvatarSize = "xs" | "sm" | "md" | "lg" | "xl";

export function Avatar({
  src,
  alt,
  className = "avatar",
  size,
  ring = "none",
  online = false,
  onClick
}: {
  src: string;
  alt: string;
  className?: string;
  size?: AvatarSize;
  ring?: "none" | "story" | "seen";
  online?: boolean;
  onClick?: () => void;
}) {
  const img = (
    <Image
      className={`${className} ${size ? `ui-avatar--${size}` : ""}`.trim()}
      src={src}
      alt={alt}
      width={160}
      height={160}
      unoptimized
      onClick={onClick}
    />
  );

  if (ring === "none" && !online) {
    return img;
  }

  return (
    <span className={`ui-avatar-wrap ${ring !== "none" ? `ui-avatar-ring--${ring}` : ""}`.trim()}>
      {img}
      {online && <i className="ui-avatar-online" aria-label="Online" />}
    </span>
  );
}
