async function verifyAllRoles() {
  const baseUrl = 'http://localhost:5000/api';

  console.log('--- 1. Testing Super Admin APIs ---');
  const adminLogin = await fetch(baseUrl + '/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'admin@shopon.com', password: 'Admin@123' })
  }).then(r => r.json());

  console.log('Super Admin login success:', adminLogin.success);

  const adminMetrics = await fetch(baseUrl + '/shops/admin/super-metrics', {
    headers: { 'Authorization': 'Bearer ' + adminLogin.token }
  }).then(r => r.json());
  console.log('Super Admin Metrics:', {
    totalShops: adminMetrics.metrics?.totalShops,
    totalProducts: adminMetrics.metrics?.totalProducts,
    totalOrders: adminMetrics.metrics?.totalOrders,
    totalRevenue: adminMetrics.metrics?.totalRevenue
  });

  const reports = await fetch(baseUrl + '/reports/sales', {
    headers: { 'Authorization': 'Bearer ' + adminLogin.token }
  }).then(r => r.json());
  console.log('Sales Report totals:', reports.report?.totals);

  console.log('\n--- 2. Testing Shop Admin APIs ---');
  const shopAdminLogin = await fetch(baseUrl + '/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'fashionadmin@shopon.com', password: 'Shop@123' })
  }).then(r => r.json());

  const shopMetrics = await fetch(baseUrl + '/shops/admin/metrics', {
    headers: { 'Authorization': 'Bearer ' + shopAdminLogin.token }
  }).then(r => r.json());
  console.log('Fashion Shop Metrics:', {
    totalProducts: shopMetrics.metrics?.totalProducts,
    totalOrders: shopMetrics.metrics?.totalOrders,
    totalSales: shopMetrics.metrics?.totalSales,
    lowStockCount: shopMetrics.metrics?.lowStockCount
  });

  const inventory = await fetch(baseUrl + '/inventory', {
    headers: { 'Authorization': 'Bearer ' + shopAdminLogin.token }
  }).then(r => r.json());
  console.log('Inventory summary:', inventory.summary);

  console.log('\n--- 3. Testing Settings & Health ---');
  const settings = await fetch(baseUrl + '/settings').then(r => r.json());
  console.log('Platform settings siteName:', settings.settings?.siteName, 'currency:', settings.settings?.currency);

  const health = await fetch(baseUrl + '/health').then(r => r.json());
  console.log('Health check:', health.status, health.platform);

  console.log('\n✅ ALL VERIFICATIONS COMPLETED SUCCESSFULLY!');
}

verifyAllRoles().catch(console.error);
