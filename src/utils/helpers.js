const fs = require('fs-extra');
const path = require('path');
const moment = require('moment');

class ScraperHelpers {
  /**
   * Clean and normalize product data
   */
  static cleanProductData(products) {
    return products.map(product => ({
      ...product,
      name: this.cleanText(product.name),
      price: this.cleanPrice(product.price),
      image: this.cleanUrl(product.image),
      link: this.cleanUrl(product.link)
    }));
  }

  /**
   * Clean text content
   */
  static cleanText(text) {
    if (!text) return 'N/A';
    return text.trim().replace(/\s+/g, ' ');
  }

  /**
   * Clean and normalize price
   */
  static cleanPrice(price) {
    if (!price) return 'N/A';
    
    // Remove extra whitespace
    const cleaned = price.trim();
    
    // Extract numeric value for validation
    const numericValue = parseFloat(cleaned.replace(/[^0-9.-]/g, ''));
    
    // Return original if it contains valid price indicators
    if (cleaned.includes('$') || cleaned.includes('€') || cleaned.includes('£') || cleaned.includes('¥')) {
      return cleaned;
    }
    
    // If it's a valid number, add currency symbol
    if (!isNaN(numericValue)) {
      return `$${numericValue.toFixed(2)}`;
    }
    
    return cleaned;
  }

  /**
   * Clean and validate URLs
   */
  static cleanUrl(url) {
    if (!url) return null;
    
    try {
      // Handle relative URLs
      if (url.startsWith('/')) {
        return url;
      }
      
      // Validate absolute URLs
      new URL(url);
      return url;
    } catch (error) {
      return null;
    }
  }

  /**
   * Validate scraped data
   */
  static validateProducts(products) {
    const validProducts = [];
    const invalidProducts = [];

    products.forEach(product => {
      const errors = [];

      if (!product.name || product.name === 'N/A') {
        errors.push('Missing product name');
      }

      if (!product.price || product.price === 'N/A') {
        errors.push('Missing product price');
      }

      if (errors.length === 0) {
        validProducts.push(product);
      } else {
        invalidProducts.push({
          product,
          errors
        });
      }
    });

    return {
      valid: validProducts,
      invalid: invalidProducts,
      total: products.length,
      validCount: validProducts.length,
      invalidCount: invalidProducts.length
    };
  }

  /**
   * Generate data summary
   */
  static generateDataSummary(products) {
    const prices = products
      .map(p => parseFloat(p.price.replace(/[^0-9.-]/g, '')))
      .filter(p => !isNaN(p));

    const summary = {
      totalProducts: products.length,
      productsWithPrices: prices.length,
      averagePrice: prices.length > 0 ? prices.reduce((a, b) => a + b, 0) / prices.length : 0,
      minPrice: prices.length > 0 ? Math.min(...prices) : 0,
      maxPrice: prices.length > 0 ? Math.max(...prices) : 0,
      priceRange: prices.length > 0 ? Math.max(...prices) - Math.min(...prices) : 0,
      scrapedAt: moment().format('YYYY-MM-DD HH:mm:ss'),
      dataQuality: {
        completeness: (products.length > 0 ? (products.filter(p => p.name !== 'N/A').length / products.length) * 100 : 0).toFixed(2) + '%',
        priceValidity: (products.length > 0 ? (prices.length / products.length) * 100 : 0).toFixed(2) + '%'
      }
    };

    return summary;
  }

  /**
   * Save data with backup
   */
  static async saveDataWithBackup(data, filename, outputDir = './reports') {
    await fs.ensureDir(outputDir);
    
    const filepath = path.join(outputDir, filename);
    const backupPath = path.join(outputDir, `backup-${filename}`);
    
    // Create backup if file exists
    if (await fs.pathExists(filepath)) {
      await fs.copy(filepath, backupPath);
    }
    
    // Save new data
    await fs.writeJson(filepath, data, { spaces: 2 });
    
    return {
      filepath,
      backupPath: await fs.pathExists(backupPath) ? backupPath : null
    };
  }

