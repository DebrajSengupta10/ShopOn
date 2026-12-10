require('dotenv').config();
const bcrypt = require('bcryptjs');
const prisma = require('../config/prisma');

const seedData = async () => {
  try {
    console.log('[Seeder] Starting PostgreSQL seed with Prisma ORM...');

    // 1. Clear existing records in proper relational order
    await prisma.auditLog.deleteMany({});
    await prisma.review.deleteMany({});
    await prisma.orderItem.deleteMany({});
    await prisma.subOrder.deleteMany({});
    await prisma.order.deleteMany({});
    await prisma.cartItem.deleteMany({});
    await prisma.cart.deleteMany({});
    await prisma.productVariant.deleteMany({});
    await prisma.productCategory.deleteMany({});
    await prisma.product.deleteMany({});
    await prisma.category.deleteMany({});
    await prisma.coupon.deleteMany({});
    await prisma.address.deleteMany({});
    await prisma.shop.deleteMany({});
    await prisma.user.deleteMany({});
    await prisma.setting.deleteMany({});

    console.log('[Seeder] Cleared old records in PostgreSQL');

    // 2. Passwords hash helper
    const hashPassword = async (pwd) => {
      const salt = await bcrypt.genSalt(10);
      return await bcrypt.hash(pwd, salt);
    };

    // 3. Create Super Admin (Seeded from environment or defaults)
    const adminEmail = process.env.SUPERADMIN_EMAIL || 'admin@shopon.com';
    const adminPassword = process.env.SUPERADMIN_PASSWORD || 'Admin@123';
    const adminName = process.env.SUPERADMIN_NAME || 'Super Administrator';

    const superAdmin = await prisma.user.create({
      data: {
        name: adminName,
        email: adminEmail,
        password: await hashPassword(adminPassword),
        role: 'super_admin',
        phone: '+91 99999 00000',
        status: 'active'
      }
    });

    // 4. Create Shops
    const techShop = await prisma.shop.create({
      data: {
        name: 'TechGalaxy Electronics',
        slug: 'techgalaxy',
        description: 'Your premier destination for cutting-edge smartphones, audio gear, and smart home appliances.',
        logo: 'https://images.unsplash.com/photo-1550009158-9ebf69173e03?w=400',
        banner: 'https://images.unsplash.com/photo-1519389950473-47ba0277781c?w=1400',
        email: 'contact@techgalaxy.com',
        phone: '+91 98111 22334',
        address: 'Suite 402, Cyber Tower, Bengaluru, Karnataka - 560001',
        status: 'active',
        isVisible: true,
        flatRate: 50,
        freeShippingThreshold: 999,
        rating: 4.8,
        reviewCount: 24,
        totalSales: 125400
      }
    });

    const fashionShop = await prisma.shop.create({
      data: {
        name: 'UrbanStyle Apparel',
        slug: 'urbanstyle',
        description: 'Contemporary fashion essentials, everyday street wear, and premium fabrics tailored for comfort.',
        logo: 'https://images.unsplash.com/photo-1441984904996-e0b6ba687e04?w=400',
        banner: 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=1400',
        email: 'hello@urbanstyle.com',
        phone: '+91 98222 33445',
        address: '34 Connaught Place, New Delhi - 110001',
        status: 'active',
        isVisible: true,
        flatRate: 40,
        freeShippingThreshold: 799,
        rating: 4.6,
        reviewCount: 38,
        totalSales: 84200
      }
    });

    // 5. Create Shop Admins and link to shops
    const techAdmin = await prisma.user.create({
      data: {
        name: 'Vikram Mehta',
        email: 'techadmin@shopon.com',
        password: await hashPassword('Shop@123'),
        role: 'shop_admin',
        shopId: techShop.id,
        phone: '+91 98111 22334',
        status: 'active'
      }
    });
    await prisma.shop.update({
      where: { id: techShop.id },
      data: { ownerId: techAdmin.id }
    });

    const fashionAdmin = await prisma.user.create({
      data: {
        name: 'Aanya Sharma',
        email: 'fashionadmin@shopon.com',
        password: await hashPassword('Shop@123'),
        role: 'shop_admin',
        shopId: fashionShop.id,
        phone: '+91 98222 33445',
        status: 'active'
      }
    });
    await prisma.shop.update({
      where: { id: fashionShop.id },
      data: { ownerId: fashionAdmin.id }
    });

    // 6. Create Customer with Saved Addresses
    const customer = await prisma.user.create({
      data: {
        name: 'Rahul Verma',
        email: 'customer@shopon.com',
        password: await hashPassword('Customer@123'),
        role: 'customer',
        phone: '+91 98333 44556',
        status: 'active',
        addresses: {
          create: [
            {
              label: 'Home',
              street: 'Flat 304, Green Heights, Indiranagar',
              city: 'Bengaluru',
              state: 'Karnataka',
              postalCode: '560038',
              country: 'India',
              phone: '+91 98333 44556',
              isDefault: true
            },
            {
              label: 'Office',
              street: 'Floor 5, Innovate Tech Park, Whitefield',
              city: 'Bengaluru',
              state: 'Karnataka',
              postalCode: '560066',
              country: 'India',
              phone: '+91 98333 44556',
              isDefault: false
            }
          ]
        }
      },
      include: { addresses: true }
    });

    // 7. Create Hierarchical Categories
    const catElectronics = await prisma.category.create({
      data: {
        name: 'Electronics',
        slug: 'electronics',
        description: 'Smart devices, audio gear, accessories and computing.',
        image: 'https://images.unsplash.com/photo-1498049794561-7780e7231661?w=600',
        isGlobal: true,
        order: 1
      }
    });

    const catSmartphones = await prisma.category.create({
      data: {
        name: 'Smartphones & Tablets',
        slug: 'smartphones',
        description: 'Flagship and budget smart mobile devices.',
        image: 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=600',
        parentId: catElectronics.id,
        isGlobal: true,
        order: 2
      }
    });

    const catAudio = await prisma.category.create({
      data: {
        name: 'Audio & Headphones',
        slug: 'audio',
        description: 'Wireless earbuds, noise-cancelling headphones, and sound systems.',
        image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600',
        parentId: catElectronics.id,
        isGlobal: true,
        order: 3
      }
    });

    const catFashion = await prisma.category.create({
      data: {
        name: 'Fashion & Apparel',
        slug: 'fashion',
        description: 'Trendy clothing, footwear, and lifestyle fashion.',
        image: 'https://images.unsplash.com/photo-1445205170230-053b83016050?w=600',
        isGlobal: true,
        order: 4
      }
    });

    const catMensClothing = await prisma.category.create({
      data: {
        name: 'Men\'s Collection',
        slug: 'mens-collection',
        description: 'Casual shirts, t-shirts, jackets, and trousers.',
        image: 'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?w=600',
        parentId: catFashion.id,
        isGlobal: true,
        order: 5
      }
    });

    // 8. Create Products with Variants
    // Product 1: Smartphone with Variants
    const prodPhone = await prisma.product.create({
      data: {
        shopId: techShop.id,
        name: 'Apex Pro 5G Flagship Smartphone',
        slug: 'apex-pro-5g-flagship-smartphone',
        description: 'Experience ultra-fast next-gen performance powered by flagship 4nm chipset, 6.7-inch 120Hz AMOLED Super Retina Display, and 108MP Cinematic Camera with OIS.',
        brand: 'Apex Tech',
        tags: ['smartphone', '5g', 'flagship', 'mobile', 'apex'],
        sku: 'APEX-PRO-5G',
        basePrice: 59999,
        discountPrice: 54999,
        images: [
          'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=800',
          'https://images.unsplash.com/photo-1598327105666-5b89351aff97?w=800',
          'https://images.unsplash.com/photo-1580910051074-3eb694886505?w=800'
        ],
        weight: '198g',
        dimensions: '160.8 x 78.1 x 7.65 mm',
        isFeatured: true,
        isActive: true,
        hasVariants: true,
        attributes: [
          { name: 'Storage', values: ['128 GB', '256 GB', '512 GB'] },
          { name: 'Color', values: ['Phantom Black', 'Titanium Silver'] }
        ],
        totalStock: 69,
        rating: 4.8,
        reviewCount: 16,
        categories: {
          create: [
            { categoryId: catElectronics.id },
            { categoryId: catSmartphones.id }
          ]
        },
        variants: {
          create: [
            {
              sku: 'APEX-128-BLK',
              attributeValues: [{ name: 'Storage', value: '128 GB' }, { name: 'Color', value: 'Phantom Black' }],
              price: 54999,
              discountPrice: 49999,
              stock: 25,
              image: 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=800',
              isActive: true
            },
            {
              sku: 'APEX-128-SLV',
              attributeValues: [{ name: 'Storage', value: '128 GB' }, { name: 'Color', value: 'Titanium Silver' }],
              price: 54999,
              discountPrice: 49999,
              stock: 18,
              image: 'https://images.unsplash.com/photo-1580910051074-3eb694886505?w=800',
              isActive: true
            },
            {
              sku: 'APEX-256-BLK',
              attributeValues: [{ name: 'Storage', value: '256 GB' }, { name: 'Color', value: 'Phantom Black' }],
              price: 59999,
              discountPrice: 54999,
              stock: 12,
              image: 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=800',
              isActive: true
            },
            {
              sku: 'APEX-256-SLV',
              attributeValues: [{ name: 'Storage', value: '256 GB' }, { name: 'Color', value: 'Titanium Silver' }],
              price: 59999,
              discountPrice: 54999,
              stock: 9,
              image: 'https://images.unsplash.com/photo-1580910051074-3eb694886505?w=800',
              isActive: true
            },
            {
              sku: 'APEX-512-BLK',
              attributeValues: [{ name: 'Storage', value: '512 GB' }, { name: 'Color', value: 'Phantom Black' }],
              price: 69999,
              discountPrice: 64999,
              stock: 5,
              image: 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=800',
              isActive: true
            }
          ]
        }
      },
      include: { variants: true }
    });

    // Product 2: Headphones (Simple product)
    const prodHeadphones = await prisma.product.create({
      data: {
        shopId: techShop.id,
        name: 'SonicBlast ANC Wireless Headphones',
        slug: 'sonicblast-anc-wireless-headphones',
        description: 'Industry-leading Active Noise Cancellation with high-resolution 40mm acoustic drivers, 45-hour battery life, and ultra-comfortable plush memory foam earcups.',
        brand: 'SonicBlast',
        tags: ['audio', 'headphones', 'bluetooth', 'anc'],
        sku: 'SB-ANC-100',
        basePrice: 8999,
        discountPrice: 6999,
        images: [
          'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800',
          'https://images.unsplash.com/photo-1484704849700-f032a568e944?w=800'
        ],
        weight: '250g',
        dimensions: '180 x 170 x 70 mm',
        isFeatured: true,
        isActive: true,
        hasVariants: false,
        totalStock: 42,
        rating: 4.7,
        reviewCount: 19,
        categories: {
          create: [
            { categoryId: catElectronics.id },
            { categoryId: catAudio.id }
          ]
        }
      }
    });

    // Product 3: Cotton T-Shirt with Variants
    const prodTshirt = await prisma.product.create({
      data: {
        shopId: fashionShop.id,
        name: 'Premium Organic Cotton Crewneck T-Shirt',
        slug: 'premium-organic-cotton-crewneck-tshirt',
        description: 'Crafted from 100% bio-washed combed organic cotton. Features double-needle stitching, breathable all-day comfort, and non-shrink reactive dyed colors.',
        brand: 'UrbanStyle',
        tags: ['tshirt', 'cotton', 'apparel', 'casual', 'organic'],
        sku: 'US-TSHIRT-01',
        basePrice: 999,
        discountPrice: 699,
        images: [
          'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?w=800',
          'https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?w=800',
          'https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?w=800'
        ],
        weight: '180g',
        dimensions: '30 x 25 x 2 cm',
        isFeatured: true,
        isActive: true,
        hasVariants: true,
        attributes: [
          { name: 'Size', values: ['Small', 'Medium', 'Large', 'XL'] },
          { name: 'Color', values: ['Midnight Black', 'Pure White'] }
        ],
        totalStock: 93,
        rating: 4.6,
        reviewCount: 32,
        categories: {
          create: [
            { categoryId: catFashion.id },
            { categoryId: catMensClothing.id }
          ]
        },
        variants: {
          create: [
            {
              sku: 'TS-S-BLK',
              attributeValues: [{ name: 'Size', value: 'Small' }, { name: 'Color', value: 'Midnight Black' }],
              price: 699,
              discountPrice: 599,
              stock: 20,
              image: 'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?w=800',
              isActive: true
            },
            {
              sku: 'TS-M-BLK',
              attributeValues: [{ name: 'Size', value: 'Medium' }, { name: 'Color', value: 'Midnight Black' }],
              price: 699,
              discountPrice: 599,
              stock: 25,
              image: 'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?w=800',
              isActive: true
            },
            {
              sku: 'TS-L-BLK',
              attributeValues: [{ name: 'Size', value: 'Large' }, { name: 'Color', value: 'Midnight Black' }],
              price: 749,
              discountPrice: 649,
              stock: 14,
              image: 'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?w=800',
              isActive: true
            },
            {
              sku: 'TS-XL-BLK',
              attributeValues: [{ name: 'Size', value: 'XL' }, { name: 'Color', value: 'Midnight Black' }],
              price: 799,
              discountPrice: 699,
              stock: 8,
              image: 'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?w=800',
              isActive: true
            },
            {
              sku: 'TS-M-WHT',
              attributeValues: [{ name: 'Size', value: 'Medium' }, { name: 'Color', value: 'Pure White' }],
              price: 699,
              discountPrice: 599,
              stock: 15,
              image: 'https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?w=800',
              isActive: true
            },
            {
              sku: 'TS-L-WHT',
              attributeValues: [{ name: 'Size', value: 'Large' }, { name: 'Color', value: 'Pure White' }],
              price: 749,
              discountPrice: 649,
              stock: 11,
              image: 'https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?w=800',
              isActive: true
            }
          ]
        }
      },
      include: { variants: true }
    });

    // Product 4: Denim Jacket (Simple product)
    const prodJacket = await prisma.product.create({
      data: {
        shopId: fashionShop.id,
        name: 'Vintage Wash Trucker Denim Jacket',
        slug: 'vintage-wash-trucker-denim-jacket',
        description: 'Rugged vintage aesthetic washed denim with heavy-duty metal button closures, twin chest flap pockets, and adjustable waist tabs.',
        brand: 'UrbanStyle',
        tags: ['jacket', 'denim', 'outerwear', 'vintage'],
        sku: 'US-JKT-VINT',
        basePrice: 3499,
        discountPrice: 2499,
        images: [
          'https://images.unsplash.com/photo-1576995853123-5a10305d93c0?w=800',
          'https://images.unsplash.com/photo-1516257984-b1b4d707412e?w=800'
        ],
        weight: '650g',
        dimensions: '40 x 30 x 4 cm',
        isFeatured: true,
        isActive: true,
        hasVariants: false,
        totalStock: 18,
        rating: 4.9,
        reviewCount: 14,
        categories: {
          create: [
            { categoryId: catFashion.id },
            { categoryId: catMensClothing.id }
          ]
        }
      }
    });

    // 9. Platform Settings
    await prisma.setting.create({
      data: {
        siteName: 'ShopOn',
        siteLogo: '',
        currency: 'INR',
        currencySymbol: '₹',
        taxRatePercentage: 18,
        defaultShippingFee: 50,
        freeShippingThreshold: 999,
        contactEmail: 'support@shopon.com',
        contactPhone: '+91 98765 43210',
        enableCOD: true,
        enableOnlineSandbox: true,
        announcementBanner: '🚀 Grand Marketplace Launch! Free shipping across all shops on orders above ₹999.',
        heroBanners: [
          {
            title: 'Shop Multi-Store Collections in One Place',
            subtitle: 'Discover verified independent electronics, apparel, and lifestyle creators with unified checkout.',
            imageUrl: 'https://images.unsplash.com/photo-1607082348824-0a96f2a4b9da?w=1600',
            link: '/products'
          },
          {
            title: 'Next-Gen Audio & Smart Tech',
            subtitle: 'Upgrade your tech workspace with high-performance gadgets from TechGalaxy.',
            imageUrl: 'https://images.unsplash.com/photo-1519389950473-47ba0277781c?w=1600',
            link: '/shops/techgalaxy'
          }
        ]
      }
    });

    // 10. Coupons
    await prisma.coupon.createMany({
      data: [
        {
          code: 'WELCOME50',
          description: 'Get 10% off on your first multi-shop order up to ₹500',
          discountType: 'percentage',
          discountValue: 10,
          minOrderValue: 999,
          maxDiscount: 500,
          validUntil: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000),
          usageLimit: 500,
          timesUsed: 12,
          shopId: null,
          isActive: true
        },
        {
          code: 'TECH500',
          description: 'Flat ₹500 discount on TechGalaxy electronics purchases over ₹5000',
          discountType: 'fixed',
          discountValue: 500,
          minOrderValue: 5000,
          validUntil: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000),
          usageLimit: 100,
          timesUsed: 5,
          shopId: techShop.id,
          isActive: true
        }
      ]
    });

    // 11. Sample Multi-Shop Parent Order and Sub-Orders
    const sampleAddress = customer.addresses[0];
    const parentOrder = await prisma.order.create({
      data: {
        orderNumber: 'ORD-202611-1001',
        customerId: customer.id,
        customerName: customer.name,
        customerEmail: customer.email,
        customerPhone: customer.phone,
        shippingAddress: sampleAddress,
        totalAmount: 8197,
        discountAmount: 0,
        taxAmount: 1476,
        shippingFee: 0,
        grandTotal: 9673,
        paymentMethod: 'online_sandbox',
        paymentStatus: 'paid',
        paymentDetails: {
          transactionId: 'TXN-SANDBOX-DEMO-991',
          provider: 'ShopOn Sandbox Gateway',
          paidAt: new Date(Date.now() - 48 * 3600 * 1000)
        },
        overallStatus: 'processing',
        subOrders: {
          create: [
            {
              subOrderNumber: 'ORD-202611-1001-S1',
              shopId: techShop.id,
              customerId: customer.id,
              shippingAddress: sampleAddress,
              subtotal: 6999,
              tax: 1260,
              shippingFee: 0,
              totalAmount: 8259,
              status: 'shipped',
              trackingNumber: 'BLUEDART-88291039',
              courier: 'BlueDart Express',
              shippedAt: new Date(Date.now() - 10 * 3600 * 1000),
              paymentStatus: 'paid',
              statusHistory: [
                { status: 'pending', changedAt: new Date(Date.now() - 36 * 3600 * 1000), comment: 'Order placed' },
                { status: 'confirmed', changedAt: new Date(Date.now() - 30 * 3600 * 1000), comment: 'Payment confirmed via Sandbox' },
                { status: 'shipped', changedAt: new Date(Date.now() - 10 * 3600 * 1000), comment: 'Dispatched via BlueDart Express' }
              ],
              items: {
                create: [
                  {
                    productId: prodHeadphones.id,
                    variantId: null,
                    name: prodHeadphones.name,
                    variantName: 'Standard',
                    sku: prodHeadphones.sku,
                    price: 6999,
                    quantity: 1,
                    subtotal: 6999,
                    image: prodHeadphones.images[0]
                  }
                ]
              }
            },
            {
              subOrderNumber: 'ORD-202611-1001-S2',
              shopId: fashionShop.id,
              customerId: customer.id,
              shippingAddress: sampleAddress,
              subtotal: 1198,
              tax: 216,
              shippingFee: 0,
              totalAmount: 1414,
              status: 'delivered',
              trackingNumber: 'DELHIVERY-7749102',
              courier: 'Delhivery',
              deliveredAt: new Date(Date.now() - 6 * 3600 * 1000),
              paymentStatus: 'paid',
              statusHistory: [
                { status: 'pending', changedAt: new Date(Date.now() - 48 * 3600 * 1000), comment: 'Order placed' },
                { status: 'confirmed', changedAt: new Date(Date.now() - 40 * 3600 * 1000), comment: 'Payment confirmed' },
                { status: 'delivered', changedAt: new Date(Date.now() - 6 * 3600 * 1000), comment: 'Delivered to customer' }
              ],
              items: {
                create: [
                  {
                    productId: prodTshirt.id,
                    variantId: prodTshirt.variants[0].id,
                    name: prodTshirt.name,
                    variantName: 'Small / Midnight Black',
                    sku: 'TS-S-BLK',
                    price: 599,
                    quantity: 2,
                    subtotal: 1198,
                    image: prodTshirt.variants[0].image
                  }
                ]
              }
            }
          ]
        }
      }
    });

    // 12. Verified Customer Reviews
    await prisma.review.create({
      data: {
        productId: prodTshirt.id,
        shopId: fashionShop.id,
        customerId: customer.id,
        customerName: customer.name,
        rating: 5,
        title: 'Super soft material and accurate fit!',
        comment: 'The organic cotton feels premium, the Midnight Black dye does not bleed in the wash, and sizing is spot on. Highly recommended store!'
      }
    });

    await prisma.review.create({
      data: {
        productId: prodHeadphones.id,
        shopId: techShop.id,
        customerId: customer.id,
        customerName: customer.name,
        rating: 5,
        title: 'Amazing noise cancellation for travel',
        comment: 'Battery lasts practically the entire week, Bluetooth pairing is instant and crisp bass response.'
      }
    });

    console.log('--------------------------------------------------');
    console.log('✅ POSTGRESQL DATABASE SEEDED WITH PRISMA ORM!');
    console.log('--------------------------------------------------');
    console.log('Credentials:');
    console.log('1. Super Admin: admin@shopon.com / Admin@123');
    console.log('2. Tech Shop Admin: techadmin@shopon.com / Shop@123 (Shop: TechGalaxy Electronics)');
    console.log('3. Fashion Shop Admin: fashionadmin@shopon.com / Shop@123 (Shop: UrbanStyle Apparel)');
    console.log('4. Customer: customer@shopon.com / Customer@123');
    console.log('--------------------------------------------------');

    await prisma.$disconnect();
    process.exit(0);
  } catch (error) {
    console.error('Seeding error with Prisma:', error);
    await prisma.$disconnect();
    process.exit(1);
  }
};

seedData();
