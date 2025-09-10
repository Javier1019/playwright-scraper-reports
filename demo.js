#!/usr/bin/env node

/**
 * Demo script showcasing the complete Playwright Scraper Reports workflow
 * This demonstrates automation beyond just testing
 */

require('dotenv').config();
const ProductScraper = require('./src/scraper');
const PDFReportGenerator = require('./src/reports/pdfGenerator');
const ExcelReportGenerator = require('./src/reports/excelGenerator');
const ScraperHelpers = require('./src/utils/helpers');
const { getSiteConfig } = require('./src/config/sites');

async function runDemo() {
  console.log('Playwright Scraper Reports - Demo');
  console.log('=================================');
  console.log('This demo showcases web scraping and report generation');
  console.log('');

  // Initialize components
  const scraper = new ProductScraper({
    headless: process.env.HEADLESS !== 'false',
    timeout: 30000
  });

  const pdfGenerator = new PDFReportGenerator();
  const excelGenerator = new ExcelReportGenerator();
  const performanceMonitor = ScraperHelpers.createPerformanceMonitor();

  try {
    // Step 1: Configure scraping
    console.log('Step 1: Configuring scraper...');
    const config = getSiteConfig('books-toscrape');
    console.log(`Target: ${config.name}`);
    console.log(`URL: ${config.baseUrl}`);
    console.log('');

    // Step 2: Scrape products
    console.log('Step 2: Scraping products...');
    performanceMonitor.recordPageScraped();
    
    const products = await scraper.scrapeProductPrices(
      config.baseUrl,
      config.selectors
    );

    performanceMonitor.recordProductsFound(products.length);
    console.log(`Found ${products.length} products`);
    console.log('');

    if (products.length === 0) {
      console.log('No products found. Demo cannot continue.');
      return;
    }

    // Step 3: Clean and validate data
    console.log('Step 3: Processing data...');
    const cleanedProducts = ScraperHelpers.cleanProductData(products);
    const validation = ScraperHelpers.validateProducts(cleanedProducts);
    const summary = ScraperHelpers.generateDataSummary(cleanedProducts);

    console.log(`Valid products: ${validation.validCount}/${validation.total}`);
    console.log(`Data completeness: ${summary.dataQuality.completeness}`);
    console.log(`Price validity: ${summary.dataQuality.priceValidity}`);
    console.log('');

    // Step 4: Generate reports
    console.log('Step 4: Generating reports...');
    
    // PDF Report
    const pdfPath = await pdfGenerator.generateProductReport(
      validation.valid,
      {
        source: config.name,
        totalProducts: validation.validCount,
        summary: summary
      }
    );
    console.log(`PDF report: ${pdfPath}`);

    // Excel Report
    const excelPath = await excelGenerator.generateProductReport(
      validation.valid,
      {
        source: config.name,
        totalProducts: validation.validCount,
        summary: summary
      }
    );
    console.log(`Excel report: ${excelPath}`);

    // Detailed PDF Report
    const detailedPdfPath = await pdfGenerator.generateDetailedReport(
      validation.valid,
      {
        source: config.name,
        totalProducts: validation.validCount
      }
    );
    console.log(`Detailed PDF report: ${detailedPdfPath}`);
    console.log('');

    // Step 5: Export data
    console.log('Step 5: Exporting data...');
    const exports = await ScraperHelpers.exportData(validation.valid);
    console.log(`JSON export: ${exports.json}`);
    console.log(`CSV export: ${exports.csv}`);
    console.log('');

    // Step 6: Performance report
    console.log('Step 6: Performance metrics...');
    const perfReport = performanceMonitor.getReport();
    console.log(`Duration: ${perfReport.duration}ms`);
    console.log(`Products per page: ${perfReport.productsPerPage.toFixed(2)}`);
    console.log(`Error rate: ${perfReport.errorRate.toFixed(2)}%`);
    console.log('');

    // Step 7: Generate scraping log
    const logFile = await ScraperHelpers.generateScrapingLog(perfReport);
    console.log(`Scraping log: ${logFile}`);
    console.log('');

    // Step 8: Show sample data
    console.log('Step 8: Sample products:');
    validation.valid.slice(0, 3).forEach((product, index) => {
      console.log(`${index + 1}. ${product.name} - ${product.price}`);
    });
    console.log('');

    console.log('Demo completed successfully!');
    console.log('Check the reports/ directory for generated files.');

  } catch (error) {
    console.error('Demo failed:', error);
    performanceMonitor.recordError();
  } finally {
    await scraper.cleanup();
  }
}

// Price monitoring demo
async function priceMonitoringDemo() {
  console.log('\nPrice Monitoring Demo');
  console.log('=====================');

  const scraper = new ProductScraper();
  const excelGenerator = new ExcelReportGenerator();

  try {
    // Simulate previous data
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
    const config = getSiteConfig('books-toscrape');
    const currentProducts = await scraper.scrapeProductPrices(
      config.baseUrl,
      config.selectors
    );

    // Generate comparison report
    const comparisonPath = await excelGenerator.generateComparisonReport(
      previousProducts,
      currentProducts.slice(0, 2), // Compare first 2 products
      { source: 'Price Monitoring Demo' }
    );

    console.log(`Price comparison report: ${comparisonPath}`);

  } catch (error) {
    console.error('Price monitoring demo failed:', error);
  } finally {
    await scraper.cleanup();
  }
}

// Run demos
async function main() {
  const demo = process.argv[2];

  switch (demo) {
    case 'full':
      await runDemo();
      break;
    case 'monitoring':
      await priceMonitoringDemo();
      break;
    default:
      console.log('Available demos:');
      console.log('  node demo.js full        - Complete scraping and reporting demo');
      console.log('  node demo.js monitoring - Price monitoring demo');
      break;
  }
}

if (require.main === module) {
  main().catch(console.error);
}

module.exports = { runDemo, priceMonitoringDemo };
