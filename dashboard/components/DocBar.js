// Close / Print buttons pinned to the top-left of every document pop-up, so they never scroll away.
export const DocBar = ({ onClose, onPdf, pdfLabel = 'Save as PDF' }) => (
  <div className="docbar noprint">
    <button className="b o" onClick={onClose}>
      ✕ Close
    </button>
    <button className="b" onClick={() => window.print()}>
      Print
    </button>
    {onPdf && (
      <button className="b o" onClick={onPdf}>
        {pdfLabel}
      </button>
    )}
    <span className="note">To save as PDF choose “Save as PDF” as the printer.</span>
  </div>
);
