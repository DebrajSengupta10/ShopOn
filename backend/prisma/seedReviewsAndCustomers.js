const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

const DUMMY_CUSTOMERS = [
  { name: 'Aarav Sharma', email: 'aarav.sharma@example.com', phone: '9820112345', city: 'Mumbai', state: 'Maharashtra', street: 'Bandra West, Hill Road', postalCode: '400050' },
  { name: 'Priya Patel', email: 'priya.patel@example.com', phone: '9845123456', city: 'Bengaluru', state: 'Karnataka', street: 'Indiranagar 100ft Road', postalCode: '560038' },
  { name: 'Rohan Mukherjee', email: 'rohan.mukherjee@example.com', phone: '9830134567', city: 'Kolkata', state: 'West Bengal', street: 'Salt Lake Sector 1', postalCode: '700064' },
  { name: 'Ananya Iyer', email: 'ananya.iyer@example.com', phone: '9840145678', city: 'Chennai', state: 'Tamil Nadu', street: 'Adyar Canal Bank Road', postalCode: '600020' },
  { name: 'Vikram Malhotra', email: 'vikram.malhotra@example.com', phone: '9811156789', city: 'New Delhi', state: 'Delhi', street: 'Hauz Khas Enclave', postalCode: '110016' },
  { name: 'Sneha Reddy', email: 'sneha.reddy@example.com', phone: '9849167890', city: 'Hyderabad', state: 'Telangana', street: 'Jubilee Hills Road No. 36', postalCode: '500033' },
  { name: 'Aditya Verma', email: 'aditya.verma@example.com', phone: '9829178901', city: 'Jaipur', state: 'Rajasthan', street: 'Malviya Nagar Sector 3', postalCode: '302017' },
  { name: 'Kavita Nair', email: 'kavita.nair@example.com', phone: '9847189012', city: 'Kochi', state: 'Kerala', street: 'Panampilly Nagar Main St', postalCode: '682036' },
  { name: 'Rahul Sen', email: 'rahul.sen@example.com', phone: '9831190123', city: 'Kolkata', state: 'West Bengal', street: 'Ballygunge Circular Road', postalCode: '700019' },
  { name: 'Meera Joshi', email: 'meera.joshi@example.com', phone: '9822201234', city: 'Pune', state: 'Maharashtra', street: 'Koregaon Park North Main Road', postalCode: '411001' },
  { name: 'Karan Singhania', email: 'karan.singhania@example.com', phone: '9810212345', city: 'Gurugram', state: 'Haryana', street: 'DLF Phase 5 Golf Course Road', postalCode: '122009' },
  { name: 'Pooja Deshmukh', email: 'pooja.deshmukh@example.com', phone: '9823223456', city: 'Nagpur', state: 'Maharashtra', street: 'Dharampeth West High Court Road', postalCode: '440010' },
  { name: 'Arjun Dasgupta', email: 'arjun.dasgupta@example.com', phone: '9833234567', city: 'Mumbai', state: 'Maharashtra', street: 'Powai Hiranandani Gardens', postalCode: '400076' },
  { name: 'Neha Kapoor', email: 'neha.kapoor@example.com', phone: '9818245678', city: 'Noida', state: 'Uttar Pradesh', street: 'Sector 50 Block B', postalCode: '201301' },
  { name: 'Siddharth Rao', email: 'siddharth.rao@example.com', phone: '9848256789', city: 'Visakhapatnam', state: 'Andhra Pradesh', street: 'Waltair Uplands Main Road', postalCode: '530003' }
];

