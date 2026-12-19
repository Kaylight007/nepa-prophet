import { useEffect } from 'react';
import { Link } from 'react-router-dom';

export default function NotFound() {
  useEffect(() => { document.title = 'Page not found · NEPA Prophet'; }, []);
  return (
    <div className="card p-6">
      <p className="kicker">Page not found</p>
      <h1 className="mt-1 text-[22px] font-semibold text-ink">This page no dey.</h1>
      <p className="mt-1 text-[15px] text-ink-2">The link may be old. The live board has every area.</p>
      <Link to="/" className="btn btn-primary mt-4">Back to the board</Link>
    </div>
  );
}
