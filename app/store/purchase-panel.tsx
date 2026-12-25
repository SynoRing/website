"use client";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ProductGallery } from "./product-gallery";
import { track } from "../analytics";
import { FinishOptions } from "../finish-picker";
import { studioShots } from "../product-visual";
import {
  preorderPrice,
  regularPrice,
  type Finish,
} from "./product";
import { useFinish } from "./use-finish";
import type { WaitlistCopy } from "../copy/site";
import type { StoreCopy } from "../copy/store";
import type { Lang } from "../i18n";
import { CloseIcon, MinusIcon, PlusIcon } from "../icons";
import { fill } from "../text";
import { WaitlistForm } from "../waitlist-form";

/** The store's copy in the page's language, passed from the server. */
export type PanelCopy = Pick<StoreCopy, "panel" | "review" | "gallery"> & {
  finishes: Record<Finish, string>;
  renderAlt: string;
  circuitAlt: string;
  waitlist: WaitlistCopy;
};

export function PurchasePanel({ lang, copy }: { lang: Lang; copy: PanelCopy }) {
  const text = copy.panel;
  const [finish, chooseFinish] = useFinish();
  const [quantity, setQuantity] = useState(1);
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  function close() {
    setOpen(false);
    requestAnimationFrame(() => trigger.current?.focus());
  }
  return (
    <section className="store-product" id="early-access">
      <ProductGallery finish={finish} copy={copy} />
      <div className="preorder-copy">
        <h1>Syno Ring R1</h1>
        <p>{text.text}</p>
        <div className="preorder-pricing">
          <strong>
            <span className="sr-only">{text.preorderPrice}</span>$99
          </strong>
          <del>
            <span className="sr-only">{text.regularPrice}</span>$129
          </del>
        </div>
        <p className="preorder-shipping">{text.shipping}</p>
        <FinishOptions
          name="finish"
          legend={text.finish}
          names={copy.finishes}
          finish={finish}
          choose={chooseFinish}
        />
        <div className="purchase-quantity">
          <span id="quantity-label">{text.quantity}</span>
          <div
            className="quantity-stepper"
            role="group"
            aria-labelledby="quantity-label"
          >
            <button
              aria-label={text.decrease}
              disabled={quantity === 1}
              onClick={() => setQuantity((value) => value - 1)}
            >
              <MinusIcon />
            </button>
            <output aria-live="polite" aria-label={text.quantity}>
              {quantity}
            </output>
            <button
              aria-label={text.increase}
              disabled={quantity === 99}
              onClick={() => setQuantity((value) => value + 1)}
            >
              <PlusIcon />
            </button>
          </div>
        </div>
        <button
          ref={trigger}
          className="button button-dark preorder-button"
          onClick={() => {
            setOpen(true);
            track("preorder_open", { finish, quantity });
          }}
        >
          {text.cta}
        </button>
        <p className="preorder-note">{text.note}</p>
      </div>
      {open &&
        createPortal(
          <PreorderReview
            lang={lang}
            copy={copy}
            finish={finish}
            quantity={quantity}
            onClose={close}
          />,
          document.body,
        )}
    </section>
  );
}

function PreorderReview({
  lang,
  copy,
  finish,
  quantity,
  onClose,
}: {
  lang: Lang;
  copy: PanelCopy;
  finish: Finish;
  quantity: number;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [sent, setSent] = useState(false);
  const text = copy.review;
  const name = copy.finishes[finish];
  const total = preorderPrice * quantity;
  useEffect(() => {
    const element = dialog.current;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    element?.showModal();
    return () => {
      element?.close();
      document.body.style.overflow = overflow;
    };
  }, []);
  return (
    <dialog
      ref={dialog}
      className="preorder-dialog"
      aria-labelledby="preorder-review-title"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          const bounds = event.currentTarget.getBoundingClientRect();
          if (
            event.clientX < bounds.left ||
            event.clientX > bounds.right ||
            event.clientY < bounds.top ||
            event.clientY > bounds.bottom
          )
            onClose();
        }
      }}
    >
      <div className="review-heading">
        <h2 id="preorder-review-title">{text.title}</h2>
        <button onClick={onClose} aria-label={text.close} autoFocus>
          <CloseIcon />
        </button>
      </div>
      <div className="review-product">
        <div>
          <img
            src={studioShots[finish].src}
            srcSet={studioShots[finish].srcSet}
            sizes="220px"
            alt=""
          />
        </div>
        <div>
          <h3>Syno Ring R1</h3>
          <p>{fill(text.line, { finish: name, quantity })}</p>
          <span>{fill(text.each, { price: preorderPrice })}</span>
        </div>
      </div>
      <dl className="review-totals">
        <div>
          <dt>{text.regularSubtotal}</dt>
          <dd>
            <del>${regularPrice * quantity} USD</del>
          </dd>
        </div>
        <div>
          <dt>{text.savings}</dt>
          <dd>−${(regularPrice - preorderPrice) * quantity} USD</dd>
        </div>
        <div>
          <dt>{text.subtotal}</dt>
          <dd>${total} USD</dd>
        </div>
      </dl>
      <p className="review-explainer">{text.explainer}</p>
      <WaitlistForm
        lang={lang}
        copy={copy.waitlist}
        layout="stacked"
        submitLabel={text.submit}
        details={{ source: "preorder", finish, quantity }}
        onDone={() => setSent(true)}
        done={(email) => (
          <>
            <strong>{text.doneTitle}</strong>{" "}
            {fill(text.doneText, { email, finish: name })}
          </>
        )}
      />
      <button className="review-back" onClick={onClose}>
        {sent ? text.closeDone : text.back}
      </button>
    </dialog>
  );
}
