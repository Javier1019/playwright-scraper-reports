// Pre-configured site selectors for common e-commerce sites
// Add your own configurations here

const siteConfigs = {
  'books-toscrape': {
    name: 'Books to Scrape',
    baseUrl: 'https://books.toscrape.com/',
    selectors: {
      productContainer: '.product_pod',
      name: 'h3 a',
      price: '.price_color',
      image: 'img',
      link: 'h3 a'
    },
    pagination: {
      type: 'url',
      pattern: '?page={page}',
      maxPages: 5
    }
  },

  'example-store': {
    name: 'Example Store',
    baseUrl: 'https://example-store.com',
    selectors: {
      productContainer: '.product-item',
      name: '.product-title',
      price: '.product-price',
      image: '.product-image img',
      link: '.product-link'
    },
    pagination: {
      type: 'url',
      pattern: '/page/{page}',
      maxPages: 10
    }
  },

  'generic-amazon': {
    name: 'Amazon (Generic)',
    baseUrl: 'https://amazon.com',
    selectors: {
      productContainer: '[data-component-type="s-search-result"]',
      name: 'h2 a span',
      price: '.a-price-whole',
      image: '.s-image',
      link: 'h2 a'
    },
    pagination: {
      type: 'url',
      pattern: '&page={page}',
      maxPages: 5
    }
  },

  'generic-ebay': {
    name: 'eBay (Generic)',
    baseUrl: 'https://ebay.com',
    selectors: {
      productContainer: '.s-item',
      name: '.s-item__title',
      price: '.s-item__price',
      image: '.s-item__image img',
      link: '.s-item__link'
    },
    pagination: {
      type: 'url',
      pattern: '&_pgn={page}',
      maxPages: 5
    }
  }
};

// Helper function to get configuration by site name
function getSiteConfig(siteName) {
  const config = siteConfigs[siteName];
  if (!config) {
    throw new Error(`Site configuration not found: ${siteName}`);
  }
  return config;
}

// Helper function to list available sites
function getAvailableSites() {
  return Object.keys(siteConfigs);
}

// Helper function to build URLs for pagination
function buildPaginationUrls(baseConfig, maxPages = null) {
  const config = baseConfig;
  const max = maxPages || config.pagination.maxPages;
  const urls = [];

  for (let page = 1; page <= max; page++) {
    let url = config.baseUrl;
    
    if (config.pagination.type === 'url') {
      url += config.pagination.pattern.replace('{page}', page);
    }
    
    urls.push(url);
  }

  return urls;
}

module.exports = {
  siteConfigs,
  getSiteConfig,
  getAvailableSites,
  buildPaginationUrls
};
