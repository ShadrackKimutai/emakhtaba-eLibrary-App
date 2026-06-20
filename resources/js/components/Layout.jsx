import Navbar from './Navbar';

export default function Layout({ children }) {
    return (
        <div className="min-h-screen flex flex-col">
            <Navbar />
            <main className="flex-1 max-w-6xl mx-auto w-full px-4 py-8">
                {children}
            </main>
            <footer className="text-center text-xs text-gray-400 py-4 border-t border-gray-100">
                © {new Date().getFullYear()} mkataba eLibrary
            </footer>
        </div>
    );
}
