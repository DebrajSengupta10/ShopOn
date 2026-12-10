const prisma = require('../src/config/prisma');

async function seedRelatableProducts() {
  console.log('--- Starting Relatable Products Seeder ---');

  // 1. Ensure Global Categories exist
  const categoryDefs = [
    { name: 'Electronics', slug: 'electronics', desc: 'Cutting-edge gadgets, laptops, smartphones & consumer electronics' },
    { name: 'Audio & Headphones', slug: 'audio', desc: 'Hi-fi sound, noise-canceling headphones & speakers' },
    { name: 'Fashion & Apparel', slug: 'fashion', desc: 'Trendsetting contemporary fashion, streetwear & formal attire' },
    { name: 'Men\'s Collection', slug: 'mens-collection', desc: 'Premium men\'s apparel, denim, hoodies & accessories' },
    { name: 'Footwear & Sneakers', slug: 'footwear', desc: 'Athletic runners, street sneakers, casual loafers & boots' },
    { name: 'Art & Handicrafts', slug: 'art-handicrafts', desc: 'Handcrafted pottery, painting supplies, decor & artisanal gifts' },
    { name: 'Smart Gadgets & Tech', slug: 'smart-gadgets', desc: 'Drones, wearable tech, smart ambient lighting & IoT devices' }
  ];

  const categoryMap = {};
  for (const c of categoryDefs) {
    let cat = await prisma.category.findFirst({ where: { slug: c.slug } });
    if (!cat) {
      cat = await prisma.category.create({
        data: {
          name: c.name,
          slug: c.slug,
          description: c.desc,
          isGlobal: true,
          isActive: true
        }
      });
      console.log(`Created Category: ${cat.name}`);
    }
    categoryMap[c.slug] = cat.id;
  }

  // 2. Activate & update all shops
  const allShops = await prisma.shop.findMany();
  for (const s of allShops) {
    let updatedLogo = s.logo;
    let updatedBanner = s.banner;
    let updatedDesc = s.description;

    if (s.slug === 'urban-kicks' || s.name.includes('Kicks')) {
      updatedLogo = 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=400';
      updatedBanner = 'https://images.unsplash.com/photo-1556906781-9a412961c28c?w=1200';
      updatedDesc = 'Premium streetwear kicks, performance athletic runners, retro basketball high-tops, and bespoke footwear.';
    } else if (s.slug === 'zenith-gadgets' || s.name.includes('Zenith')) {
      updatedLogo = 'https://images.unsplash.com/photo-1518770660439-4636190af475?w=400';
      updatedBanner = 'https://images.unsplash.com/photo-1508739773434-c26b3d09e071?w=1200';
      updatedDesc = 'Futuristic consumer gadgets, next-gen 4K camera drones, VR immersive systems, and smart home essentials.';
    } else if (s.name.includes('Art') || s.slug.includes('art')) {
      updatedLogo = 'https://images.unsplash.com/photo-1513364776144-60967b0f800f?w=400';
      updatedBanner = 'https://images.unsplash.com/photo-1460661419200-fd435f307994?w=1200';
      updatedDesc = 'Handcrafted ceramics, authentic artisanal handicrafts, bohemian home decor, and fine artist supplies.';
    }

    await prisma.shop.update({
      where: { id: s.id },
      data: {
        status: 'active',
        isVisible: true,
        logo: updatedLogo,
        banner: updatedBanner,
        description: updatedDesc || s.description
      }
    });
  }
  console.log('All shops verified and set to active status.');

  // Helper function to create product if slug does not already exist
  const createProductIfNotExists = async (shopId, pData, catSlugs = []) => {
    const existing = await prisma.product.findUnique({ where: { slug: pData.slug } });
    if (existing) {
      console.log(`Product already exists: ${pData.name}`);
      return existing;
    }

    const { variants, ...baseProduct } = pData;

    const prod = await prisma.product.create({
      data: {
        ...baseProduct,
        shopId,
        isActive: true
      }
    });

    // Link categories
    for (const slug of catSlugs) {
      const catId = categoryMap[slug];
      if (catId) {
        await prisma.productCategory.create({
          data: { productId: prod.id, categoryId: catId }
        }).catch(() => {});
      }
    }

    // Link variants if any
    if (variants && variants.length > 0) {
      for (const v of variants) {
        await prisma.productVariant.create({
          data: {
            ...v,
            productId: prod.id
          }
        });
      }
    }

    console.log(`+ Added Product: "${pData.name}" for shop ${shopId}`);
    return prod;
  };

  // -------------------------------------------------------------
  // STORE 1: TechGalaxy Electronics
  // -------------------------------------------------------------
  const techShop = await prisma.shop.findFirst({ where: { slug: 'techgalaxy' } });
  if (techShop) {
    const techProducts = [
      {
        name: 'QuantumBook Pro 16 M3 Ultra Laptop',
        slug: 'quantumbook-pro-16-m3-ultra',
        description: 'Engineered for extreme performance with a 16.2-inch Liquid Retina XDR display, 36GB unified memory, 1TB blazing-fast NVMe SSD, and 22-hour battery life.',
        brand: 'TechGalaxy Apex',
        sku: 'TG-LAPTOP-M3',
        basePrice: 149999,
        discountPrice: 139999,
        images: [
          'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=800',
          'https://images.unsplash.com/photo-1611186871348-b1ce696e52c9?w=800'
        ],
        tags: ['laptop', 'ultrabook', 'm3', 'creative', 'workstation'],
        totalStock: 15,
        rating: 4.9,
        reviewCount: 24,
        isFeatured: true,
        hasVariants: true,
        attributes: [{ name: 'Color', values: ['Space Gray', 'Silver'] }],
        variants: [
          {
            sku: 'TG-LAPTOP-M3-GRAY',
            attributeValues: [{ name: 'Color', value: 'Space Gray' }],
            price: 149999,
            discountPrice: 139999,
            stock: 8,
            image: 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=800'
          },
          {
            sku: 'TG-LAPTOP-M3-SLV',
            attributeValues: [{ name: 'Color', value: 'Silver' }],
            price: 149999,
            discountPrice: 139999,
            stock: 7,
            image: 'https://images.unsplash.com/photo-1611186871348-b1ce696e52c9?w=800'
          }
        ]
      },
      {
        name: 'AuraPulse Smartwatch Series 7 with ECG',
        slug: 'aurapulse-smartwatch-series-7-ecg',
        description: 'Always-On Retina AMOLED display, optical cardiac monitoring, blood oxygen SpO2 tracker, dual GPS, and 50m water resistance.',
        brand: 'TechGalaxy Apex',
        sku: 'TG-WATCH-S7',
        basePrice: 14999,
        discountPrice: 11999,
        images: [
          'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800',
          'https://images.unsplash.com/photo-1508685096489-7aacd43bd3b1?w=800'
        ],
        tags: ['smartwatch', 'fitness', 'wearable', 'ecg', 'tech'],
        totalStock: 30,
        rating: 4.8,
        reviewCount: 38,
        isFeatured: true
      },
      {
        name: 'HyperGlide Pro Wireless Ergonomic Gaming Mouse',
        slug: 'hyperglide-pro-wireless-gaming-mouse',
        description: 'Ultra-lightweight 60g chassis with 26,000 DPI optical sensor, optical switches rated for 90 million clicks, and zero-latency wireless connectivity.',
        brand: 'TechGalaxy Apex',
        sku: 'TG-MOUSE-PRO',
        basePrice: 3499,
        discountPrice: 2499,
        images: [
          'https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?w=800'
        ],
        tags: ['mouse', 'gaming', 'wireless', 'ergonomic'],
        totalStock: 45,
        rating: 4.7,
        reviewCount: 19
      },
      {
        name: 'SoundBar X300 Cinematic 5.1 Dolby Audio System',
        slug: 'soundbar-x300-cinematic-5-1-dolby',
        description: 'Transform your living room into an IMAX theater with wireless active subwoofer, rear satellite surround sound, and HDMI eARC passthrough.',
        brand: 'TechGalaxy Apex',
        sku: 'TG-SBAR-300',
        basePrice: 18990,
        discountPrice: 14499,
        images: [
          'https://images.unsplash.com/photo-1545454675-3531b543be5d?w=800'
        ],
        tags: ['audio', 'soundbar', 'home-theater', 'dolby'],
        totalStock: 18,
        rating: 4.9,
        reviewCount: 12
      },
      {
        name: 'PowerCore 25000mAh 100W PD Ultra Fast Power Bank',
        slug: 'powercore-25000mah-100w-powerbank',
        description: 'Airline-approved high-density power cell capable of fast-charging laptops, smartphones, and tablets simultaneously with USB-C Power Delivery 3.0.',
        brand: 'TechGalaxy Apex',
        sku: 'TG-PWR-25K',
        basePrice: 4999,
        discountPrice: 3799,
        images: [
          'https://images.unsplash.com/photo-1609592424109-dd9892f1b177?w=800'
        ],
        tags: ['powerbank', 'charger', 'fast-charging', 'travel'],
        totalStock: 50,
        rating: 4.6,
        reviewCount: 29
      },
      {
        name: 'LuminaVision 55-inch 4K UHD Smart OLED TV',
        slug: 'luminavision-55-inch-4k-smart-oled-tv',
        description: 'Infinite contrast ratio with self-lit pixels, Dolby Vision HDR, 120Hz native refresh rate for next-gen console gaming, and AI picture optimization.',
        brand: 'TechGalaxy Apex',
        sku: 'TG-TV-55OLED',
        basePrice: 74990,
        discountPrice: 64990,
        images: [
          'https://images.unsplash.com/photo-1593359677879-a4bb92f829d1?w=800'
        ],
        tags: ['tv', 'oled', '4k', 'smart-tv', 'gaming'],
        totalStock: 8,
        rating: 5.0,
        reviewCount: 15,
        isFeatured: true
      }
    ];

    for (const p of techProducts) {
      await createProductIfNotExists(techShop.id, p, ['electronics', 'audio']);
    }
  }

  // -------------------------------------------------------------
  // STORE 2: UrbanStyle Apparel
  // -------------------------------------------------------------
  const fashionShop = await prisma.shop.findFirst({ where: { slug: 'urbanstyle' } });
  if (fashionShop) {
    const apparelProducts = [
      {
        name: 'Relaxed Fit Heavyweight Fleece Hoodie',
        slug: 'relaxed-fit-heavyweight-fleece-hoodie',
        description: 'Tailored from 420 GSM custom-knit French Terry cotton with brushed fleece interior, double-lined hood, and seamless kangaroo pocket.',
        brand: 'UrbanStyle Studio',
        sku: 'US-HOOD-420',
        basePrice: 2499,
        discountPrice: 1799,
        images: [
          'https://images.unsplash.com/photo-1556905055-8f358a7a47b2?w=800',
          'https://images.unsplash.com/photo-1509967419530-da38b4704bc6?w=800'
        ],
        tags: ['hoodie', 'streetwear', 'fleece', 'cotton', 'winter'],
        totalStock: 60,
        rating: 4.8,
        reviewCount: 42,
        isFeatured: true,
        hasVariants: true,
        attributes: [
          { name: 'Size', values: ['S', 'M', 'L', 'XL'] },
          { name: 'Color', values: ['Jet Black', 'Heather Gray'] }
        ],
        variants: [
          { sku: 'US-HOOD-M-BLK', attributeValues: [{ name: 'Size', value: 'M' }, { name: 'Color', value: 'Jet Black' }], price: 2499, discountPrice: 1799, stock: 20 },
          { sku: 'US-HOOD-L-BLK', attributeValues: [{ name: 'Size', value: 'L' }, { name: 'Color', value: 'Jet Black' }], price: 2499, discountPrice: 1799, stock: 20 },
          { sku: 'US-HOOD-M-GRY', attributeValues: [{ name: 'Size', value: 'M' }, { name: 'Color', value: 'Heather Gray' }], price: 2499, discountPrice: 1799, stock: 10 },
          { sku: 'US-HOOD-L-GRY', attributeValues: [{ name: 'Size', value: 'L' }, { name: 'Color', value: 'Heather Gray' }], price: 2499, discountPrice: 1799, stock: 10 }
        ]
      },
      {
        name: 'Slim-Tapered Stretch Chino Trousers',
        slug: 'slim-tapered-stretch-chino-trousers',
        description: 'Crafted from premium 98% cotton and 2% elastane twill for versatile everyday elegance from boardroom meetings to weekend dinners.',
        brand: 'UrbanStyle Studio',
        sku: 'US-CHINO-SLIM',
        basePrice: 1999,
        discountPrice: 1499,
        images: [
          'https://images.unsplash.com/photo-1624378439575-d8705ad7ae80?w=800'
        ],
        tags: ['chinos', 'pants', 'trousers', 'casual', 'menswear'],
        totalStock: 35,
        rating: 4.6,
        reviewCount: 22
      },
      {
        name: 'Oxford Button-Down Pure Linen Summer Shirt',
        slug: 'oxford-button-down-pure-linen-shirt',
        description: 'Breathable, naturally cooling European linen woven with mother-of-pearl buttons, curved hem, and timeless point collar styling.',
        brand: 'UrbanStyle Studio',
        sku: 'US-SHIRT-LINEN',
        basePrice: 1899,
        discountPrice: 1299,
        images: [
          'https://images.unsplash.com/photo-1596755094514-f87e34085b2c?w=800'
        ],
        tags: ['shirt', 'linen', 'summer', 'breathable', 'formal'],
        totalStock: 40,
        rating: 4.7,
        reviewCount: 17
      },
      {
        name: 'Oversized Streetwear Acid-Wash Graphic Tee',
        slug: 'oversized-streetwear-acid-wash-tee',
        description: 'Vintage mineral wash finish on 240 GSM combed cotton with drop shoulders, ribbed collar, and high-density screenprinted back artwork.',
        brand: 'UrbanStyle Studio',
        sku: 'US-TEE-ACID',
        basePrice: 1299,
        discountPrice: 899,
        images: [
          'https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?w=800'
        ],
        tags: ['graphic-tee', 'streetwear', 'oversized', 'acid-wash'],
        totalStock: 50,
        rating: 4.9,
        reviewCount: 31
      },
      {
        name: 'Wool Blend Tailored Winter Overcoat',
        slug: 'wool-blend-tailored-winter-overcoat',
        description: 'Sophisticated single-breasted topcoat woven with 70% virgin wool, satin interior lining, flap pockets, and notched lapels.',
        brand: 'UrbanStyle Studio',
        sku: 'US-COAT-WOOL',
        basePrice: 6999,
        discountPrice: 4999,
        images: [
          'https://images.unsplash.com/photo-1544022613-e87ca75a784a?w=800'
        ],
        tags: ['overcoat', 'winter', 'wool', 'luxury', 'outerwear'],
        totalStock: 12,
        rating: 5.0,
        reviewCount: 14,
        isFeatured: true
      },
      {
        name: 'Everyday Combed Cotton Boxer Briefs 3-Pack',
        slug: 'everyday-combed-cotton-boxers-3pack',
        description: 'Supreme comfort with anti-ride-up leg bands, breathable mesh fly, and soft brushed Jacquard waistband in classic monochrome tones.',
        brand: 'UrbanStyle Studio',
        sku: 'US-UND-3PK',
        basePrice: 899,
        discountPrice: 649,
        images: [
          'https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?w=800'
        ],
        tags: ['innerwear', 'boxers', 'cotton', 'basics'],
        totalStock: 70,
        rating: 4.5,
        reviewCount: 19
      }
    ];

    for (const p of apparelProducts) {
      await createProductIfNotExists(fashionShop.id, p, ['fashion', 'mens-collection']);
    }
  }

  // -------------------------------------------------------------
  // STORE 3: Urban Kicks (Footwear Store)
  // -------------------------------------------------------------
  const kicksShop = await prisma.shop.findFirst({ where: { slug: 'urban-kicks' } });
  if (kicksShop) {
    const kickProducts = [
      {
        name: 'Velocity Runner Carbon-Plate Athletic Shoes',
        slug: 'velocity-runner-carbon-plate-shoes',
        description: 'Engineered for competitive marathoners with a propulsive full-length carbon fiber plate, dual-density responsive foam, and featherlight engineered mesh upper.',
        brand: 'Urban Kicks Pro',
        sku: 'UK-RUN-VELO',
        basePrice: 4999,
        discountPrice: 3499,
        images: [
          'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800',
          'https://images.unsplash.com/photo-1608231387042-66d1773070a5?w=800'
        ],
        tags: ['sneakers', 'running', 'marathon', 'athletic', 'shoes'],
        totalStock: 45,
        rating: 4.9,
        reviewCount: 56,
        isFeatured: true,
        hasVariants: true,
        attributes: [{ name: 'Shoe Size (UK)', values: ['7', '8', '9', '10'] }],
        variants: [
          { sku: 'UK-RUN-7', attributeValues: [{ name: 'Shoe Size (UK)', value: '7' }], price: 4999, discountPrice: 3499, stock: 10 },
          { sku: 'UK-RUN-8', attributeValues: [{ name: 'Shoe Size (UK)', value: '8' }], price: 4999, discountPrice: 3499, stock: 15 },
          { sku: 'UK-RUN-9', attributeValues: [{ name: 'Shoe Size (UK)', value: '9' }], price: 4999, discountPrice: 3499, stock: 12 },
          { sku: 'UK-RUN-10', attributeValues: [{ name: 'Shoe Size (UK)', value: '10' }], price: 4999, discountPrice: 3499, stock: 8 }
        ]
      },
      {
        name: 'Retro High-Top Classic Leather Court Sneakers',
        slug: 'retro-high-top-classic-leather-sneakers',
        description: 'Nostalgic 1985 basketball silhouette reconstructed with full-grain leather, padded collar support, and durable cupsole traction.',
        brand: 'Urban Kicks Pro',
        sku: 'UK-COURT-HI',
        basePrice: 5499,
        discountPrice: 4199,
        images: [
          'https://images.unsplash.com/photo-1552346154-21d32810aba3?w=800',
          'https://images.unsplash.com/photo-1512374382149-233c42b6a83b?w=800'
        ],
        tags: ['high-top', 'basketball', 'leather', 'retro', 'streetwear'],
        totalStock: 35,
        rating: 4.8,
        reviewCount: 47,
        isFeatured: true
      },
      {
        name: 'UrbanGlide Cloud-Foam Slip-On Knit Loafers',
        slug: 'urbanglide-cloud-foam-slipon-loafers',
        description: 'Slip into effortless cloud-like cushioning with flexible sock-knit construction, memory foam arch support, and anti-slip rubber pods.',
        brand: 'Urban Kicks Pro',
        sku: 'UK-SLIP-GLIDE',
        basePrice: 2799,
        discountPrice: 1899,
        images: [
          'https://images.unsplash.com/photo-1560769629-975ec94e6a86?w=800'
        ],
        tags: ['slip-on', 'loafers', 'comfort', 'lightweight', 'daily'],
        totalStock: 40,
        rating: 4.6,
        reviewCount: 28
      },
      {
        name: 'TrailTrek All-Terrain Waterproof Hiking Boots',
        slug: 'trailtrek-waterproof-hiking-boots',
        description: 'Conquer rugged mountain peaks with waterproof membrane, reinforced rubber toe cap, and aggressive multi-directional lug outsole.',
        brand: 'Urban Kicks Pro',
        sku: 'UK-BOOT-HIKE',
        basePrice: 6499,
        discountPrice: 4999,
        images: [
          'https://images.unsplash.com/photo-1520639888713-7851133b1ed0?w=800'
        ],
        tags: ['boots', 'hiking', 'outdoor', 'waterproof', 'trail'],
        totalStock: 25,
        rating: 4.9,
        reviewCount: 32
      },
      {
        name: 'StreetClassic Suede Low-Top Skateboard Shoes',
        slug: 'streetclassic-suede-skate-shoes',
        description: 'Reinforced abrasion-resistant suede uppers with impact-absorbing drop-in footbeds and sticky gum rubber waffle tread.',
        brand: 'Urban Kicks Pro',
        sku: 'UK-SKATE-LOW',
        basePrice: 3499,
        discountPrice: 2499,
        images: [
          'https://images.unsplash.com/photo-1525966222134-fcfa99b8ae77?w=800'
        ],
        tags: ['skate', 'suede', 'casual', 'low-top'],
        totalStock: 30,
        rating: 4.7,
        reviewCount: 23
      },
      {
        name: 'AeroBounce Pro Air Cushion Performance Trainers',
        slug: 'aerobounce-pro-air-cushion-trainers',
        description: 'Full-length transparent air chamber delivers springy impact dispersion during high-intensity training and crossfit workouts.',
        brand: 'Urban Kicks Pro',
        sku: 'UK-AIR-BOUNCE',
        basePrice: 4299,
        discountPrice: 3199,
        images: [
          'https://images.unsplash.com/photo-1584735935682-2f2b69dff9d2?w=800'
        ],
        tags: ['gym', 'crossfit', 'air-cushion', 'trainers'],
        totalStock: 28,
        rating: 4.8,
        reviewCount: 19
      },
      {
        name: 'Chelsea Heritage Hand-Stitched Suede Ankle Boots',
        slug: 'chelsea-heritage-suede-ankle-boots',
        description: 'Handcrafted classic Chelsea boots with elasticized side gussets, supple calfskin lining, and stacked wooden heel with rubber tap.',
        brand: 'Urban Kicks Pro',
        sku: 'UK-CHELSEA-BOOT',
        basePrice: 5999,
        discountPrice: 4499,
        images: [
          'https://images.unsplash.com/photo-1608256246200-53e635b5b65f?w=800'
        ],
        tags: ['chelsea', 'boots', 'suede', 'luxury', 'gentleman'],
        totalStock: 20,
        rating: 5.0,
        reviewCount: 16,
        isFeatured: true
      }
    ];

    for (const p of kickProducts) {
      await createProductIfNotExists(kicksShop.id, p, ['footwear', 'fashion']);
    }
  }

  // -------------------------------------------------------------
  // STORE 4: Zenith Gadgets
  // -------------------------------------------------------------
  const zenithShop = await prisma.shop.findFirst({ where: { slug: 'zenith-gadgets' } });
  if (zenithShop) {
    const gadgetProducts = [
      {
        name: 'Zenith AeroDrone 4K GPS Folding Quadcopter',
        slug: 'zenith-aerodrone-4k-gps-quadcopter',
        description: 'Equipped with a 3-axis mechanical gimbal, 4K Sony CMOS sensor, 10km HD video transmission, smart follow-me tracking, and 35 minutes flight time.',
        brand: 'Zenith Tech Labs',
        sku: 'ZN-DRONE-4K',
        basePrice: 29999,
        discountPrice: 24999,
        images: [
          'https://images.unsplash.com/photo-1527977966376-1c8408f9f108?w=800',
          'https://images.unsplash.com/photo-1508614589041-895b88991e3e?w=800'
        ],
        tags: ['drone', 'quadcopter', '4k', 'aerial', 'camera'],
        totalStock: 15,
        rating: 4.9,
        reviewCount: 31,
        isFeatured: true
      },
      {
        name: 'MetaHorizon Immersion VR Headset with Spatial Audio',
        slug: 'metahorizon-immersion-vr-headset',
        description: 'Next-generation standalone spatial computing headset with dual 4K pancake lenses, 120Hz refresh rate, inside-out 6DoF tracking, and 3D spatial acoustics.',
        brand: 'Zenith Tech Labs',
        sku: 'ZN-VR-HORIZON',
        basePrice: 38999,
        discountPrice: 32999,
        images: [
          'https://images.unsplash.com/photo-1622979135225-d2ba269bc1df?w=800'
        ],
        tags: ['vr', 'metaverse', 'headset', 'gaming', 'spatial'],
        totalStock: 12,
        rating: 4.8,
        reviewCount: 25,
        isFeatured: true
      },
      {
        name: 'Smart RGB Ambient Sunset Atmosphere Floor Lamp',
        slug: 'smart-rgb-ambient-sunset-floor-lamp',
        description: 'Transform your room with 16 million customizable colors, music sync visualization, smart voice assistant integration, and gentle sunset sleep modes.',
        brand: 'Zenith Tech Labs',
        sku: 'ZN-LAMP-RGB',
        basePrice: 3499,
        discountPrice: 2299,
        images: [
          'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=800'
        ],
        tags: ['lighting', 'smart-home', 'rgb', 'lamp', 'decor'],
        totalStock: 40,
        rating: 4.7,
        reviewCount: 18
      },
      {
        name: 'SonicClean Ultra High-Frequency Electric Toothbrush',
        slug: 'sonicclean-ultra-electric-toothbrush',
        description: '42,000 sonic vibrations per minute with DuPont antibacterial bristles, 5 customizable cleaning modes, wireless induction charging, and 60-day battery life.',
        brand: 'Zenith Tech Labs',
        sku: 'ZN-BRUSH-SONIC',
        basePrice: 2999,
        discountPrice: 1999,
        images: [
          'https://images.unsplash.com/photo-1559591937-e1032c2ea557?w=800'
        ],
        tags: ['hygiene', 'smart-gadget', 'health', 'toothbrush'],
        totalStock: 50,
        rating: 4.7,
        reviewCount: 22
      },
      {
        name: 'MagCharge 3-in-1 Magnetic Fast Wireless Charging Dock',
        slug: 'magcharge-3in1-magnetic-dock',
        description: 'Simultaneously charge your phone, smartwatch, and wireless earbuds on an elegant aluminum alloy stand with built-in thermal protection.',
        brand: 'Zenith Tech Labs',
        sku: 'ZN-MAG-3IN1',
        basePrice: 3999,
        discountPrice: 2799,
        images: [
          'https://images.unsplash.com/photo-1586953208448-b95a79798f07?w=800'
        ],
        tags: ['charger', 'wireless', 'magcharge', 'desk-setup'],
        totalStock: 35,
        rating: 4.8,
        reviewCount: 29
      },
      {
        name: 'PocketGamer Retro Handheld Console with 5000+ Games',
        slug: 'pocketgamer-retro-handheld-console',
        description: '3.5-inch IPS crystal display, quad-core processor, dual analog sticks, HDMI output, and thousands of preloaded classic retro titles.',
        brand: 'Zenith Tech Labs',
        sku: 'ZN-RETRO-POCKET',
        basePrice: 4499,
        discountPrice: 3199,
        images: [
          'https://images.unsplash.com/photo-1550745165-9bc0b252726f?w=800'
        ],
        tags: ['gaming', 'retro', 'handheld', 'console', 'nostalgia'],
        totalStock: 30,
        rating: 4.9,
        reviewCount: 41
      }
    ];

    for (const p of gadgetProducts) {
      await createProductIfNotExists(zenithShop.id, p, ['smart-gadgets', 'electronics']);
    }
  }

  // -------------------------------------------------------------
  // STORE 5: Art & Craft (Storefront art-craft-812)
  // -------------------------------------------------------------
  const artShop = await prisma.shop.findFirst({
    where: { slug: 'art-craft-812' }
  });

  const craftProducts = [
    {
      name: 'Handcrafted Ceramic Floral Coffee Mug Set of 4',
      slug: 'handcrafted-ceramic-floral-coffee-mugs',
      description: 'Hand-thrown artisanal stoneware mugs with organic botanical underglaze, microwave and dishwasher safe, crafted by generational ceramic artists.',
      brand: 'Heritage Artisans',
      sku: 'AC-MUG-SET4',
      basePrice: 1499,
      discountPrice: 999,
      images: [
        'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?w=800',
        'https://images.unsplash.com/photo-1578749556568-bc2c40e68b61?w=800'
      ],
      tags: ['ceramic', 'pottery', 'handcrafted', 'mugs', 'kitchen'],
      totalStock: 35,
      rating: 4.9,
      reviewCount: 27,
      isFeatured: true
    },
    {
      name: 'Professional 48-Color Artist Watercolor Palette Kit',
      slug: 'professional-48-color-watercolor-palette-kit',
      description: 'Ultra-pure concentrated pigments with superior blending, lightfastness, and metallic shimmer pans, complete with water reservoir brushes and mixing tray.',
      brand: 'Heritage Artisans',
      sku: 'AC-WATERCOLOR-48',
      basePrice: 2199,
      discountPrice: 1599,
      images: [
        'https://images.unsplash.com/photo-1513364776144-60967b0f800f?w=800'
      ],
      tags: ['art-supplies', 'watercolor', 'painting', 'palette'],
      totalStock: 50,
      rating: 4.8,
      reviewCount: 33
    },
    {
      name: 'Handmade Macrame Bohemian Wall Hanging Decor',
      slug: 'handmade-macrame-boho-wall-hanging',
      description: 'Woven with 100% natural unbleached cotton cord mounted on natural salvaged driftwood, adding warmth and serene bohemian texture to any space.',
      brand: 'Heritage Artisans',
      sku: 'AC-MACRAME-WALL',
      basePrice: 1899,
      discountPrice: 1299,
      images: [
        'https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?w=800'
      ],
      tags: ['macrame', 'decor', 'boho', 'wall-hanging', 'handmade'],
      totalStock: 25,
      rating: 4.9,
      reviewCount: 19,
      isFeatured: true
    },
    {
      name: 'Japanese Traditional Calligraphy & Sumi-e Ink Set',
      slug: 'japanese-traditional-calligraphy-ink-set',
      description: 'Authentic wolf-and-goat hair brushes, hand-carved stone ink slab, pine soot ink stick, and water dropper presented in an embroidered brocade gift case.',
      brand: 'Heritage Artisans',
      sku: 'AC-CALLIGRAPHY-SET',
      basePrice: 2499,
      discountPrice: 1799,
      images: [
        'https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?w=800'
      ],
      tags: ['calligraphy', 'ink', 'brushes', 'japan', 'art'],
      totalStock: 20,
      rating: 5.0,
      reviewCount: 15
    },
    {
      name: 'Hand-Poured Soy Wax Aromatherapy Candle Trio',
      slug: 'hand-poured-soy-wax-candle-trio',
      description: 'Non-toxic pure soy wax infused with botanical essential oils (French Lavender, Wild Fig, and Amber Vanilla) in reusable amber glass jars.',
      brand: 'Heritage Artisans',
      sku: 'AC-CANDLE-3PK',
      basePrice: 1299,
      discountPrice: 899,
      images: [
        'https://images.unsplash.com/photo-1603006905003-be475563bc59?w=800'
      ],
      tags: ['candles', 'aromatherapy', 'soy-wax', 'handmade', 'fragrance'],
      totalStock: 45,
      rating: 4.7,
      reviewCount: 38
    },
    {
      name: 'Carved Sheesham Wood Jewelry & Keepsake Box',
      slug: 'carved-sheesham-wood-jewelry-box',
      description: 'Intricately hand-carved solid Indian Rosewood box with delicate brass filigree inlay and velvet interior lining to protect treasured rings and keepsakes.',
      brand: 'Heritage Artisans',
      sku: 'AC-WOOD-BOX',
      basePrice: 1699,
      discountPrice: 1199,
      images: [
        'https://images.unsplash.com/photo-1534447677768-be436bb09401?w=800'
      ],
      tags: ['woodcraft', 'jewelry-box', 'handcrafted', 'sheesham'],
      totalStock: 30,
      rating: 4.8,
      reviewCount: 22
    }
  ];

  if (artShop) {
    for (const p of craftProducts) {
      await createProductIfNotExists(artShop.id, p, ['art-handicrafts', 'creative']);
    }
  }

  console.log('\n--- Seeding Completed Successfully! ---');
}

seedRelatableProducts()
  .catch(err => {
    console.error('Seeding error:', err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