// Product Category Review Templates
const REVIEW_TEMPLATES = {
  electronics: [
    { rating: 5, title: 'Outstanding performance and build quality!', comment: 'Exceeded all my expectations. The responsiveness and display quality are stellar. Battery easily lasts through a full day of intensive use. Highly recommended!' },
    { rating: 5, title: 'Premium finish and seamless connectivity', comment: 'Pairing was instantaneous and the overall feel is high-end. Feels much more premium than other brands in this price segment. Will definitely buy again.' },
    { rating: 4, title: 'Very solid purchase, delivers on specs', comment: 'Great daily driver. All stated specs are completely accurate. Setup was effortless and customer support was responsive. Only wish the cable was a bit longer.' },
    { rating: 5, title: 'Superb sound & battery longevity', comment: 'The acoustic profile is crystal clear with balanced lows and crisp highs. Perfect for long work calls and weekend movie streaming alike.' },
    { rating: 4, title: 'Impressive design and fast processing', comment: 'Very sleek aesthetics that blend right into my workspace. Runs cool under load and handles heavy tasks without any stutter.' },
    { rating: 5, title: 'Best in class value for money', comment: 'Unbeatable value for this level of technology. Secure packaging and fast delivery by the shop. Five stars all the way!' },
    { rating: 4, title: 'Reliable daily performance', comment: 'Been using it daily for over a month now. Extremely reliable and zero issues encountered so far. Solid product.' },
    { rating: 3, title: 'Good overall with minor room for improvement', comment: 'Hardware is solid and works as described. Took a couple of tries to configure the companion app initially, but smooth sailing afterwards.' },
    { rating: 5, title: 'Top-tier product from TechGalaxy!', comment: 'Everything from the unboxing to daily usage screams luxury. Fast shipping and the item arrived in pristine condition.' },
    { rating: 4, title: 'Great battery and ergonomic design', comment: 'Feels very ergonomic in hand and doesn\'t cause fatigue during extended hours. Very satisfied with this purchase.' }
  ],
  apparel: [
    { rating: 5, title: 'Incredible fabric quality and fit!', comment: 'The fabric feels so luxurious against the skin. Fits true to size with just the right amount of structure. Washed it twice and retained its color and shape completely.' },
    { rating: 5, title: 'Versatile style and premium stitching', comment: 'The craftsmanship is top notch. Clean stitching throughout with no loose threads. Looks great both casual and dressed up with formal trousers.' },
    { rating: 4, title: 'Very comfortable everyday wear', comment: 'Super breathable and soft. Perfect for Indian climates. Sizing runs perfectly aligned with the size chart provided.' },
    { rating: 5, title: 'Rich color and modern silhouette', comment: 'The shade looks even richer in person than in the catalog photos. Got compliments the very first day I wore it out!' },
    { rating: 4, title: 'Great quality cotton and neat cut', comment: 'Good heavyweight material that doesn\'t feel flimsy. Very happy with the cut and finish. Prompt delivery from UrbanStyle.' },
    { rating: 5, title: 'My new favorite wardrobe essential', comment: 'Ordered one to test and immediately ordered another color. That\'s how good the comfort and fit are. 10/10 recommendation.' },
    { rating: 4, title: 'Durable construction and easy wash care', comment: 'Holds up very well in normal machine wash cycles. Soft texture doesn\'t pill or fade. Excellent everyday clothing item.' },
    { rating: 3, title: 'Nice quality, slight relaxed fit', comment: 'Fabric is lovely and warm. Just note it has a slightly relaxed cut, so if you prefer slim fit you might consider sizing down.' },
    { rating: 5, title: 'Pure comfort and high quality', comment: 'Impeccable quality. You can immediately feel the difference compared to fast fashion brands. Premium feel.' },
    { rating: 4, title: 'Worth every rupee', comment: 'Flawless stitching, premium fabric, and exact fit. Will definitely keep shopping from UrbanStyle Apparel.' }
  ],
  footwear: [
    { rating: 5, title: 'Unmatched comfort for long walking hours!', comment: 'The cloud-foam cushioning is unbelievable. Wore them on a 15,000-step city day with zero foot fatigue or heel pain. Absolutely phenomenal.' },
    { rating: 5, title: 'Stylish look with sturdy grip', comment: 'Love the minimalist profile and the outsole grip is dependable on both wet pavement and dry tile. Fits true to size.' },
    { rating: 4, title: 'Breathable and very lightweight', comment: 'Weighs almost nothing on feet. The knit upper offers excellent ventilation. Very clean design and neatly packaged.' },
    { rating: 5, title: 'Superb ankle support and leather finish', comment: 'The texture of the upper is high grade and the stitching is reinforced nicely. Looks exceptionally dapper.' },
    { rating: 4, title: 'Reliable all-terrain performance', comment: 'Took these out on a weekend trail trek. Kept my feet dry and provided great traction on gravel. Very pleased.' },
    { rating: 5, title: 'Hands down the best sneakers I own', comment: 'Easily compares to global athletic shoe brands at twice the price tag. Great cushioning rebound.' },
    { rating: 4, title: 'Comfortable right out of the box', comment: 'Zero break-in period required. Soft collar around the ankle prevents any chafing. Urban Kicks did a fantastic job.' },
    { rating: 3, title: 'Sturdy shoe, slight snug fit at first', comment: 'High quality materials. Took 2 days to break in around the toe box, but very comfortable now.' },
    { rating: 5, title: 'Awesome sneakers, turns heads', comment: 'Sleek silhouette, lightweight cushioning, and easy to clean. Already eyeing another pair from this shop.' },
    { rating: 4, title: 'Great arch support and cushioning', comment: 'Provides solid arch support which is rare in lifestyle sneakers. High durability sole.' }
  ],
  craft: [
    { rating: 5, title: 'Exquisite handcrafted artistry!', comment: 'The craftsmanship and attention to detail are breathtaking. You can tell this was made by skilled artisans with genuine passion. Arrived safely with bubble wrap.' },
    { rating: 5, title: 'Stunning home decor centerpiece', comment: 'Adds so much warmth and rustic elegance to our living space. Guests always ask where we got it from. Pure Indian artisanal perfection.' },
    { rating: 4, title: 'Authentic materials and soothing aroma', comment: 'Wonderful natural scent and authentic feel. Beautiful finish and very neatly packaged. A wonderful gift for family.' },
    { rating: 5, title: 'Remarkable Sheesham wood carving', comment: 'The grain of the wood and the intricate brass inlay work are immaculate. High quality hinges and smooth lacquer finish.' },
    { rating: 4, title: 'Beautiful ceramic glaze and sturdy feel', comment: 'The mugs have an ergonomic handle, perfect heat retention for morning filter coffee, and stunning hand-painted florals.' },
    { rating: 5, title: 'Pure handmade charm', comment: 'So grateful to discover Art & Craft on ShopOn. It\'s hard to find authentic handmade heritage pieces like this online.' },
    { rating: 4, title: 'Delicate yet sturdy packaging', comment: 'Fragile item arrived in flawless condition thanks to double-boxed packaging. Looks even more captivating in real life.' },
    { rating: 3, title: 'Lovely handcrafted piece with minor variation', comment: 'Very charming. As expected with handmade crafts there is a slight natural variation from the photo, which adds character.' },
    { rating: 5, title: 'A true heirloom piece', comment: 'The weight, finish, and aesthetic appeal make this feel like something passed down generations. Absolutely delighted.' },
    { rating: 4, title: 'Wonderful soothing ambience', comment: 'Creates a calming atmosphere in the room. The materials used are eco-friendly and burn cleanly. Will reorder!' }
  ],
  gadgets: [
    { rating: 5, title: 'Futuristic design and incredibly functional!', comment: 'Zenith Gadgets really knocked it out of the park with this one. Intuitive controls, flawless build, and looks like something from 2030.' },
    { rating: 5, title: 'Must-have desk accessory!', comment: 'Decluttered my nightstand instantly. Fast wireless charging with zero overheating. The magnetic hold is strong and secure.' },
    { rating: 4, title: 'Fun, nostalgic, and well built', comment: 'Takes me right back to childhood gaming days. Screen is surprisingly bright and battery lasts several hours on a charge.' },
    { rating: 5, title: 'Ambient lighting is mesmerizing', comment: 'The sunset projection and gradient colors completely transform the vibe of my room. App connectivity works like a charm.' },
    { rating: 4, title: 'Smooth flight stabilization and crisp camera', comment: 'Hovering stability is rock solid even in moderate breeze. 4K footage is crisp and the GPS return-to-home works flawlessly.' },
    { rating: 5, title: 'Incredible immersion and spatial audio', comment: 'The audio separation and field of view are unmatched in this price bracket. Extremely light on the face too.' },
    { rating: 4, title: 'High quality lifestyle tech', comment: 'Solid build, USB-C quick charging, and very intuitive. Exactly as demonstrated in the product listing.' },
    { rating: 3, title: 'Good tech, companion manual is brief', comment: 'The hardware works great. Just had to check online for detailed feature instructions, but after that it\'s been smooth.' },
    { rating: 5, title: 'Exceptional gadget, highly recommended', comment: 'Build quality, software performance, and aesthetic look are all 10/10. Great job by Zenith!' },
    { rating: 4, title: 'Durable and futuristic', comment: 'Really satisfied with this purchase. Premium packaging and lightning-fast delivery.' }
  ]
};

