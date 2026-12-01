// CookieConsent.tsx — browser-storage notice
// The application does not load third-party advertising or analytics scripts.
// This notice explains the storage that is actually used (session and UI
// preferences) and links to the Privacy Policy. It is not a consent gate for
// processing that does not occur.
import { useState, useEffect } from "react";
import { Cookie } from "lucide-react";
import { Link } from "react-router-dom";

export default function CookieConsent() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    const acknowledged = localStorage.getItem("cookie-consent");
    if (!acknowledged) {
      // Delay showing to not interrupt initial page load
      const timer = setTimeout(() => setShow(true), 1500);
      return () => clearTimeout(timer);
    }
  }, []);

  const acknowledge = () => {
    localStorage.setItem("cookie-consent", "acknowledged");
    setShow(false);
  };

  if (!show) return null;

  return (
    <div
      className="fixed bottom-0 left-0 right-0 z-50 p-4 bg-gray-900/95 backdrop-blur-sm border-t border-gray-700 shadow-lg animate-slide-up"
      role="region"
      aria-label="Browser storage notice"
    >
      <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <Cookie className="w-6 h-6 text-yellow-400 flex-shrink-0 mt-0.5" aria-hidden="true" />
          <div className="text-sm text-gray-300">
            <p>
              DinoProject stores a small amount of information in your browser to keep you signed
              in and remember your preferences. We do not use advertising or third-party analytics
              cookies.{" "}
              <Link to="/privacy" className="text-green-400 hover:underline">
                Privacy Policy
              </Link>
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3 flex-shrink-0">
          <Link
            to="/privacy-dashboard"
            className="px-4 py-2 text-sm text-gray-400 hover:text-white transition-colors"
          >
            Privacy settings
          </Link>
          <button
            onClick={acknowledge}
            className="px-5 py-2 bg-green-600 hover:bg-green-700 text-white text-sm font-medium rounded-lg transition-colors"
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  );
}
