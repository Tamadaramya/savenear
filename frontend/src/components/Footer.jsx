import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="border-t border-gray-200 bg-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-6 text-sm text-gray-500 md:flex-row md:items-center md:justify-between">
        <p><span className="font-semibold text-brand-700">SaveNear</span> - helping neighbourhoods waste less food.</p>
        <nav className="flex gap-4">
          <Link to="/" className="hover:text-brand-700">Home</Link>
          <Link to="/shops" className="hover:text-brand-700">Shops</Link>
          <Link to="/register/shopkeeper" className="hover:text-brand-700">Sell on SaveNear</Link>
        </nav>
        <p className="text-xs">&copy; {new Date().getFullYear()} SaveNear</p>
      </div>
    </footer>
  );
}
