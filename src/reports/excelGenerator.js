const ExcelJS = require('exceljs');
const fs = require('fs-extra');
const path = require('path');
const moment = require('moment');

class ExcelReportGenerator {
  constructor(options = {}) {
    this.options = {
      outputDir: options.outputDir || './reports',
      ...options
    };
  }

  async generateProductReport(products, metadata = {}) {
    const workbook = new ExcelJS.Workbook();
    
    // Set workbook properties
    workbook.creator = 'Playwright Scraper';
    workbook.created = new Date();
    workbook.modified = new Date();

    // Create main worksheet
    const worksheet = workbook.addWorksheet('Product Report');
    
    // Set column headers
    worksheet.columns = [
      { header: 'ID', key: 'id', width: 10 },
      { header: 'Product Name', key: 'name', width: 50 },
      { header: 'Price', key: 'price', width: 20 },
      { header: 'Image URL', key: 'image', width: 60 },
      { header: 'Product Link', key: 'link', width: 60 },
      { header: 'Scraped At', key: 'scrapedAt', width: 25 }
    ];

    // Style the header row
    worksheet.getRow(1).font = { bold: true };
    worksheet.getRow(1).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFE0E0E0' }
    };

    // Add data rows
    products.forEach(product => {
      worksheet.addRow({
        id: product.id,
        name: product.name,
        price: product.price,
        image: product.image || '',
        link: product.link || '',
        scrapedAt: moment(product.scrapedAt).format('YYYY-MM-DD HH:mm:ss')
      });
    });

    // Add summary sheet
    const summarySheet = workbook.addWorksheet('Summary');
    
    // Add summary data
    summarySheet.columns = [
      { header: 'Metric', key: 'metric', width: 30 },
      { header: 'Value', key: 'value', width: 20 }
    ];

