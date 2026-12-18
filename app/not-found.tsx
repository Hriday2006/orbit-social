import { ArrowLeft, Compass } from "lucide-react";
import Link from "next/link";

export default function NotFound() {
  return (
    <main className="auth-page">
      <div className="auth-card not-found-card">
        <div className="auth-brand">
          <span className="brand-mark"><span /></span>
          <span>orbit<span className="brand-period">.</span></span>
        </div>
        <span className="auth-eyebrow">404 · PAGE NOT FOUND</span>
        <h1>This corner of Orbit doesn’t exist.</h1>
        <p className="auth-description">
          The link may have moved, or the page might no longer be available.
        </p>
        <div className="not-found-actions">
          <Link className="primary-button" href="/">
            <ArrowLeft size={15} /> Back to Home
          </Link>
          <Link className="outline-button" href="/search">
            <Compass size={15} /> Search Orbit
          </Link>
        </div>
      </div>
    </main>
  );
}
