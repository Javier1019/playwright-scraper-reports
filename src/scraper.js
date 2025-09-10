const { chromium } = require('playwright');
const fs = require('fs-extra');
const path = require('path');

class ProductScraper {
  constructor(options = {}) {
    this.options = {
      headless: options.headless ?? true,
      timeout: options.timeout ?? 30000,
      maxRetries: options.maxRetries ?? 3,
      viewport: options.viewport ?? { width: 1920, height: 1080 },
      ...options
    };
    this.browser = null;
    this.context = null;
  }

  async initialize() {
    try {
      this.browser = await chromium.launch({
        headless: this.options.headless,
        args: ['--no-sandbox', '--disable-setuid-sandbox']
      });
      
      this.context = await this.browser.newContext({
        viewport: this.options.viewport,
        userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
      });
      
      console.log('Browser initialized successfully');
    } catch (error) {
      console.error('Failed to initialize browser:', error);
      throw error;
    }
  }

  async scrapeProductPrices(url, selectors = {}) {
    if (!this.context) {
      await this.initialize();
    }

    const page = await this.context.newPage();
    const results = [];

    try {
      console.log(`Scraping products from: ${url}`);
      
      await page.goto(url, { 
        waitUntil: 'networkidle',
        timeout: this.options.timeout 
      });

      // Wait for products to load
      await page.waitForSelector(selectors.productContainer || '.product', { 
        timeout: this.options.timeout 
      });

      // Extract product data
      const products = await page.evaluate((sel) => {
        const productElements = document.querySelectorAll(sel.productContainer || '.product');
        const productData = [];

        productElements.forEach((element, index) => {
          try {
            const nameElement = element.querySelector(sel.name || '.product-name, .title, h3');
            const priceElement = element.querySelector(sel.price || '.price, .product-price, .cost');
            const imageElement = element.querySelector(sel.image || 'img');
            const linkElement = element.querySelector(sel.link || 'a');

            const product = {
              id: index + 1,
              name: nameElement ? nameElement.textContent.trim() : 'N/A',
              price: priceElement ? priceElement.textContent.trim() : 'N/A',
              image: imageElement ? imageElement.src : null,
              link: linkElement ? linkElement.href : null,
              scrapedAt: new Date().toISOString()
            };

            productData.push(product);
          } catch (error) {
            console.warn(`Error extracting product ${index + 1}:`, error);
          }
        });

        return productData;
      }, selectors);

      results.push(...products);
      console.log(`Successfully scraped ${products.length} products`);

    } catch (error) {
      console.error(`Error scraping ${url}:`, error);
      throw error;
    } finally {
      await page.close();
    }

    return results;
  }

  async scrapeMultiplePages(urls, selectors = {}) {
    const allResults = [];
    
    for (const url of urls) {
      try {
        const results = await this.scrapeProductPrices(url, selectors);
        allResults.push(...results);
        
        // Add delay between requests to be respectful
        await new Promise(resolve => setTimeout(resolve, 1000));
      } catch (error) {
        console.error(`Failed to scrape ${url}:`, error);
        // Continue with other URLs
      }
    }

    return allResults;
  }

  async scrapeWithPagination(baseUrl, selectors = {}, maxPages = 5) {
    const allResults = [];
    let currentPage = 1;
    let hasNextPage = true;

    while (hasNextPage && currentPage <= maxPages) {
      try {
        const pageUrl = this.buildPageUrl(baseUrl, currentPage);
        console.log(`Scraping page ${currentPage}: ${pageUrl}`);
        
        const results = await this.scrapeProductPrices(pageUrl, selectors);
        allResults.push(...results);

        // Check if there's a next page
        hasNextPage = results.length > 0;
        currentPage++;

        // Add delay between pages
        await new Promise(resolve => setTimeout(resolve, 2000));
      } catch (error) {
        console.error(`Error scraping page ${currentPage}:`, error);
        hasNextPage = false;
      }
    }

    return allResults;
  }

  buildPageUrl(baseUrl, pageNumber) {
    // Simple pagination logic - can be customized based on site structure
    if (baseUrl.includes('?')) {
      return `${baseUrl}&page=${pageNumber}`;
    } else {
      return `${baseUrl}?page=${pageNumber}`;
    }
  }

  async cleanup() {
    if (this.context) {
      await this.context.close();
    }
    if (this.browser) {
      await this.browser.close();
    }
    console.log('Browser cleanup completed');
  }

  // Utility method to save scraped data
  async saveData(data, filename) {
    const outputDir = path.join(process.cwd(), 'reports');
    await fs.ensureDir(outputDir);
    
    const filepath = path.join(outputDir, filename);
    await fs.writeJson(filepath, data, { spaces: 2 });
    
    console.log(`Data saved to: ${filepath}`);
    return filepath;
  }
}

module.exports = ProductScraper;