function getCategoryTemplateKey(productName, shopName) {
  const p = productName.toLowerCase();
  const s = shopName.toLowerCase();

  if (s.includes('kicks') || p.includes('shoe') || p.includes('sneaker') || p.includes('boot') || p.includes('loafer') || p.includes('trainer')) {
    return 'footwear';
  }
  if (s.includes('craft') || p.includes('craft') || p.includes('art') || p.includes('ceramic') || p.includes('mug') || p.includes('candle') || p.includes('macrame') || p.includes('sheesham') || p.includes('watercolor') || p.includes('ink')) {
    return 'craft';
  }
  if (s.includes('apparel') || p.includes('shirt') || p.includes('tee') || p.includes('jacket') || p.includes('hoodie') || p.includes('trouser') || p.includes('overcoat') || p.includes('briefs')) {
    return 'apparel';
  }
  if (s.includes('zenith') || p.includes('drone') || p.includes('vr') || p.includes('console') || p.includes('toothbrush') || p.includes('dock') || p.includes('lamp')) {
    return 'gadgets';
  }
  return 'electronics';
}

function getRandomDateWithinLastDays(days = 90) {
  const now = new Date();
  const pastMs = now.getTime() - Math.floor(Math.random() * days * 24 * 60 * 60 * 1000);
  return new Date(pastMs);
}

