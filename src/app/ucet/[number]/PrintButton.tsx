"use client";

export default function PrintButton() {
  return <button type="button" className="btn" onClick={() => window.print()}>Stáhnout / vytisknout PDF</button>;
}
