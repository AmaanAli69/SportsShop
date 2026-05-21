// Helper: generate a URL-friendly slug
function slugify(text) {
  return text.toString().toLowerCase().trim()
    .replace(/[\s_]+/g, '-')
    .replace(/[^a-z0-9-]/g, '')
    .replace(/-{2,}/g, '-');
}

const products = [
  // ─── CRICKET ───────────────────────────────────────────────────────────────
  {
    name: 'SS Ton Reserve Edition English Willow Cricket Bat',
    description:
      'Crafted from premium Grade-1 English Willow, this bat features an extra-thick edge (40mm), a high-curved spine, and a traditional short handle. Ideal for professional and club-level players who demand explosive power and precision. Comes with a full-grain leather grip and anti-scuff sheet.',
    category: 'Cricket',
    price: 189.99,
    countInStock: 15,
    image: 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=500&h=500&fit=crop&q=80',
    slug: slugify('SS Ton Reserve Edition English Willow Cricket Bat'),
    metaTitle: 'SS Ton Reserve Edition Cricket Bat — Grade-1 English Willow | SportsShop',
    metaDescription: 'Buy the SS Ton Reserve Edition English Willow Cricket Bat. Grade-1 willow, 40mm edges, high spine. Perfect for professional play. Free delivery on PKR 5000+.',
    metaKeywords: 'ss ton cricket bat, english willow bat, grade 1 willow, cricket bat pakistan, buy cricket bat online',
  },
  {
    name: 'SG Club Cricket Helmet with Steel Grill',
    description:
      'Meets BS7928 safety standards. Features an ABS hard outer shell, high-density foam inner lining, adjustable steel grill, and ventilated chin guard. Lightweight design ensures comfort during long innings. Fits youth and adult sizes.',
    category: 'Cricket',
    price: 64.99,
    countInStock: 20,
    image: 'https://images.unsplash.com/photo-1624880357913-a8539238245b?w=500&h=500&fit=crop&q=80',
    slug: slugify('SG Club Cricket Helmet with Steel Grill'),
    metaTitle: 'SG Club Cricket Helmet with Steel Grill — BS7928 Certified | SportsShop',
    metaDescription: 'SG Club Cricket Helmet with adjustable steel grill and BS7928 certification. ABS shell, foam lining, ventilated chin guard. Youth and adult sizes available.',
    metaKeywords: 'sg cricket helmet, cricket helmet pakistan, steel grill helmet, cricket safety gear, sg club helmet',
  },
  {
    name: 'Kookaburra Pro 150 Cricket Ball (Red)',
    description:
      'Official match-grade four-piece cricket ball with a premium alum-tanned leather outer, hand-stitched seam, and a high-quality cork centre. Approved for all competitive formats. Maintains shape and hardness throughout long innings.',
    category: 'Cricket',
    price: 24.99,
    countInStock: 60,
    image: 'https://images.unsplash.com/photo-1531415074968-036ba1b575da?w=500&h=500&fit=crop&q=80',
    slug: slugify('Kookaburra Pro 150 Cricket Ball Red'),
    metaTitle: 'Kookaburra Pro 150 Red Cricket Ball — Match Grade | SportsShop',
    metaDescription: 'Buy Kookaburra Pro 150 Red Cricket Ball. Match-grade, four-piece alum-tanned leather, hand-stitched seam. Approved for all competitive formats. Shop now.',
    metaKeywords: 'kookaburra cricket ball, red cricket ball, match ball, pro 150 kookaburra, cricket ball pakistan',
  },

  // ─── FOOTBALL ──────────────────────────────────────────────────────────────
  {
    name: 'Adidas Champions League Match Football',
    description:
      'Official UEFA Champions League match ball featuring Thermally Bonded panels for a seamless touch. 100% polyurethane outer, butyl bladder for optimal air retention. FIFA Quality Pro certified. Available in size 5.',
    category: 'Football',
    price: 49.99,
    countInStock: 40,
    image: 'https://images.unsplash.com/photo-1575361204480-aadea25e6e68?w=500&h=500&fit=crop&q=80',
    slug: slugify('Adidas Champions League Match Football'),
    metaTitle: 'Adidas Champions League Match Football — FIFA Quality Pro | SportsShop',
    metaDescription: 'Buy the official Adidas UEFA Champions League Match Football. FIFA Quality Pro certified, thermally bonded panels, size 5. Free delivery on PKR 5000+.',
    metaKeywords: 'adidas champions league ball, uefa match ball, fifa quality pro football, adidas football pakistan, match football size 5',
  },
  {
    name: 'Nike Mercurial Vapor 15 Elite Football Cleats',
    description:
      'Engineered for speed, these cleats feature a thin Flyknit upper that wraps the foot for a snug fit, Nike Air Zoom cushioning in the forefoot, and a low-profile stud configuration for explosive acceleration on firm ground.',
    category: 'Football',
    price: 219.99,
    countInStock: 18,
    image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=500&h=500&fit=crop&q=80',
    slug: slugify('Nike Mercurial Vapor 15 Elite Football Cleats'),
    metaTitle: 'Nike Mercurial Vapor 15 Elite Football Cleats — Speed Boots | SportsShop',
    metaDescription: 'Nike Mercurial Vapor 15 Elite cleats with Flyknit upper, Air Zoom cushioning and aggressive stud configuration. Built for explosive pace on firm ground.',
    metaKeywords: 'nike mercurial vapor 15, football cleats pakistan, speed football boots, nike flyknit cleats, nike football shoes',
  },
  {
    name: 'Reusch Attrakt Resist Goalkeeper Gloves',
    description:
      'Professional-grade goalkeeper gloves with Resist foam palm for outstanding grip in all weather conditions. Features a negative cut for a close fit, 4mm spine on backhand, and double wrist strap for secure closure.',
    category: 'Football',
    price: 59.99,
    countInStock: 25,
    image: 'https://images.unsplash.com/photo-1626248801379-51a0748a5f96?w=500&h=500&fit=crop&q=80',
    slug: slugify('Reusch Attrakt Resist Goalkeeper Gloves'),
    metaTitle: 'Reusch Attrakt Resist Goalkeeper Gloves — Professional Grade | SportsShop',
    metaDescription: 'Reusch Attrakt Resist GK Gloves with Resist foam palm, negative cut, 4mm spine backhand. Superior grip in all weather. Ideal for professional goalkeepers.',
    metaKeywords: 'reusch goalkeeper gloves, attrakt resist gloves, gk gloves pakistan, professional goalkeeper gloves, reusch gloves',
  },

  // ─── TENNIS ────────────────────────────────────────────────────────────────
  {
    name: 'Wilson Pro Staff RF97 Tennis Racket',
    description:
      "Roger Federer's signature racket. 97 sq. in. head size with Braided Graphite + Kevlar frame for unmatched control and precision. 16x19 string pattern amplifies spin. Strung weight 354g. Perfect for advanced baseline players.",
    category: 'Tennis',
    price: 249.99,
    countInStock: 10,
    image: 'https://images.unsplash.com/photo-1554068865-24cecd4e34b8?w=500&h=500&fit=crop&q=80',
    slug: slugify('Wilson Pro Staff RF97 Tennis Racket'),
    metaTitle: 'Wilson Pro Staff RF97 Tennis Racket — Roger Federer Signature | SportsShop',
    metaDescription: "Buy Wilson Pro Staff RF97, Roger Federer's signature racket. 97 sq. in., graphite+Kevlar frame, 16x19 pattern. Unmatched control for advanced players.",
    metaKeywords: 'wilson pro staff rf97, roger federer racket, wilson tennis racket, pro staff 97, tennis racket pakistan',
  },
  {
    name: 'Head Radical MP Tennis Racket',
    description:
      'Designed for intermediate to advanced players. 98 sq. in. head size, Graphene 360+ technology distributes weight optimally. 16x19 string pattern for a blend of power and spin. Unstrung weight 295g.',
    category: 'Tennis',
    price: 179.99,
    countInStock: 12,
    image: 'https://images.unsplash.com/photo-1544298621-35a764e29bf7?w=500&h=500&fit=crop&q=80',
    slug: slugify('Head Radical MP Tennis Racket'),
    metaTitle: 'Head Radical MP Tennis Racket — Graphene 360+ | SportsShop',
    metaDescription: 'Head Radical MP with Graphene 360+ technology. 98 sq. in., 16x19 string pattern, 295g. Perfect blend of power and spin for intermediate to advanced players.',
    metaKeywords: 'head radical mp, graphene 360 racket, head tennis racket, radical mp pakistan, buy tennis racket online',
  },
  {
    name: 'Penn Championship Extra-Duty Tennis Balls (Pack of 4)',
    description:
      'The #1 selling tennis ball in the USA. Interlocked Wool Fiber felt for consistent performance. Extra-duty felt ideal for hard courts. LongPlay felt technology extends life. Official ball of USTA leagues.',
    category: 'Tennis',
    price: 9.99,
    countInStock: 150,
    image: 'https://images.unsplash.com/photo-1622279457486-62dcc4a431d6?w=500&h=500&fit=crop&q=80',
    slug: slugify('Penn Championship Extra-Duty Tennis Balls Pack of 4'),
    metaTitle: 'Penn Championship Extra-Duty Tennis Balls (4 Pack) — USTA Official | SportsShop',
    metaDescription: 'Buy Penn Championship Extra-Duty Tennis Balls. #1 selling tennis ball in the USA. Wool fiber felt, USTA official. Pack of 4. Great for hard courts.',
    metaKeywords: 'penn tennis balls, championship tennis balls, extra duty tennis balls, usta tennis ball, buy tennis balls pakistan',
  },

  // ─── BASKETBALL ────────────────────────────────────────────────────────────
  {
    name: 'Spalding NBA Official Game Ball (Size 7)',
    description:
      'The official ball of the NBA for over 35 years. Full-grain Horween leather construction that breaks in and gets better with use. Cushion Core Technology for a consistent feel. For indoor use on hardwood courts.',
    category: 'Basketball',
    price: 169.99,
    countInStock: 22,
    image: 'https://images.unsplash.com/photo-1546519638-68e109498ffc?w=500&h=500&fit=crop&q=80',
    slug: slugify('Spalding NBA Official Game Ball Size 7'),
    metaTitle: 'Spalding NBA Official Game Basketball Size 7 — Horween Leather | SportsShop',
    metaDescription: 'Buy Spalding NBA Official Game Ball. Horween full-grain leather, Cushion Core Technology. The official NBA ball for 35+ years. Size 7, indoor use.',
    metaKeywords: 'spalding nba ball, official nba basketball, size 7 basketball, spalding horween leather, buy basketball pakistan',
  },
  {
    name: 'Nike LeBron NXXT Gen Basketball Shoes',
    description:
      "Built for LeBron's aggressive play style. NIKE AIR ZOOM TURBO units in forefoot for explosive push-off. Solid rubber outsole with multi-directional traction. High-top collar supports the ankle without restricting movement.",
    category: 'Basketball',
    price: 199.99,
    countInStock: 14,
    image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=500&h=500&fit=crop&q=80',
    slug: slugify('Nike LeBron NXXT Gen Basketball Shoes'),
    metaTitle: 'Nike LeBron NXXT Gen Basketball Shoes — Air Zoom Turbo | SportsShop',
    metaDescription: "Nike LeBron NXXT Gen basketball shoes with Air Zoom Turbo, multi-directional traction and high-top ankle support. Designed for explosive, aggressive play.",
    metaKeywords: 'nike lebron shoes, nxxt gen basketball shoes, lebron james shoes, nike air zoom basketball, buy basketball shoes pakistan',
  },

  // ─── BADMINTON ─────────────────────────────────────────────────────────────
  {
    name: 'Yonex Astrox 99 Game Badminton Racket',
    description:
      'Used by world champion Kento Momota. Rotational Generator System shifts the balance point for devastating smash power. Graphite-Tungsten frame, steep attack angle grommets, and 4U weight for lightning-fast response.',
    category: 'Badminton',
    price: 129.99,
    countInStock: 18,
    image: 'https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?w=500&h=500&fit=crop&q=80',
    slug: slugify('Yonex Astrox 99 Game Badminton Racket'),
    metaTitle: 'Yonex Astrox 99 Game Badminton Racket — Kento Momota | SportsShop',
    metaDescription: 'Buy Yonex Astrox 99 Game badminton racket. Rotational Generator System, graphite-tungsten frame, 4U weight. Used by world champion Kento Momota.',
    metaKeywords: 'yonex astrox 99, badminton racket pakistan, yonex badminton, astrox 99 game, buy badminton racket online',
  },
  {
    name: 'Victor Thruster K 9900 Badminton Racket',
    description:
      'High-modulus graphite and PYROFIL carbon frame. Head-heavy balance for powerful overhead strokes. Nano-Fortify TR frame technology resists deformation under stress. Suitable for aggressive smash specialists.',
    category: 'Badminton',
    price: 109.99,
    countInStock: 20,
    image: 'https://images.unsplash.com/photo-1599474924187-334a4ae5bd3c?w=500&h=500&fit=crop&q=80',
    slug: slugify('Victor Thruster K 9900 Badminton Racket'),
    metaTitle: 'Victor Thruster K 9900 Badminton Racket — PYROFIL Carbon | SportsShop',
    metaDescription: 'Buy Victor Thruster K 9900 badminton racket. PYROFIL carbon, head-heavy balance, Nano-Fortify TR technology. Perfect for aggressive smash-focused players.',
    metaKeywords: 'victor thruster k9900, victor badminton racket, pyrofil carbon racket, head heavy badminton, buy victor racket pakistan',
  },

  // ─── RUNNING ───────────────────────────────────────────────────────────────
  {
    name: 'ASICS Gel-Kayano 30 Running Shoes',
    description:
      'The gold standard in stability running shoes for over 30 years. FF BLAST+ ECO cushioning for a softer, lighter ride. PureGEL heel technology absorbs high-impact shock. Wide platform outsole for enhanced stability and motion control.',
    category: 'Running',
    price: 159.99,
    countInStock: 30,
    image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=500&h=500&fit=crop&q=80',
    slug: slugify('ASICS Gel-Kayano 30 Running Shoes'),
    metaTitle: 'ASICS Gel-Kayano 30 Running Shoes — Stability & Cushioning | SportsShop',
    metaDescription: 'Buy ASICS Gel-Kayano 30 running shoes. FF BLAST+ ECO cushioning, PureGEL heel, wide stability platform. The gold standard in stability running shoes for 30+ years.',
    metaKeywords: 'asics gel kayano 30, stability running shoes, asics running shoes pakistan, gel kayano shoes, buy running shoes online',
  },
  {
    name: 'Garmin Forerunner 265 GPS Running Watch',
    description:
      'AMOLED color display with training readiness, daily suggested workouts, and multi-band GPS. Monitors VO2 Max, recovery time, sleep, and stress. Up to 15 days battery in smartwatch mode. Water-rated to 5 ATM.',
    category: 'Running',
    price: 449.99,
    countInStock: 8,
    image: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=500&h=500&fit=crop&q=80',
    slug: slugify('Garmin Forerunner 265 GPS Running Watch'),
    metaTitle: 'Garmin Forerunner 265 GPS Running Watch — AMOLED Display | SportsShop',
    metaDescription: 'Buy Garmin Forerunner 265 GPS running watch. AMOLED display, multi-band GPS, VO2 Max, 15-day battery, 5 ATM water resistance. Advanced training metrics.',
    metaKeywords: 'garmin forerunner 265, gps running watch, garmin watch pakistan, forerunner 265 amoled, buy garmin watch online',
  },

  // ─── SWIMMING ──────────────────────────────────────────────────────────────
  {
    name: 'Speedo Fastskin Pure Focus Mirrored Swim Goggles',
    description:
      'Elite competition goggles with 180-degree panoramic mirrored lenses for bright conditions. Hydrodynamic seal reduces drag. 4-point adjustable strap and inner gasket for a leak-free fit. UV400 protection. Used by Olympic athletes.',
    category: 'Swimming',
    price: 49.99,
    countInStock: 35,
    image: 'https://images.unsplash.com/photo-1530549387789-4c1017266635?w=500&h=500&fit=crop&q=80',
    slug: slugify('Speedo Fastskin Pure Focus Mirrored Swim Goggles'),
    metaTitle: 'Speedo Fastskin Pure Focus Mirrored Goggles — Olympic Competition | SportsShop',
    metaDescription: 'Buy Speedo Fastskin Pure Focus Mirrored Swim Goggles. 180° panoramic lens, UV400, hydrodynamic seal. Used by Olympic athletes. Competition-grade swimming goggles.',
    metaKeywords: 'speedo fastskin goggles, mirrored swim goggles, competition swim goggles, speedo pure focus, buy swimming goggles pakistan',
  },
  {
    name: 'Arena Carbon Air2 Swimming Jammers',
    description:
      'FINA-approved performance jammer for competitive swimmers. Carbon nanofibre fabric reduces water absorption by 50%. Ultra-comfort waistband, flat seams, and 3D ergonomic panels for zero drag. Chlorine and UV resistant.',
    category: 'Swimming',
    price: 89.99,
    countInStock: 25,
    image: 'https://images.unsplash.com/photo-1560090995-01632a28895b?w=500&h=500&fit=crop&q=80',
    slug: slugify('Arena Carbon Air2 Swimming Jammers'),
    metaTitle: 'Arena Carbon Air2 Swimming Jammers — FINA Approved | SportsShop',
    metaDescription: 'Buy Arena Carbon Air2 Swimming Jammers. FINA approved, carbon nanofibre fabric, 50% less water absorption, 3D ergonomic panels. Elite competitive swimwear.',
    metaKeywords: 'arena carbon air2, swimming jammers, fina approved jammers, arena swimwear pakistan, competition swimming jammers',
  },

  // ─── GOLF ──────────────────────────────────────────────────────────────────
  {
    name: 'Callaway Rogue ST MAX Golf Driver',
    description:
      'Jailbreak AI Speed Frame connects crown and sole for increased ball speed at impact. Flash Face SS21 with Triaxial Carbon Crown for exceptional power and forgiveness. Adjustable loft sleeve 9 to 12 degrees. Includes head cover.',
    category: 'Golf',
    price: 499.99,
    countInStock: 6,
    image: 'https://images.unsplash.com/photo-1587174486073-ae5e5cff23aa?w=500&h=500&fit=crop&q=80',
    slug: slugify('Callaway Rogue ST MAX Golf Driver'),
    metaTitle: 'Callaway Rogue ST MAX Golf Driver — Jailbreak AI Speed Frame | SportsShop',
    metaDescription: 'Buy Callaway Rogue ST MAX Golf Driver. Jailbreak AI Speed Frame, Flash Face SS21, Triaxial Carbon Crown. Adjustable loft 9–12°. Maximum distance and forgiveness.',
    metaKeywords: 'callaway rogue st max, golf driver pakistan, callaway driver, rogue st max driver, buy golf driver online',
  },
];

module.exports = products;
