const bcrypt = require('bcryptjs');
const prisma = require('../config/prisma');

/**
 * Safely seeds initial marketplace data on first boot when AUTO_SEED_ON_EMPTY=true
 * and the database has zero users. Never deletes or overwrites existing records.
 */
const autoBootstrapIfEmpty = async () => {
  if (process.env.AUTO_SEED_ON_EMPTY !== 'true') {
    return;
  }

  try {
    const userCount = await prisma.user.count();
    if (userCount > 0) {
      return;
    }

    console.log('[AutoBootstrap] Empty database detected — seeding initial ShopOn data...');

    const hashPassword = async (pwd) => {
      const salt = await bcrypt.genSalt(10);
      return bcrypt.hash(pwd, salt);
    };

    const adminEmail = process.env.SUPERADMIN_EMAIL || 'admin@shopon.com';
    const adminPassword = process.env.SUPERADMIN_PASSWORD || 'Admin@123';
    const adminName = process.env.SUPERADMIN_NAME || 'Super Administrator';

    await prisma.user.create({
      data: {
        name: adminName,
        email: adminEmail,
        password: await hashPassword(adminPassword),
        role: 'super_admin',
        phone: '+91 99999 00000',
        status: 'active'
      }
    });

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
    await prisma.shop.update({ where: { id: techShop.id }, data: { ownerId: techAdmin.id } });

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
    await prisma.shop.update({ where: { id: fashionShop.id }, data: { ownerId: fashionAdmin.id } });

    await prisma.user.create({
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
            }
          ]
        }
      }
    });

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

    const catAudio = await prisma.category.create({
      data: {
        name: 'Audio & Headphones',
        slug: 'audio',
        description: 'Wireless earbuds, noise-cancelling headphones, and sound systems.',
        image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600',
        parentId: catElectronics.id,
        isGlobal: true,
        order: 2
      }
    });

    const catFashion = await prisma.category.create({
      data: {
        name: 'Fashion & Apparel',
        slug: 'fashion',
        description: 'Trendy clothing, footwear, and lifestyle fashion.',
        image: 'https://images.unsplash.com/photo-1445205170230-053b83016050?w=600',
        isGlobal: true,
        order: 3
      }
    });

    await prisma.product.create({
      data: {
        shopId: techShop.id,
        name: 'Apex Pro 5G Flagship Smartphone',
        slug: 'apex-pro-5g-flagship-smartphone',
        description: '6.7-inch 120Hz AMOLED display, flagship 4nm chipset, and 108MP Cinematic Camera with OIS.',
        brand: 'Apex Tech',
        tags: ['smartphone', '5g', 'flagship'],
        sku: 'APEX-PRO-5G',
        basePrice: 59999,
        discountPrice: 54999,
        images: ['https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=800'],
        isFeatured: true,
        isActive: true,
        hasVariants: true,
        attributes: [{ name: 'Storage', values: ['128 GB', '256 GB'] }],
        totalStock: 37,
        rating: 4.8,
        reviewCount: 16,
        categories: { create: [{ categoryId: catElectronics.id }] },
        variants: {
          create: [
            {
              sku: 'APEX-128-BLK',
              attributeValues: [{ name: 'Storage', value: '128 GB' }],
              price: 54999,
              discountPrice: 49999,
              stock: 25,
              image: 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=800'
            },
            {
              sku: 'APEX-256-BLK',
              attributeValues: [{ name: 'Storage', value: '256 GB' }],
              price: 59999,
              discountPrice: 54999,
              stock: 12,
              image: 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=800'
            }
          ]
        }
      }
    });

    await prisma.product.create({
      data: {
        shopId: techShop.id,
        name: 'SonicBlast ANC Wireless Headphones',
        slug: 'sonicblast-anc-wireless-headphones',
        description: 'Active Noise Cancellation with 40mm drivers and 45-hour battery life.',
        brand: 'SonicBlast',
        tags: ['audio', 'headphones', 'bluetooth'],
        sku: 'SB-ANC-100',
        basePrice: 8999,
        discountPrice: 6999,
        images: ['https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800'],
        isFeatured: true,
        isActive: true,
        hasVariants: false,
        totalStock: 42,
        rating: 4.7,
        reviewCount: 19,
        categories: { create: [{ categoryId: catElectronics.id }, { categoryId: catAudio.id }] }
      }
    });

    await prisma.product.create({
      data: {
        shopId: fashionShop.id,
        name: 'Premium Organic Cotton Crewneck T-Shirt',
        slug: 'premium-organic-cotton-crewneck-tshirt',
        description: 'Crafted from 100% bio-washed combed organic cotton for breathable all-day comfort.',
        brand: 'UrbanStyle',
        tags: ['tshirt', 'cotton', 'apparel'],
        sku: 'US-TSHIRT-01',
        basePrice: 999,
        discountPrice: 699,
        images: ['https://images.unsplash.com/photo-1521572267360-ee0c2909d518?w=800'],
        isFeatured: true,
        isActive: true,
        hasVariants: true,
        attributes: [{ name: 'Size', values: ['Medium', 'Large'] }],
        totalStock: 39,
        rating: 4.6,
        reviewCount: 32,
        categories: { create: [{ categoryId: catFashion.id }] },
        variants: {
          create: [
            {
              sku: 'TS-M-BLK',
              attributeValues: [{ name: 'Size', value: 'Medium' }],
              price: 699,
              discountPrice: 599,
              stock: 25,
              image: 'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?w=800'
            },
            {
              sku: 'TS-L-BLK',
              attributeValues: [{ name: 'Size', value: 'Large' }],
              price: 749,
              discountPrice: 649,
              stock: 14,
              image: 'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?w=800'
            }
          ]
        }
      }
    });

    await prisma.product.create({
      data: {
        shopId: fashionShop.id,
        name: 'Vintage Wash Trucker Denim Jacket',
        slug: 'vintage-wash-trucker-denim-jacket',
        description: 'Rugged vintage washed denim with metal button closures and twin chest flap pockets.',
        brand: 'UrbanStyle',
        tags: ['jacket', 'denim', 'outerwear'],
        sku: 'US-JKT-VINT',
        basePrice: 3499,
        discountPrice: 2499,
        images: ['https://images.unsplash.com/photo-1576995853123-5a10305d93c0?w=800'],
        isFeatured: true,
        isActive: true,
        hasVariants: false,
        totalStock: 18,
        rating: 4.9,
        reviewCount: 14,
        categories: { create: [{ categoryId: catFashion.id }] }
      }
    });

    await prisma.setting.create({
      data: {
        siteName: 'ShopOn',
        currency: 'INR',
        currencySymbol: '₹',
        taxRatePercentage: 18,
        defaultShippingFee: 50,
        freeShippingThreshold: 999,
        contactEmail: 'support@shopon.com',
        contactPhone: '+91 98765 43210',
        enableCOD: true,
        enableOnlineSandbox: true,
        announcementBanner: 'Grand Marketplace Launch! Free shipping across all shops on orders above ₹999.'
      }
    });

    await prisma.coupon.createMany({
      data: [
        {
          code: 'WELCOME50',
          description: 'Get 10% off on your first multi-shop order up to ₹500',
          discountType: 'percentage',
          discountValue: 10,
          minOrderValue: 999,
          maxDiscount: 500,
          validUntil: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000),
          usageLimit: 500,
          shopId: null,
          isActive: true
        },
        {
          code: 'TECH500',
          description: 'Flat ₹500 discount on TechGalaxy purchases over ₹5000',
          discountType: 'fixed',
          discountValue: 500,
          minOrderValue: 5000,
          validUntil: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000),
          usageLimit: 100,
          shopId: techShop.id,
          isActive: true
        }
      ]
    });

    console.log('[AutoBootstrap] Initial ShopOn data seeded successfully.');
  } catch (err) {
    console.error('[AutoBootstrap] Non-fatal seed error:', err.message);
  }
};

module.exports = autoBootstrapIfEmpty;
