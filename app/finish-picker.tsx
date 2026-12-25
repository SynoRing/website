"use client";

import { finishes, type Finish } from "./store/product";

/** The four finishes as named swatches, on the home page and in the store. */
export function FinishOptions({
  name,
  legend,
  names,
  finish,
  choose,
}: {
  name: string;
  legend: string;
  names: Record<Finish, string>;
  finish: Finish;
  choose: (finish: Finish) => void;
}) {
  return (
    <fieldset className="finish-options">
      <legend className="sr-only">{legend}</legend>
      {finishes.map((item) => (
        <label key={item.id}>
          <input
            type="radio"
            name={name}
            value={item.id}
            checked={finish === item.id}
            onChange={() => choose(item.id)}
          />
          <span className="finish-swatch" style={{ background: item.swatch }} />
          <span>{names[item.id]}</span>
        </label>
      ))}
    </fieldset>
  );
}
