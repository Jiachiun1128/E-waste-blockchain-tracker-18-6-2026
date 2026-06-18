import React from "react";
import { Loader2 } from "lucide-react";

/**
 * Renders an accessible loading spinner.
 *
 * @param {object} props Component properties.
 * @param {string} props.label Loading label.
 * @returns {JSX.Element} Loading indicator.
 */
function LoadingSpinner({ label = "Loading" }) {
  return (
    <div className="loading-spinner" role="status" aria-live="polite">
      <Loader2 size={24} className="spin-icon" />
      <span>{label}</span>
    </div>
  );
}

export default LoadingSpinner;