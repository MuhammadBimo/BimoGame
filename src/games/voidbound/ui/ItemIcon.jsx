// Ikon equipment: SVG garis sederhana, satu bentuk khas per item (orisinal). Warna mengikuti currentColor.
const PATHS = {
  'void-ring': 'M12 8a7 7 0 1 0 0 14 7 7 0 0 0 0-14Zm0 3a4 4 0 1 1 0 8 4 4 0 0 1 0-8ZM12 2l3 4-3 3-3-3z',
  'phantom-boots': 'M7 3h6v9l6 3c1.5.8 2 2 2 4H4v-5l3-2zm-4 18h18M2 8h3M1 12h3',
  'abyss-pendant': 'M5 3c1 5 4 7 7 7s6-2 7-7M12 10l5 5-5 7-5-7zm0 3v6',
  'critical-core': 'M12 2l2.6 6.4L21 11l-6.4 2.6L12 20l-2.6-6.4L3 11l6.4-2.6zM18 17l1 2.4 2.4 1-2.4 1-1 2.4-1-2.4-2.4-1 2.4-1z',
  'soul-battery': 'M7 5h10v17H7zM10 2h4v3h-4zM13 8l-4 6h3l-1 5 4-7h-3z',
  'black-prism': 'M12 3l9 16H3zM12 3v16M3 19l9-6 9 6',
  'gravity-heart': 'M12 21S3 15 3 8.5A4.5 4.5 0 0 1 12 6a4.5 4.5 0 0 1 9 2.5C21 15 12 21 12 21zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
  'phantom-veil': 'M12 3c5 0 8 3 8 8v10l-3-2-2.5 2-2.5-2-2.5 2L7 19l-3 2V11c0-5 3-8 8-8zM9 11h.1M15 11h.1',
  'soul-eater': 'M3 9c2-5 16-5 18 0-1 8-6 12-9 12S4 17 3 9zM6 9l2 4 2-3 2 4 2-4 2 3 2-4',
  'abyssal-crown': 'M3 8l4.5 4L12 4l4.5 8L21 8l-2 11H5zM5 22h14',
  'cursed-mirror': 'M12 2a7 8 0 1 1 0 16 7 8 0 0 1 0-16zM12 18v4M8 22h8M9 6l3 5-2 2 3 3',
  'void-catalyst': 'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM12 2a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM4 16a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM20 16a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM12 6v3M6 17l3.5-3M18 17l-3.5-3',
}

export function ItemIcon({ id, className = '' }) {
  return (
    <svg className={`vb-icon ${className}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={PATHS[id]} />
    </svg>
  )
}