    summarySheet.getRow(1).font = { bold: true };
    summarySheet.getRow(1).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFE0E0E0' }
    };

    // Calculate statistics
    const prices = products
      .map(p => parseFloat(p.price.replace(/[^0-9.-]/g, '')))
      .filter(p => !isNaN(p));

    const summaryData = [
      { metric: 'Total Products', value: products.length },
      { metric: 'Products with Valid Prices', value: prices.length },
      { metric: 'Average Price', value: prices.length > 0 ? `$${(prices.reduce((a, b) => a + b, 0) / prices.length).toFixed(2)}` : 'N/A' },
      { metric: 'Minimum Price', value: prices.length > 0 ? `$${Math.min(...prices).toFixed(2)}` : 'N/A' },
      { metric: 'Maximum Price', value: prices.length > 0 ? `$${Math.max(...prices).toFixed(2)}` : 'N/A' },
      { metric: 'Report Generated', value: moment().format('YYYY-MM-DD HH:mm:ss') }
    ];

    if (metadata.source) {
      summaryData.push({ metric: 'Data Source', value: metadata.source });
    }

    summaryData.forEach(row => {
      summarySheet.addRow(row);
    });

    // Add charts sheet
    if (prices.length > 0) {
      const chartsSheet = workbook.addWorksheet('Charts');
      
      // Prepare data for price distribution
      const priceRanges = this.calculatePriceRanges(prices);
      
      chartsSheet.columns = [
        { header: 'Price Range', key: 'range', width: 20 },
        { header: 'Count', key: 'count', width: 15 }
      ];

      chartsSheet.getRow(1).font = { bold: true };
      chartsSheet.getRow(1).fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FFE0E0E0' }
      };

      priceRanges.forEach(range => {
        chartsSheet.addRow(range);
      });

      // Add a bar chart
      const chart = chartsSheet.addChart({
        type: 'column',
        name: 'Price Distribution',
        title: 'Product Price Distribution',
        renderTo: 'E2',
        width: 480,
        height: 300
      });

      chart.addSeries({
        name: 'Price Distribution',
        categories: `Charts!A2:A${priceRanges.length + 1}`,
        values: `Charts!B2:B${priceRanges.length + 1}`
      });
    }

    // Save the Excel file
    await fs.ensureDir(this.options.outputDir);
    const filename = `product-report-${moment().format('YYYY-MM-DD-HH-mm-ss')}.xlsx`;
    const filepath = path.join(this.options.outputDir, filename);
    
    await workbook.xlsx.writeFile(filepath);
    console.log(`Excel report generated: ${filepath}`);
    
    return filepath;
  }

  calculatePriceRanges(prices) {
    if (prices.length === 0) return [];

    const min = Math.min(...prices);
    const max = Math.max(...prices);
    const range = max - min;
    const bucketSize = Math.max(1, Math.ceil(range / 10));

    const ranges = [];
    for (let i = 0; i < 10; i++) {
      const start = min + (i * bucketSize);
      const end = start + bucketSize;
      const count = prices.filter(p => p >= start && p < end).length;
      
      if (count > 0) {
        ranges.push({
          range: `$${start.toFixed(2)} - $${end.toFixed(2)}`,
          count: count
        });
      }
    }

    return ranges;
  }

  async generateComparisonReport(productsBefore, productsAfter, metadata = {}) {
    const workbook = new ExcelJS.Workbook();
    
    workbook.creator = 'Playwright Scraper';
    workbook.created = new Date();

    // Create comparison worksheet
    const worksheet = workbook.addWorksheet('Price Comparison');
    
    worksheet.columns = [
      { header: 'Product Name', key: 'name', width: 40 },
      { header: 'Previous Price', key: 'previousPrice', width: 20 },
      { header: 'Current Price', key: 'currentPrice', width: 20 },
      { header: 'Price Change', key: 'priceChange', width: 20 },
      { header: 'Change %', key: 'changePercent', width: 15 },
      { header: 'Status', key: 'status', width: 15 }
    ];

    // Style headers
    worksheet.getRow(1).font = { bold: true };
    worksheet.getRow(1).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFE0E0E0' }
    };

    // Compare products
    const comparisonData = this.compareProducts(productsBefore, productsAfter);
    
    comparisonData.forEach(row => {
      worksheet.addRow(row);
    });

    // Add conditional formatting for price changes
    worksheet.eachRow((row, rowNumber) => {
      if (rowNumber > 1) {
        const changePercent = row.getCell('changePercent').value;
        if (changePercent && changePercent < 0) {
          row.getCell('changePercent').font = { color: { argb: 'FF008000' } }; // Green for decrease
        } else if (changePercent && changePercent > 0) {
          row.getCell('changePercent').font = { color: { argb: 'FFFF0000' } }; // Red for increase
        }
      }
    });

    // Save comparison report
    await fs.ensureDir(this.options.outputDir);
    const filename = `price-comparison-${moment().format('YYYY-MM-DD-HH-mm-ss')}.xlsx`;
    const filepath = path.join(this.options.outputDir, filename);
    
    await workbook.xlsx.writeFile(filepath);
    console.log(`Comparison Excel report generated: ${filepath}`);
    
    return filepath;
  }

  compareProducts(productsBefore, productsAfter) {
    const comparison = [];
    const beforeMap = new Map(productsBefore.map(p => [p.name, p]));
    const afterMap = new Map(productsAfter.map(p => [p.name, p]));

    // Find all unique product names
    const allNames = new Set([...beforeMap.keys(), ...afterMap.keys()]);

    allNames.forEach(name => {
      const before = beforeMap.get(name);
      const after = afterMap.get(name);
      
      let row = { name };
      
      if (before && after) {
        const beforePrice = parseFloat(before.price.replace(/[^0-9.-]/g, ''));
        const afterPrice = parseFloat(after.price.replace(/[^0-9.-]/g, ''));
        
        if (!isNaN(beforePrice) && !isNaN(afterPrice)) {
          const change = afterPrice - beforePrice;
          const changePercent = (change / beforePrice) * 100;
          
          row.previousPrice = before.price;
          row.currentPrice = after.price;
          row.priceChange = change > 0 ? `+$${change.toFixed(2)}` : `$${change.toFixed(2)}`;
          row.changePercent = `${changePercent.toFixed(2)}%`;
          row.status = change > 0 ? 'Increased' : change < 0 ? 'Decreased' : 'No Change';
        } else {
          row.previousPrice = before.price;
          row.currentPrice = after.price;
          row.priceChange = 'N/A';
          row.changePercent = 'N/A';
          row.status = 'Price Parse Error';
        }
      } else if (before && !after) {
        row.previousPrice = before.price;
        row.currentPrice = 'N/A';
        row.priceChange = 'N/A';
        row.changePercent = 'N/A';
        row.status = 'Removed';
      } else if (!before && after) {
        row.previousPrice = 'N/A';
        row.currentPrice = after.price;
        row.priceChange = 'N/A';
        row.changePercent = 'N/A';
        row.status = 'New Product';
      }
      
      comparison.push(row);
    });

    return comparison;
  }
}

module.exports = ExcelReportGenerator;
