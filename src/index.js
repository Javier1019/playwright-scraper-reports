#!/usr/bin/env node

require('dotenv').config();
const ProductScraper = require('./scraper');
const PDFReportGenerator = require('./reports/pdfGenerator');
const ExcelReportGenerator = require('./reports/excelGenerator');
const fs = require('fs-extra');
const path = require('path');

class ScraperApp {
  constructor() {
    this.scraper = new ProductScraper({
      headless: process.env.HEADLESS === 'true',
      timeout: parseInt(process.env.TIMEOUT) || 30000,
      maxRetries: parseInt(process.env.MAX_RETRIES) || 3,
      viewport: {
        width: parseInt(process.env.VIEWPORT_WIDTH) || 1920,
        height: parseInt(process.env.VIEWPORT_HEIGHT) || 1080
      }
    });

    this.pdfGenerator = new PDFReportGenerator({
      outputDir: process.env.REPORT_OUTPUT_DIR || './reports'
    });

    this.excelGenerator = new ExcelReportGenerator({
      outputDir: process.env.REPORT_OUTPUT_DIR || './reports'
    });
  }

  async run() {
    try {
      console.log('Starting Playwright Scraper and Report Generator...');
      
      // Example configuration - customize based on your target site
      const config = this.getScrapingConfig();
      
      console.log(`Scraping ${config.urls.length} URL(s)...`);
      
      // Scrape products
      const products = await this.scrapeProducts(config);
      
      if (products.length === 0) {
        console.log('No products found. Exiting...');
        return;
      }

      console.log(`Successfully scraped ${products.length} products`);

      // Generate reports
      const reports = await this.generateReports(products, config);
      
      console.log('Reports generated successfully:');
      reports.forEach(report => {
        console.log(`- ${report.type}: ${report.filepath}`);
      });

      // Save raw data
      const dataFile = await this.saveRawData(products);
      console.log(`Raw data saved: ${dataFile}`);

    } catch (error) {
      console.error('Error during scraping:', error);
      process.exit(1);
    } finally {
      await this.scraper.cleanup();
    }
  }

  getScrapingConfig() {
    // Default configuration - customize this for your target website
    return {
      urls: [
        'https://books.toscrape.com/', // Example site for testing
        'https://books.toscrape.com/catalogue/page-2.html'
      ],
      selectors: {
        productContainer: '.product_pod',
        name: 'h3 a',
        price: '.price_color',
        image: 'img',
        link: 'h3 a'
      },
      maxPages: 3,
      metadata: {
        source: 'Books to Scrape',
        totalProducts: 0 // Will be updated after scraping
      }
    };
  }

  async scrapeProducts(config) {
    let allProducts = [];

    if (config.urls.length === 1 && config.maxPages > 1) {
      // Use pagination for single URL
      allProducts = await this.scraper.scrapeWithPagination(
        config.urls[0], 
        config.selectors, 
        config.maxPages
      );
    } else {
      // Scrape multiple URLs
      allProducts = await this.scraper.scrapeMultiplePages(
        config.urls, 
        config.selectors
      );
    }

    // Update metadata
    config.metadata.totalProducts = allProducts.length;

    return allProducts;
  }

  async generateReports(products, config) {
    const reports = [];

    try {
      // Generate PDF report
      const pdfPath = await this.pdfGenerator.generateProductReport(products, config.metadata);
      reports.push({ type: 'PDF', filepath: pdfPath });

      // Generate detailed PDF report
      const detailedPdfPath = await this.pdfGenerator.generateDetailedReport(products, config.metadata);
      reports.push({ type: 'Detailed PDF', filepath: detailedPdfPath });

      // Generate Excel report
      const excelPath = await this.excelGenerator.generateProductReport(products, config.metadata);
      reports.push({ type: 'Excel', filepath: excelPath });

    } catch (error) {
      console.error('Error generating reports:', error);
    }

    return reports;
  }

  async saveRawData(products) {
    const outputDir = process.env.REPORT_OUTPUT_DIR || './reports';
    await fs.ensureDir(outputDir);
    
    const filename = `scraped-data-${new Date().toISOString().split('T')[0]}.json`;
    const filepath = path.join(outputDir, filename);
    
    await fs.writeJson(filepath, products, { spaces: 2 });
    return filepath;
  }

  // Utility method to compare with previous data
  async compareWithPrevious(currentProducts) {
    const outputDir = process.env.REPORT_OUTPUT_DIR || './reports';
    const previousFiles = await fs.readdir(outputDir);
    const previousDataFile = previousFiles
      .filter(file => file.startsWith('scraped-data-') && file.endsWith('.json'))
      .sort()
      .pop();

    if (!previousDataFile) {
      console.log('No previous data found for comparison');
      return null;
    }

    try {
      const previousData = await fs.readJson(path.join(outputDir, previousDataFile));
      const comparisonPath = await this.excelGenerator.generateComparisonReport(
        previousData, 
        currentProducts, 
        { source: 'Price Comparison Report' }
      );
      
      console.log(`Comparison report generated: ${comparisonPath}`);
      return comparisonPath;
    } catch (error) {
      console.error('Error generating comparison report:', error);
      return null;
    }
  }
}

// CLI interface
async function main() {
  const args = process.argv.slice(2);
  const command = args[0];

  const app = new ScraperApp();

  switch (command) {
    case 'scrape':
      await app.run();
      break;
    case 'compare':
      // Load latest data and compare
      const outputDir = process.env.REPORT_OUTPUT_DIR || './reports';
      const files = await fs.readdir(outputDir);
      const latestDataFile = files
        .filter(file => file.startsWith('scraped-data-') && file.endsWith('.json'))
        .sort()
        .pop();
      
      if (latestDataFile) {
        const currentData = await fs.readJson(path.join(outputDir, latestDataFile));
        await app.compareWithPrevious(currentData);
      } else {
        console.log('No data files found for comparison');
      }
      break;
    default:
      console.log('Usage:');
      console.log('  node src/index.js scrape    - Run scraper and generate reports');
      console.log('  node src/index.js compare    - Generate comparison report');
      break;
  }
}

// Run if called directly
if (require.main === module) {
  main().catch(console.error);
}

module.exports = ScraperApp;
