import {
  Activity,
  Bone,
  Brain,
  Droplets,
  Dumbbell,
  HeartPulse,
  ShieldPlus,
  Sparkles,
  UserRound,
  Utensils,
  Wind,
} from 'lucide-vue-next'

/**
 * Canonical definitions for all 11 major human anatomy systems.
 * Uses stable keys independent of translated display names.
 * `dbSlug` preserves compatibility with existing backend seed records.
 */
export const ANATOMY_SYSTEMS = [
  {
    key: 'skeletal',
    dbSlug: 'skeletal',
    color: 'var(--sys-skeletal)',
    softColor: 'var(--sys-skeletal-soft)',
    icon: Bone,
    names: { en: 'Skeletal', km: 'ប្រព័ន្ធគ្រោងឆ្អឹង', fr: 'Squelettique' },
  },
  {
    key: 'muscular',
    dbSlug: 'muscular',
    color: 'var(--sys-muscular)',
    softColor: 'var(--sys-muscular-soft)',
    icon: Dumbbell,
    names: { en: 'Muscular', km: 'ប្រព័ន្ធសាច់ដុំ', fr: 'Musculaire' },
  },
  {
    key: 'nervous',
    dbSlug: 'nervous',
    color: 'var(--sys-nervous)',
    softColor: 'var(--sys-nervous-soft)',
    icon: Brain,
    names: { en: 'Nervous', km: 'ប្រព័ន្ធប្រសាទ', fr: 'Nerveux' },
  },
  {
    key: 'cardiovascular',
    dbSlug: 'circulatory',
    color: 'var(--sys-cardiovascular)',
    softColor: 'var(--sys-cardiovascular-soft)',
    icon: HeartPulse,
    names: { en: 'Cardiovascular', km: 'ប្រព័ន្ធសរសៃឈាមបេះដូង', fr: 'Cardiovasculaire' },
  },
  {
    key: 'lymphatic',
    dbSlug: 'lymphatic',
    color: 'var(--sys-lymphatic)',
    softColor: 'var(--sys-lymphatic-soft)',
    icon: ShieldPlus,
    names: { en: 'Lymphatic & Immune', km: 'ប្រព័ន្ធទឹករងៃ', fr: 'Lymphatique' },
  },
  {
    key: 'respiratory',
    dbSlug: 'respiratory',
    color: 'var(--sys-respiratory)',
    softColor: 'var(--sys-respiratory-soft)',
    icon: Wind,
    names: { en: 'Respiratory', km: 'ប្រព័ន្ធដង្ហើម', fr: 'Respiratoire' },
  },
  {
    key: 'digestive',
    dbSlug: 'digestive',
    color: 'var(--sys-digestive)',
    softColor: 'var(--sys-digestive-soft)',
    icon: Utensils,
    names: { en: 'Digestive', km: 'ប្រព័ន្ធរំលាយអាហារ', fr: 'Digestif' },
  },
  {
    key: 'urinary',
    dbSlug: 'urinary',
    color: 'var(--sys-urinary)',
    softColor: 'var(--sys-urinary-soft)',
    icon: Droplets,
    names: { en: 'Urinary', km: 'ប្រព័ន្ធទឹកនោម', fr: 'Urinaire' },
  },
  {
    key: 'reproductive',
    dbSlug: 'reproductive',
    color: 'var(--sys-reproductive)',
    softColor: 'var(--sys-reproductive-soft)',
    icon: Sparkles,
    names: { en: 'Reproductive', km: 'ប្រព័ន្ធបន្តពូជ', fr: 'Reproducteur' },
  },
  {
    key: 'endocrine',
    dbSlug: 'endocrine',
    color: 'var(--sys-endocrine)',
    softColor: 'var(--sys-endocrine-soft)',
    icon: Activity,
    names: { en: 'Endocrine', km: 'ប្រព័ន្ធអង់ដូគ្រីន', fr: 'Endocrinien' },
  },
  {
    key: 'integumentary',
    dbSlug: 'integumentary',
    color: 'var(--sys-integumentary)',
    softColor: 'var(--sys-integumentary-soft)',
    icon: UserRound,
    names: { en: 'Integumentary', km: 'ប្រព័ន្ធស្បែក', fr: 'Tégumentaire' },
  },
]

export const ANATOMY_REGIONS = [
  { key: 'head-neck', names: { en: 'Head & Neck', km: 'ក្បាល និងក', fr: 'Tête et cou' } },
  { key: 'brain-nervous', names: { en: 'Brain & Nervous', km: 'ខួរក្បាល និងប្រសាទ', fr: 'Cerveau et nerfs' } },
  { key: 'thorax', names: { en: 'Thorax', km: 'ទ្រូង', fr: 'Thorax' } },
  { key: 'abdomen', names: { en: 'Abdomen', km: 'ពោះ', fr: 'Abdomen' } },
  { key: 'pelvis', names: { en: 'Pelvis', km: 'អាងត្រគាក', fr: 'Bassin' } },
  { key: 'back', names: { en: 'Back', km: 'ខ្នង', fr: 'Dos' } },
  { key: 'upper-limbs', names: { en: 'Upper Limbs', km: 'អវយវៈលើ', fr: 'Membres supérieurs' } },
  { key: 'lower-limbs', names: { en: 'Lower Limbs', km: 'អវយវៈក្រោម', fr: 'Membres inférieurs' } },
]

export function getSystemMeta(keyOrSlug) {
  return ANATOMY_SYSTEMS.find((item) => item.key === keyOrSlug || item.dbSlug === keyOrSlug) ?? null
}

export function getSystemLabel(keyOrSlug, locale = 'en') {
  const system = getSystemMeta(keyOrSlug)
  if (!system) return keyOrSlug
  return system.names[locale] ?? system.names.en
}
