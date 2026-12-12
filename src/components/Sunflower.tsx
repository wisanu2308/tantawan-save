export function Sunflower({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 120" aria-hidden="true" className={className}>
      <path d="M60 78 C58 92 60 104 61 118" stroke="#7fb55a" strokeWidth="5" fill="none" strokeLinecap="round" />
      <path d="M60 100 C44 92 34 96 28 104 C40 110 52 108 60 100Z" fill="#9ccc6f" />
      <path d="M61 92 C76 82 88 86 94 94 C82 101 70 100 61 92Z" fill="#8cc061" />
      {Array.from({ length: 12 }, (_, k) => (
        <ellipse key={k} cx="60" cy="22" rx="9" ry="19" fill={k % 2 ? '#ffcf33' : '#ffdd66'} transform={`rotate(${k * 30} 60 50)`} />
      ))}
      <circle cx="60" cy="50" r="20" fill="#8a5a1c" />
      <circle cx="60" cy="50" r="15" fill="#6e4512" />
      <text x="60" y="57" fontSize="19" textAnchor="middle" fill="#ffe7a3" fontFamily="sans-serif" fontWeight="700">
        ฿
      </text>
    </svg>
  )
}
