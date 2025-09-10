#!/usr/bin/env node

require('dotenv').config();
const ProductScraper = require('./scraper');
const { getSiteConfig, buildPaginationUrls } = require('./config/sites');

async function testScraper() {
  console.log('Testing Playwright Scraper...');
  
  const scraper = new ProductScraper({
    headless: false, // Show browser for testing
    timeout: 30000
  });

  try {
    // Test with Books to Scrape (a safe testing site)
    const config = getSiteConfig('books-toscrape');
    console.log(`Testing with: ${config.name}`);
    
    // Test single page scraping
    console.log('\n1. Testing single page scraping...');
    const singlePageResults = await scraper.scrapeProductPrices(
      config.baseUrl, 
      config.selectors
    );
    
    console.log(`Found ${singlePageResults.length} products on first page`);
    if (singlePageResults.length > 0) {
      console.log('Sample product:', singlePageResults[0]);
    }

    // Test pagination
    console.log('\n2. Testing pagination...');
    const paginationResults = await scraper.scrapeWithPagination(
      config.baseUrl,
      config.selectors,
      2 // Test with 2 pages
    );
    
    console.log(`Found ${paginationResults.length} products across 2 pages`);

    // Test multiple URLs
    console.log('\n3. Testing multiple URLs...');
    const urls = buildPaginationUrls(config, 2);
    const multiUrlResults = await scraper.scrapeMultiplePages(urls, config.selectors);
    
    console.log(`Found ${multiUrlResults.length} products from multiple URLs`);

    // Save test data
    console.log('\n4. Saving test data...');
    const testDataFile = await scraper.saveData(multiUrlResults, 'test-data.json');
    console.log(`Test data saved to: ${testDataFile}`);

    console.log('\nTest completed successfully!');

  } catch (error) {
    console.error('Test failed:', error);
  } finally {
    await scraper.cleanup();
  }
}

// Run test if called directly
if (require.main === module) {
  testScraper().catch(console.error);
}

module.exports = testScraper;
