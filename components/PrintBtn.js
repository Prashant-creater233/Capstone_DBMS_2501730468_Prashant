'use client';
export default function PrintBtn() { return <button className="noprint" onClick={() => window.print()}>Print or save as PDF</button>; }
