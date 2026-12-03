const variants = {
  sakura: 'bg-sakura-300',
  peri: 'bg-peri-300',
  matcha: 'bg-matcha-300',
  cream: 'bg-cream-50',
}

const sizes = {
  sm: 'min-h-11 px-4 text-sm',
  md: 'min-h-12 px-6 text-base',
  lg: 'min-h-16 px-8 text-lg',
}

// `as={Link}` bila tombolnya sebenarnya navigasi.
export function Button({ as: Element = 'button', variant = 'sakura', size = 'md', icon: Icon, className = '', children, ...props }) {
  return (
    <Element
      type={Element === 'button' ? 'button' : undefined}
      className={`jelly ${variants[variant]} ${sizes[size]} ${className}`}
      {...props}
    >
      {Icon && <Icon aria-hidden="true" className="size-5 shrink-0" strokeWidth={2.75} />}
      <span>{children}</span>
    </Element>
  )
}
