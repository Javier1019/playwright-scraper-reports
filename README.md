# Playwright Scraper Reports

A comprehensive web scraping solution built with Playwright that extracts product data and generates detailed PDF and Excel reports. This project demonstrates automation capabilities beyond testing, showcasing real-world data extraction and reporting workflows.

## Features

- **Web Scraping**: Extract product information using Playwright browser automation
- **Multiple Report Formats**: Generate PDF and Excel reports with detailed analytics
- **Flexible Configuration**: Support for multiple websites with customizable selectors
- **Price Monitoring**: Compare prices over time with automated comparison reports
- **Pagination Support**: Handle multi-page product listings automatically
- **Error Handling**: Robust error handling with retry mechanisms
- **Data Export**: Save raw data in JSON format for further processing

## Installation

### Prerequisites

- Node.js (version 14 or higher)
- npm or yarn package manager

### Setup

1. Clone the repository:
```bash
git clone <repository-url>
cd playwright-scraper-reports
```

2. Install dependencies:
```bash
npm install
```

3. Install Playwright browsers:
```bash
npm run install-playwright
```

4. Configure environment variables:
```bash
cp env.example .env
# Edit .env with your configuration
```

## Quick Start

### Basic Usage

Run the scraper with default configuration:
```bash
npm start
```

Or run the scraper command directly:
```bash
npm run scrape
```

### Test the Scraper

Test the scraper with a safe testing website:
```bash
npm run test
```

## Configuration

### Environment Variables

Create a `.env` file based on `env.example`:

```env
# Scraping Configuration
HEADLESS=true
TIMEOUT=30000
MAX_CONCURRENT_PAGES=3

# Report Configuration
REPORT_OUTPUT_DIR=./reports

# Target Website Configuration
TARGET_BASE_URL=https://example-store.com
SCRAPE_INTERVAL=3600000
MAX_RETRIES=3

# Browser Configuration
BROWSER_TYPE=chromium
VIEWPORT_WIDTH=1920
VIEWPORT_HEIGHT=1080
```

### Site Configuration

The project includes pre-configured selectors for common websites in `src/config/sites.js`. You can add your own configurations:

```javascript
const customConfig = {
  name: 'My Store',
  baseUrl: 'https://mystore.com',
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
};
```

## Usage Examples

### Basic Scraping

```javascript
const ProductScraper = require('./src/scraper');

const scraper = new ProductScraper({
  headless: true,
  timeout: 30000
});

async function scrapeProducts() {
  const products = await scraper.scrapeProductPrices(
    'https://example-store.com/products',
    {
      productContainer: '.product',
      name: '.product-name',
      price: '.price',
      image: 'img',
      link: 'a'
    }
  );
  
  console.log(`Found ${products.length} products`);
  await scraper.cleanup();
}
```

### Generate Reports

```javascript
const PDFReportGenerator = require('./src/reports/pdfGenerator');
const ExcelReportGenerator = require('./src/reports/excelGenerator');

const pdfGenerator = new PDFReportGenerator();
const excelGenerator = new ExcelReportGenerator();

// Generate PDF report
const pdfPath = await pdfGenerator.generateProductReport(products, {
  source: 'My Store',
  totalProducts: products.length
});

// Generate Excel report with charts
const excelPath = await excelGenerator.generateProductReport(products, {
  source: 'My Store',
  totalProducts: products.length
});
```

### Price Monitoring

```javascript
// Compare current prices with previous data
const comparisonPath = await excelGenerator.generateComparisonReport(
  previousProducts,
  currentProducts,
  { source: 'Price Monitoring Report' }
);
```

## Command Line Interface

### Available Commands

```bash
# Run scraper and generate reports
node src/index.js scrape

# Generate comparison report
node src/index.js compare

# Test scraper functionality
node src/test-scraper.js

# Run custom examples
node examples/custom-scraper.js custom
node examples/custom-scraper.js monitoring
node examples/custom-scraper.js scheduled
```

### NPM Scripts

```bash
npm start          # Run main scraper
npm run scrape     # Run scraper command
npm run test       # Test scraper functionality
npm run install-playwright  # Install Playwright browsers
```

## Report Formats

### PDF Reports

- **Product Report**: Tabular format with product details
- **Detailed Report**: Comprehensive product information
- **Summary Statistics**: Price analysis and metrics

### Excel Reports

- **Product Data**: Spreadsheet with all product information
- **Summary Sheet**: Statistical analysis and metrics
- **Charts Sheet**: Visual price distribution charts
- **Comparison Reports**: Price changes over time

## Project Structure

```
playwright-scraper-reports/
├── src/
│   ├── scraper.js              # Core scraping functionality
│   ├── index.js                # Main application entry point
│   ├── test-scraper.js         # Test script
│   ├── config/
│   │   └── sites.js            # Pre-configured site selectors
│   ├── reports/
│   │   ├── pdfGenerator.js     # PDF report generation
│   │   └── excelGenerator.js   # Excel report generation
│   └── utils/                   # Utility functions
├── examples/
│   └── custom-scraper.js       # Usage examples
├── reports/                     # Generated reports (gitignored)
├── package.json
├── env.example
└── README.md
```

## Advanced Features

### Custom Selectors

Define custom CSS selectors for any website:

```javascript
const selectors = {
  productContainer: '.product-item',
  name: '.product-title',
  price: '.price-value',
  image: '.product-image img',
  link: '.product-link'
};
```

### Pagination Handling

The scraper automatically handles pagination:

```javascript
// Scrape multiple pages
const products = await scraper.scrapeWithPagination(
  'https://store.com/products',
  selectors,
  5 // Maximum pages to scrape
);
```

### Error Handling and Retries

Built-in retry mechanism for failed requests:

```javascript
const scraper = new ProductScraper({
  maxRetries: 3,
  timeout: 30000
});
```

## Best Practices

### Respectful Scraping

- Add delays between requests
- Use appropriate user agents
- Respect robots.txt files
- Monitor request frequency

### Data Quality

- Validate scraped data
- Handle missing or malformed data
- Implement data cleaning functions
- Store raw data for debugging

### Performance

- Use headless mode for production
- Implement concurrent page limits
- Monitor memory usage
- Clean up browser resources

## Troubleshooting

### Common Issues

**Browser Installation Issues**
```bash
# Reinstall Playwright browsers
npx playwright install
```

**Timeout Errors**
- Increase timeout values in configuration
- Check network connectivity
- Verify target website accessibility

**Selector Issues**
- Use browser dev tools to verify selectors
- Test selectors with the test script
- Update selectors if website structure changes

### Debug Mode

Run with visible browser for debugging:
```javascript
const scraper = new ProductScraper({
  headless: false, // Show browser window
  timeout: 60000   // Increase timeout
});
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

This project is licensed under the MIT License. See the LICENSE file for details.

## Disclaimer

This tool is for educational and research purposes. Always respect website terms of service and implement appropriate rate limiting. The authors are not responsible for any misuse of this software.

## Support

For issues and questions:
- Check the troubleshooting section
- Review the examples in the `examples/` directory
- Test with the provided test script
- Verify your configuration matches the target website structure
