export default function Logo({ className = '', height = 48 }) {
    return (
        <img
            src="/logo.png"
            alt="emakhtaba"
            style={{ height: `${height}px`, width: 'auto', display: 'block' }}
            className={className}
        />
    );
}
