const jsPDF = require('jspdf');
const fs = require('fs-extra');
const path = require('path');
const moment = require('moment');

class PDFReportGenerator {
  constructor(options = {}) {
    this.options = {
      outputDir: options.outputDir || './reports',
      fontSize: options.fontSize || 12,
      pageMargin: options.pageMargin || 20,
      ...options
    };
  }

  async generateProductReport(products, metadata = {}) {
    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const margin = this.options.pageMargin;
    let yPosition = margin;

    // Header
    doc.setFontSize(20);
    doc.setFont(undefined, 'bold');
    doc.text('Product Price Report', margin, yPosition);
    yPosition += 15;

    // Metadata
    doc.setFontSize(10);
    doc.setFont(undefined, 'normal');
    doc.text(`Generated: ${moment().format('YYYY-MM-DD HH:mm:ss')}`, margin, yPosition);
    yPosition += 8;
    
    if (metadata.totalProducts) {
      doc.text(`Total Products: ${metadata.totalProducts}`, margin, yPosition);
      yPosition += 8;
    }
    
    if (metadata.source) {
      doc.text(`Source: ${metadata.source}`, margin, yPosition);
      yPosition += 8;
    }

    yPosition += 10;

    // Table headers
    doc.setFontSize(12);
    doc.setFont(undefined, 'bold');
    const headers = ['ID', 'Product Name', 'Price', 'Scraped At'];
    const colWidths = [15, 80, 40, 50];
    let xPosition = margin;

    // Draw header background
    doc.setFillColor(240, 240, 240);
    doc.rect(margin, yPosition - 5, pageWidth - 2 * margin, 10, 'F');

    // Draw headers
    headers.forEach((header, index) => {
      doc.text(header, xPosition, yPosition);
      xPosition += colWidths[index];
    });

    yPosition += 15;

    // Product data
    doc.setFontSize(10);
    doc.setFont(undefined, 'normal');
    
    products.forEach((product, index) => {
      // Check if we need a new page
      if (yPosition > pageHeight - 30) {
        doc.addPage();
        yPosition = margin;
      }

      xPosition = margin;
      
      // Product ID
      doc.text(product.id.toString(), xPosition, yPosition);
      xPosition += colWidths[0];

      // Product Name (truncate if too long)
      const name = product.name.length > 50 ? product.name.substring(0, 47) + '...' : product.name;
      doc.text(name, xPosition, yPosition);
      xPosition += colWidths[1];

      // Price
      doc.text(product.price, xPosition, yPosition);
      xPosition += colWidths[2];

      // Scraped date
      const scrapedDate = moment(product.scrapedAt).format('MM/DD HH:mm');
      doc.text(scrapedDate, xPosition, yPosition);

      yPosition += 8;
    });

    // Summary section
    yPosition += 10;
    if (yPosition > pageHeight - 50) {
      doc.addPage();
      yPosition = margin;
    }

    doc.setFontSize(12);
    doc.setFont(undefined, 'bold');
    doc.text('Summary', margin, yPosition);
    yPosition += 10;

    doc.setFontSize(10);
    doc.setFont(undefined, 'normal');
    
    // Calculate price statistics
    const prices = products
      .map(p => parseFloat(p.price.replace(/[^0-9.-]/g, '')))
      .filter(p => !isNaN(p));
    
    if (prices.length > 0) {
      const avgPrice = prices.reduce((a, b) => a + b, 0) / prices.length;
      const minPrice = Math.min(...prices);
      const maxPrice = Math.max(...prices);

      doc.text(`Average Price: $${avgPrice.toFixed(2)}`, margin, yPosition);
      yPosition += 8;
      doc.text(`Price Range: $${minPrice.toFixed(2)} - $${maxPrice.toFixed(2)}`, margin, yPosition);
      yPosition += 8;
      doc.text(`Products with Valid Prices: ${prices.length}/${products.length}`, margin, yPosition);
    }

    // Save the PDF
    await fs.ensureDir(this.options.outputDir);
    const filename = `product-report-${moment().format('YYYY-MM-DD-HH-mm-ss')}.pdf`;
    const filepath = path.join(this.options.outputDir, filename);
    
    doc.save(filepath);
    console.log(`PDF report generated: ${filepath}`);
    
    return filepath;
  }

  async generateDetailedReport(products, metadata = {}) {
    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const margin = this.options.pageMargin;
    let yPosition = margin;

    // Title page
    doc.setFontSize(24);
    doc.setFont(undefined, 'bold');
    doc.text('Detailed Product Analysis Report', margin, yPosition);
    yPosition += 20;

    doc.setFontSize(12);
    doc.setFont(undefined, 'normal');
    doc.text(`Generated on: ${moment().format('MMMM Do YYYY, h:mm:ss a')}`, margin, yPosition);
    yPosition += 10;
    
    if (metadata.source) {
      doc.text(`Data Source: ${metadata.source}`, margin, yPosition);
      yPosition += 10;
    }

    // Add new page for detailed data
    doc.addPage();
    yPosition = margin;

    // Detailed product information
    doc.setFontSize(16);
    doc.setFont(undefined, 'bold');
    doc.text('Product Details', margin, yPosition);
    yPosition += 15;

    doc.setFontSize(10);
    doc.setFont(undefined, 'normal');

    products.forEach((product, index) => {
      if (yPosition > pageHeight - 60) {
        doc.addPage();
        yPosition = margin;
      }

      // Product header
      doc.setFont(undefined, 'bold');
      doc.text(`Product ${product.id}: ${product.name}`, margin, yPosition);
      yPosition += 8;

      doc.setFont(undefined, 'normal');
      doc.text(`Price: ${product.price}`, margin, yPosition);
      yPosition += 6;
      
      if (product.image) {
        doc.text(`Image URL: ${product.image}`, margin, yPosition);
        yPosition += 6;
      }
      
      if (product.link) {
        doc.text(`Product Link: ${product.link}`, margin, yPosition);
        yPosition += 6;
      }
      
      doc.text(`Scraped: ${moment(product.scrapedAt).format('YYYY-MM-DD HH:mm:ss')}`, margin, yPosition);
      yPosition += 12;
    });

    // Save the detailed PDF
    await fs.ensureDir(this.options.outputDir);
    const filename = `detailed-report-${moment().format('YYYY-MM-DD-HH-mm-ss')}.pdf`;
    const filepath = path.join(this.options.outputDir, filename);
    
    doc.save(filepath);
    console.log(`Detailed PDF report generated: ${filepath}`);
    
    return filepath;
  }
}

module.exports = PDFReportGenerator;
