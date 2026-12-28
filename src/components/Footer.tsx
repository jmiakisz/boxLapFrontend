import { Link } from 'react-router-dom'

export default function Footer() {
  return (
    <footer className="bg-gray-950 border-t border-gray-800 px-6 py-5 flex justify-center gap-6 text-sm text-gray-400">
      <Link to="/privacy" className="hover:text-white transition-colors">Polityka prywatności</Link>
      <Link to="/contact" className="hover:text-white transition-colors">Kontakt</Link>
    </footer>
  )
}
