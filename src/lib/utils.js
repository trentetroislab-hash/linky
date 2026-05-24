export function formatDate(dateStr) {
  if (!dateStr) return ''
  const d = new Date(dateStr)
  return new Intl.DateTimeFormat('fr-FR', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(d)
}

export function formatDateShort(dateStr) {
  if (!dateStr) return ''
  const d = new Date(dateStr)
  return new Intl.DateTimeFormat('fr-FR', {
    day: 'numeric',
    month: 'short',
  }).format(d)
}

export function formatTime(dateStr) {
  if (!dateStr) return ''
  const d = new Date(dateStr)
  return new Intl.DateTimeFormat('fr-FR', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(d)
}

export function formatPrice(amount) {
  if (amount === 0) return 'Gratuit'
  return new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: 0,
  }).format(amount)
}

export function formatCurrency(amount) {
  return new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: 0,
  }).format(amount || 0)
}

export function timeAgo(dateStr) {
  const d = new Date(dateStr)
  const now = new Date()
  const diff = (now - d) / 1000
  if (diff < 60) return "À l'instant"
  if (diff < 3600) return `${Math.floor(diff / 60)}min`
  if (diff < 86400) return `${Math.floor(diff / 3600)}h`
  return `${Math.floor(diff / 86400)}j`
}

export function getReliabilityBadge(score) {
  if (score >= 70) return { label: 'Fiable', color: 'text-accent bg-accent/10 border-accent/30' }
  if (score < 40) return { label: 'No-show', color: 'text-red-400 bg-red-500/10 border-red-500/30' }
  return null
}

export function genQRCode() {
  return crypto.randomUUID()
}

export function slugify(text) {
  return text
    .toLowerCase()
    .replace(/[àáâãäå]/g, 'a')
    .replace(/[èéêë]/g, 'e')
    .replace(/[ìíîï]/g, 'i')
    .replace(/[òóôõö]/g, 'o')
    .replace(/[ùúûü]/g, 'u')
    .replace(/[^a-z0-9]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
}

export const GENRES = ['Afro', 'Amapiano', 'Rap', 'Drill', 'Shatta', 'Dancehall', 'Bouyon', 'RnB', 'House']
export const FORMATS = [
  { value: 'night', label: 'Night' },
  { value: 'day', label: 'Day' },
  { value: 'outside', label: 'Outside' },
  { value: 'afterwork', label: 'Afterwork' },
  { value: 'community', label: 'Community' },
  { value: 'party', label: 'Party' },
]
export const CITIES = ['Paris', 'Lyon', 'Marseille', 'Bordeaux', 'Toulouse', 'Nantes', 'Lille', 'International']
export const GUEST_TYPES = [
  { value: 'fille', label: 'Fille' },
  { value: 'gars', label: 'Gars' },
  { value: 'vip', label: 'VIP' },
  { value: 'table', label: 'Table' },
]