  /**
   * Load previous data for comparison
   */
  static async loadPreviousData(outputDir = './reports', daysBack = 7) {
    try {
      const files = await fs.readdir(outputDir);
      const dataFiles = files
        .filter(file => file.startsWith('scraped-data-') && file.endsWith('.json'))
        .map(file => ({
          filename: file,
          filepath: path.join(outputDir, file),
          date: moment(file.replace('scraped-data-', '').replace('.json', ''))
        }))
        .filter(file => file.date.isValid())
        .sort((a, b) => b.date.diff(a.date));

      // Find the most recent file within the specified days
      const recentFile = dataFiles.find(file => 
        moment().diff(file.date, 'days') <= daysBack
      );

      if (recentFile) {
        const data = await fs.readJson(recentFile.filepath);
        return {
          data,
          filename: recentFile.filename,
          date: recentFile.date.format('YYYY-MM-DD HH:mm:ss')
        };
      }

      return null;
    } catch (error) {
      console.error('Error loading previous data:', error);
      return null;
    }
  }

  /**
   * Format data for different output formats
   */
  static formatForCSV(products) {
    const headers = ['ID', 'Name', 'Price', 'Image URL', 'Product Link', 'Scraped At'];
    const rows = products.map(product => [
      product.id,
      product.name,
      product.price,
      product.image || '',
      product.link || '',
      moment(product.scrapedAt).format('YYYY-MM-DD HH:mm:ss')
    ]);

    return [headers, ...rows];
  }

  /**
   * Create data export in multiple formats
   */
  static async exportData(products, outputDir = './reports', prefix = 'export') {
    await fs.ensureDir(outputDir);
    
    const timestamp = moment().format('YYYY-MM-DD-HH-mm-ss');
    const exports = {};

    // JSON export
    const jsonFile = path.join(outputDir, `${prefix}-${timestamp}.json`);
    await fs.writeJson(jsonFile, products, { spaces: 2 });
    exports.json = jsonFile;

    // CSV export
    const csvData = this.formatForCSV(products);
    const csvContent = csvData.map(row => row.map(cell => `"${cell}"`).join(',')).join('\n');
    const csvFile = path.join(outputDir, `${prefix}-${timestamp}.csv`);
    await fs.writeFile(csvFile, csvContent);
    exports.csv = csvFile;

    return exports;
  }

  /**
   * Monitor scraping performance
   */
  static createPerformanceMonitor() {
    const startTime = Date.now();
    const metrics = {
      startTime,
      pagesScraped: 0,
      productsFound: 0,
      errors: 0,
      retries: 0
    };

    return {
      metrics,
      recordPageScraped: () => metrics.pagesScraped++,
      recordProductsFound: (count) => metrics.productsFound += count,
      recordError: () => metrics.errors++,
      recordRetry: () => metrics.retries++,
      getReport: () => ({
        ...metrics,
        duration: Date.now() - startTime,
        productsPerPage: metrics.pagesScraped > 0 ? metrics.productsFound / metrics.pagesScraped : 0,
        errorRate: metrics.pagesScraped > 0 ? (metrics.errors / metrics.pagesScraped) * 100 : 0
      })
    };
  }

  /**
   * Generate scraping log
   */
  static async generateScrapingLog(performanceReport, outputDir = './reports') {
    await fs.ensureDir(outputDir);
    
    const logEntry = {
      timestamp: moment().format('YYYY-MM-DD HH:mm:ss'),
      performance: performanceReport,
      summary: {
        duration: `${performanceReport.duration}ms`,
        pagesPerSecond: performanceReport.duration > 0 ? (performanceReport.pagesScraped / (performanceReport.duration / 1000)).toFixed(2) : 0,
        productsPerSecond: performanceReport.duration > 0 ? (performanceReport.productsFound / (performanceReport.duration / 1000)).toFixed(2) : 0
      }
    };

    const logFile = path.join(outputDir, 'scraping-log.json');
    
    let logs = [];
    if (await fs.pathExists(logFile)) {
      logs = await fs.readJson(logFile);
    }
    
    logs.push(logEntry);
    
    // Keep only last 100 log entries
    if (logs.length > 100) {
      logs = logs.slice(-100);
    }
    
    await fs.writeJson(logFile, logs, { spaces: 2 });
    
    return logFile;
  }
}

module.exports = ScraperHelpers;
