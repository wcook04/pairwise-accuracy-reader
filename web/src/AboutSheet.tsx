// What the site is and what stands behind it. Opened from the More menu.
import { useEffect, useRef } from "react";
import { stayInside } from "./keys";
import { useLayer } from "./way/layers";
import { HOME, PAPER, REPO } from "./words";

export function AboutSheet({ onClose }: { onClose(): void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => dialog.current?.showModal(), []);
  useLayer(true, onClose, { modal: true });
  return (
    <dialog ref={dialog} className="sheet about" onClose={onClose} onClick={(e) => e.target === dialog.current && onClose()} onKeyDown={(e) => stayInside(e, dialog.current)} aria-labelledby="about-title">
      <div className="sheet__top">
        <h2 id="about-title" className="sheet__title">About this site</h2>
        <button type="button" className="control sheet__close" onClick={onClose}>Close</button>
      </div>
      <p>This site is a reader for “{PAPER}”, a paper by Will Cook from December 2026. The text is the paper’s. Its figures are redrawn so that you can work through every prompt, group of heads and bet.</p>
      <p>The page has the scores that the two models gave to all sixteen answers. It works out each number on a figure from those scores while you use it, and a test compares the results with the tables in the paper.</p>
      <p>AI tools assisted with the study and the paper. Claude wrote this site’s code, the explanations of its figures and the notes beside the text. The paper hasn’t been peer reviewed.</p>
      <p>A later study by Will Cook tests whether language models tell a customer that an item on their list is sponsored: <a href="https://wcook04.github.io/sponsorship-labels/">Claude Haiku 5.5 Notices That an Item Is Sponsored and Often Does Not Tell the Customer</a>.</p>
      <p className="about__links"><a href={`${REPO}/blob/v1.11.1/paper/report.pdf`}>The paper as a PDF</a> <a href={`${REPO}/blob/v1.11.1/paper/supplement.pdf`}>The supplement</a> <a href={REPO}>Data and code</a> <a href={HOME}>Will Cook’s other projects</a></p>
    </dialog>
  );
}
