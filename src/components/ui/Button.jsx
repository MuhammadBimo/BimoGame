import { motion } from 'motion/react'

const variants = {
  sakura: 'bg-sakura-300',
  peri: 'bg-peri-300',
  matcha: 'bg-matcha-300',
  cream: 'bg-cream-50',
}

const sizes = {
  sm: 'min-h-10 px-4 text-sm gap-1.5',
  md: 'min-h-12 px-6 text-base gap-2',
  lg: 'min-h-16 px-8 text-lg gap-3',
}

const spring = { type: 'spring', stiffness: 520, damping: 14, mass: 0.7 }

export function Button({
  variant = 'sakura',
  size = 'md',
  icon: Icon,
  className = '',
  children,
  disabled,
  ...props
}) {
  return (
    <motion.button
      type="button"
      disabled={disabled}
      whileHover={disabled ? undefined : { y: -3, scale: 1.02 }}
      whileTap={disabled ? undefined : { y: 3, scaleX: 1.06, scaleY: 0.9 }}
      transition={spring}
      className={`relative inline-flex cursor-pointer select-none items-center justify-center rounded-full border-[3px] border-plum-800 font-display text-plum-900 shadow-lip active:shadow-lip-sm disabled:cursor-not-allowed disabled:opacity-55 ${variants[variant]} ${sizes[size]} ${className}`}
      {...props}
    >
      {/* kilap jelly */}
      <span aria-hidden="true" className="pointer-events-none absolute inset-x-5 top-1 h-[28%] rounded-full bg-white/55" />
      {Icon && <Icon aria-hidden="true" className="relative size-5 shrink-0" strokeWidth={2.75} />}
      <span className="relative">{children}</span>
    </motion.button>
  )
}
