/* Front and side drawings of the ring at one scale, from the dimensions of
   the product model: 25 mm across, a 7 mm flat face, an 8 mm band. */

const RADIUS = 12.5;
const BORE = 8.7;
const marks = [35, 53, 71, 89, 107, 125];

const polar = (degrees: number, radius: number) => {
  const a = (degrees * Math.PI) / 180;
  return [radius * Math.sin(a), -radius * Math.cos(a)] as const;
};
const point = (degrees: number, radius: number) =>
  polar(degrees, radius)
    .map((value) => value.toFixed(3))
    .join(" ");

export function RingDrawing({
  copy,
}: {
  copy: { alt: string; front: string; side: string; width: string; touch: string; logo: string };
}) {
  // The flat logo face eases into the round band 38° either side of the top.
  const outline = `M-3.5 -12.3L3.5 -12.3L${point(38, RADIUS)}A${RADIUS} ${RADIUS} 0 1 1 ${point(-38, RADIUS)}Z`;
  const side = 23;
  return (
    <svg className="ring-drawing" viewBox="-17 -17.5 51 35" role="img" aria-label={copy.alt}>
      <g className="guide">
        <path d="M-15.5 0H15.5M0 -15.2V15.2" />
        <path d={`M${side} -15.2V15.2`} />
      </g>
      <g className="edge">
        <path d={outline} />
        <circle r="11.7" opacity=".45" />
        <circle r={BORE + 0.55} opacity=".45" />
        <circle r={BORE} />
        <path d={`M${side - 4} -12.3h.5v24.6h-.5zM${side + 3.5} -12.3h.5v24.6h-.5z`} />
        <path d={`M${side - 3.5} -12.3h7v24.8h-7z`} />
        <path d={`M${side - 3.5} -9.85h7`} opacity=".45" />
      </g>
      <g className="mark">
        {marks.map((degrees) => (
          <path key={degrees} d={`M${point(degrees, 11.95)}L${point(degrees, 13.3)}`} />
        ))}
        {marks.map((degrees) => {
          const y = polar(degrees, RADIUS)[1];
          return <path key={degrees} d={`M${side - 0.45} ${y.toFixed(2)}h.9`} />;
        })}
      </g>
      <g className="dimension">
        <path d={`M${side - 4} 13.4v2.3M${side + 4} 13.4v2.3M${side - 4} 14.8h8`} />
        <text x={side} y="17">
          {copy.width}
        </text>
      </g>
      <g className="note">
        <path d={`M${point(80, 13.6)}A13.6 13.6 0 0 0 ${point(35, 13.6)}M${point(80, 13.6)}A13.6 13.6 0 0 1 ${point(125, 13.6)}`} />
      </g>
    </svg>
  );
}
