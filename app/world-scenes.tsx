export type WorldSceneId = "music" | "reading" | "navigation";

/* What the wearer sees behind the display: three places at the end of the
   day, out of focus because the eye rests on the text in front. */
const views: Record<WorldSceneId, string> = {
  music: "/images/night-street.webp",
  reading: "/images/dusk-park.webp",
  navigation: "/images/blue-riverside.webp",
};

/** The world seen through the glasses. Only the listed scenes are loaded. */
export function WorldScene({
  active,
  scenes = [active],
  className = "",
}: {
  active: WorldSceneId;
  scenes?: WorldSceneId[];
  className?: string;
}) {
  return (
    <div className={`world-scenes ${className}`} aria-hidden="true">
      {scenes.map((scene) => (
        <img
          key={scene}
          className={`world-scene${scene === active ? " is-active" : ""}`}
          src={views[scene]}
          width="2000"
          height="1200"
          decoding="async"
          alt=""
        />
      ))}
      <div className="world-tint" />
    </div>
  );
}