function shuffleArray(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

async function seedCustomersAndReviews() {
  console.log('========================================================');
  console.log('  SEEDING DUMMY CUSTOMER ACCOUNTS & 5-10 REVIEWS EACH   ');
  console.log('========================================================\n');

  // 1. Create or ensure Dummy Customers exist
  console.log('--- 1. Creating/Upserting 15 Realistic Dummy Customers ---');
  const salt = await bcrypt.genSalt(10);
  const defaultHashedPassword = await bcrypt.hash('Customer@123', salt);

  const customerRecords = [];
  for (const c of DUMMY_CUSTOMERS) {
    const user = await prisma.user.upsert({
      where: { email: c.email },
      update: {
        name: c.name,
        phone: c.phone,
        status: 'active',
        role: 'customer'
      },
      create: {
        name: c.name,
        email: c.email,
        password: defaultHashedPassword,
        phone: c.phone,
        status: 'active',
        role: 'customer',
        addresses: {
          create: {
            label: 'Home',
            street: c.street,
            city: c.city,
            state: c.state,
            postalCode: c.postalCode,
            phone: c.phone,
            country: 'India',
            isDefault: true
          }
        }
      }
    });

    customerRecords.push(user);
    console.log(`[Customer Ready] ${user.name} (${user.email}) - ID: ${user.id}`);
  }

  // 2. Fetch all products in site
  console.log('\n--- 2. Fetching All Available Products Across All Shops ---');
  const products = await prisma.product.findMany({
    include: { shop: true }
  });
  console.log(`Found ${products.length} products to review.\n`);

  // 3. For each product, assign 5 to 10 unique reviews from the customer pool
  console.log('--- 3. Generating 5 to 10 Authentic Reviews per Product ---');
  let totalReviewsCreated = 0;
  let totalReviewsUpdated = 0;

  for (const product of products) {
    const templateKey = getCategoryTemplateKey(product.name, product.shop.name);
    const templates = REVIEW_TEMPLATES[templateKey] || REVIEW_TEMPLATES.electronics;

    // Determine review count between 6 and 9 (inclusive, satisfying "5 to 10 review each")
    const desiredCount = Math.floor(6 + Math.random() * 4); // 6, 7, 8, or 9 reviews

    // Shuffle customer pool so different products get different customer reviewers
    const shuffledCustomers = shuffleArray(customerRecords).slice(0, desiredCount);
    const shuffledTemplates = shuffleArray(templates);

    for (let i = 0; i < shuffledCustomers.length; i++) {
      const customer = shuffledCustomers[i];
      const template = shuffledTemplates[i % shuffledTemplates.length];
      const createdAt = getRandomDateWithinLastDays(75);

      const review = await prisma.review.upsert({
        where: {
          productId_customerId: {
            productId: product.id,
            customerId: customer.id
          }
        },
        update: {
          rating: template.rating,
          title: template.title,
          comment: template.comment,
          customerName: customer.name,
          shopId: product.shopId,
          isApproved: true,
          createdAt
        },
        create: {
          productId: product.id,
          shopId: product.shopId,
          customerId: customer.id,
          customerName: customer.name,
          rating: template.rating,
          title: template.title,
          comment: template.comment,
          isApproved: true,
          createdAt
        }
      });

      totalReviewsCreated++;
    }

    // 4. Recompute product rating & reviewCount
    const allProductReviews = await prisma.review.findMany({
      where: { productId: product.id, isApproved: true }
    });
    const avgRating = allProductReviews.reduce((sum, r) => sum + r.rating, 0) / allProductReviews.length;
    const roundedRating = Math.round(avgRating * 10) / 10;

    await prisma.product.update({
      where: { id: product.id },
      data: {
        rating: roundedRating,
        reviewCount: allProductReviews.length
      }
    });

    console.log(`[Product Reviewed] "${product.name.slice(0, 36)}" -> ${allProductReviews.length} reviews | Avg Rating: ★ ${roundedRating} (${product.shop.name})`);
  }

  // 5. Recompute shop rating & reviewCount for all shops
  console.log('\n--- 4. Updating Shop Aggregate Ratings & Review Counts ---');
  const shops = await prisma.shop.findMany();
  for (const shop of shops) {
    const shopReviews = await prisma.review.findMany({
      where: { shopId: shop.id, isApproved: true }
    });

    if (shopReviews.length > 0) {
      const shopAvg = shopReviews.reduce((sum, r) => sum + r.rating, 0) / shopReviews.length;
      const roundedShopRating = Math.round(shopAvg * 10) / 10;

      await prisma.shop.update({
        where: { id: shop.id },
        data: {
          rating: roundedShopRating,
          reviewCount: shopReviews.length
        }
      });

      console.log(`[Shop Rating Updated] "${shop.name}" -> ★ ${roundedShopRating} (${shopReviews.length} total reviews)`);
    }
  }

  const finalReviewCount = await prisma.review.count();
  const finalCustomerCount = await prisma.user.count({ where: { role: 'customer' } });

  console.log('\n========================================================');
  console.log('                 SEEDING COMPLETE!                     ');
  console.log(`  Total Products Reviewed: ${products.length}           `);
  console.log(`  Total Reviews in DB:    ${finalReviewCount}          `);
  console.log(`  Active Customers in DB: ${finalCustomerCount}        `);
  console.log('========================================================\n');
}

seedCustomersAndReviews()
  .catch((err) => {
    console.error('Seeding error:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
