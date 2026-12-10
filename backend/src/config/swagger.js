const swaggerJsDoc = require('swagger-jsdoc');

const swaggerOptions = {
  swaggerDefinition: {
    openapi: '3.0.0',
    info: {
      title: 'ShopOn Multi-Shop E-Commerce API',
      version: '1.0.0',
      description: 'Comprehensive REST API documentation for the ShopOn multi-shop e-commerce platform with multi-tenant shop isolation, parent/child split orders, and role-based access control.',
      contact: {
        name: 'ShopOn Development Team',
        email: 'dev@shopon.com'
      }
    },
    servers: [
      ...(process.env.RENDER_EXTERNAL_URL
        ? [{ url: process.env.RENDER_EXTERNAL_URL, description: 'Render Production Server' }]
        : []),
      {
        url: 'http://localhost:5000',
        description: 'Local Development Server'
      }
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT'
        }
      }
    },
    security: [
      {
        bearerAuth: []
      }
    ]
  },
  apis: ['./src/routes/*.js']
};

module.exports = swaggerJsDoc(swaggerOptions);

