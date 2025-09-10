#!/usr/bin/env node

// Example: Custom scraper for a specific website
require('dotenv').config();
const ProductScraper = require('../src/scraper');
const PDFReportGenerator = require('../src/reports/pdfGenerator');
const ExcelReportGenerator = require('../src/reports/excelGenerator');

async function customScrapingExample() {
  console.log('Custom Scraping Example');
  console.log('======================');

  const scraper = new ProductScraper({
    headless: true,
    timeout: 30000,
    viewport: { width: 1920, height: 1080 }
  });

  const pdfGenerator = new PDFReportGenerator();
  const excelGenerator = new ExcelReportGenerator();

  try {
    // Example: Scraping a custom website
    const customConfig = {
      urls: [
        'https://books.toscrape.com/',
        'https://books.toscrape.com/catalogue/page-2.html'
      ],
      selectors: {
        productContainer: '.product_pod',
        name: 'h3 a',
        price: '.price_color',
        image: 'img',
        link: 'h3 a'
      }
    };

    console.log('Scraping custom website...');
    
    // Scrape products
    const products = await scraper.scrapeMultiplePages(
      customConfig.urls, 
      customConfig.selectors
    );

    console.log(`Scraped ${products.length} products`);

    if (products.length > 0) {
      // Generate custom reports
      console.log('Generating reports...');
      
      const pdfPath = await pdfGenerator.generateProductReport(products, {
        source: 'Custom Website Scrape',
        totalProducts: products.length
      });

      const excelPath = await excelGenerator.generateProductReport(products, {
        source: 'Custom Website Scrape',
        totalProducts: products.length
      });

      console.log(`Reports generated:`);
      console.log(`- PDF: ${pdfPath}`);
      console.log(`- Excel: ${excelPath}`);

      // Show sample data
      console.log('\nSample products:');
      products.slice(0, 3).forEach((product, index) => {
        console.log(`${index + 1}. ${product.name} - ${product.price}`);
      });
    }

  } catch (error) {
    console.error('Error in custom scraping:', error);
  } finally {
    await scraper.cleanup();
  }
}

// Example: Price monitoring over time
async function priceMonitoringExample() {
  console.log('\nPrice Monitoring Example');
  console.log('=========================');

  const scraper = new ProductScraper();
  const excelGenerator = new ExcelReportGenerator();

  try {
    // Simulate previous data (in real scenario, this would be loaded from file)
    const previousProducts = [
      {
        id: 1,
        name: 'A Light in the Attic',
        price: '£51.77',
        scrapedAt: '2023-12-01T10:00:00.000Z'
      },
      {
        id: 2,
        name: 'Tipping the Velvet',
        price: '£53.74',
        scrapedAt: '2023-12-01T10:00:00.000Z'
      }
    ];

    // Scrape current prices
    const currentProducts = await scraper.scrapeProductPrices(
      'https://books.toscrape.com/',
      {
        productContainer: '.product_pod',
        name: 'h3 a',
        price: '.price_color',
        image: 'img',
        link: 'h3 a'
      }
    );

    // Generate comparison report
    const comparisonPath = await excelGenerator.generateComparisonReport(
      previousProducts,
      currentProducts,
      { source: 'Price Monitoring Report' }
    );

    console.log(`Price comparison report generated: ${comparisonPath}`);

  } catch (error) {
    console.error('Error in price monitoring:', error);
  } finally {
    await scraper.cleanup();
  }
}

// Example: Scheduled scraping
async function scheduledScrapingExample() {
  console.log('\nScheduled Scraping Example');
  console.log('=========================');

  const scraper = new ProductScraper();

  try {
    // This would typically be run on a schedule (cron job, etc.)
    console.log('Running scheduled scrape...');
    
    const products = await scraper.scrapeProductPrices(
      'https://books.toscrape.com/',
      {
        productContainer: '.product_pod',
        name: 'h3 a',
        price: '.price_color',
        image: 'img',
        link: 'h3 a'
      }
    );

    // Save with timestamp
    const timestamp = new Date().toISOString().split('T')[0];
    const filename = `scheduled-scrape-${timestamp}.json`;
    await scraper.saveData(products, filename);

    console.log(`Scheduled scrape completed. Data saved to: ${filename}`);

  } catch (error) {
    console.error('Error in scheduled scraping:', error);
  } finally {
    await scraper.cleanup();
  }
}

// Run examples if called directly
if (require.main === module) {
  const example = process.argv[2];
  
  switch (example) {
    case 'custom':
      customScrapingExample().catch(console.error);
      break;
    case 'monitoring':
      priceMonitoringExample().catch(console.error);
      break;
    case 'scheduled':
      scheduledScrapingExample().catch(console.error);
      break;
    default:
      console.log('Available examples:');
      console.log('  node examples/custom-scraper.js custom     - Custom website scraping');
      console.log('  node examples/custom-scraper.js monitoring - Price monitoring');
      console.log('  node examples/custom-scraper.js scheduled  - Scheduled scraping');
      break;
  }
}

module.exports = {
  customScrapingExample,
  priceMonitoringExample,
  scheduledScrapingExample
};
