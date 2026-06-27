# Documentation Compliance Agent

An automated system to verify if a live web application conforms to its official design and functional guidelines.

## Overview

This system implements a four-step compliance verification pipeline:

1. **Ingest & Parse**: Extract and chunk official guidelines from a PDF document
2. **Extract**: Visit the live web application and capture actual UI elements, content, and structure
3. **Compare (AI Agent)**: Use RAG + LLM to identify mismatches between live UI and guidelines
4. **Report**: Generate structured compliance reports with discrepancies and visual evidence

## Architecture

```
documentation-compliance-agent/
├── scraper/
│   └── extract_ui.js          # Playwright-based UI extraction
├── pdf_parser/
│   └── parse_guidelines.js    # PDF parsing & text chunking
├── rag/
│   └── setup_vectordb.js      # RAG vector store & retrieval
├── compare/
│   └── compliance_agent.js    # Core comparison logic (AI agent)
├── reports/
│   └── generate_report.js     # Report generation (JSON/HTML/Text)
├── config/
│   └── config.json            # Configuration file
├── data/
│   ├── extracted_ui.json      # Extracted UI elements
│   ├── parsed_guidelines.json # Parsed PDF guidelines
│   ├── vector_store.json      # RAG vector store
│   └── compliance_report.json # Compliance check results
└── screenshots/               # Captured UI screenshots
```

## Setup & Installation

### Prerequisites

- Node.js 16+ and npm
- Modern web browser (for Playwright)
- Internet access

### Installation

1. **Clone the repository**
   ```bash
   cd documentation-compliance-agent
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Download the guidelines PDF**
   - Visit: https://drive.google.com/drive/folders/1hklfhcLyDYZ9cFJlIzc0SWZcyqLMudim
   - Login with: `admin@gmail.com` / `password`
   - Download `WaiverPro_User_Guidelines.pdf`
   - Place in: `data/WaiverPro_User_Guidelines.pdf`

4. **Configure target website**
   - Edit `config/config.json` with your target website URL and login credentials:
   ```json
   {
     "target_url": "https://your-website.com/login",
     "login_email": "your-email@example.com",
     "login_password": "your-password",
     "guidelines_pdf": "./data/your_guidelines.pdf"
   }
   ```

## Usage

### Run Full Pipeline
```bash
npm run full-pipeline
```

This executes all steps in sequence:
1. Extract UI
2. Parse PDF guidelines
3. Setup RAG vector store
4. Run compliance check
5. Generate report

### Run Individual Steps

**Step 1: Extract UI Elements**
```bash
npm run extract
```
- Navigates to configured website
- Logs in using provided credentials
- Captures landing and dashboard pages
- Extracts UI elements, text content, and structure
- Saves to: `data/extracted_ui.json`
- Saves screenshots to: `screenshots/`

**Step 2: Parse PDF Guidelines**
```bash
npm run parse-pdf
```
- Reads the PDF guidelines document
- Chunks text into retrievable segments
- Extracts section references
- Saves to: `data/parsed_guidelines.json`

**Step 3: Setup RAG Vector Store**
```bash
npm run setup-rag
```
- Creates vector database from guideline chunks
- Indexes content for retrieval
- Saves to: `data/vector_store.json`

**Step 4: Run Compliance Check**
```bash
npm run compare
```
- Loads extracted UI and guidelines
- Retrieves relevant guideline sections for each component
- Runs comparison and generates compliance report
- Saves to: `data/compliance_report.json`

**Step 5: Generate Final Report**
```bash
npm run report
```
- Creates structured compliance report
- Generates HTML, JSON, and text summaries
- Saves to: `reports/compliance_report_YYYY-MM-DD.*`
- Displays summary in terminal

## Configuration

Edit `config/config.json` to customize:

```json
{
  "target_url": "https://example.com/login",
  "login_email": "user@example.com",
  "login_password": "password",
  "guidelines_pdf": "./data/guidelines.pdf"
}
```

**Key Features:**
- All inputs are configurable (not hardcoded to WaiverPro)
- Same pipeline works for any website + guideline pair
- Configuration changes only - no code rewrites needed

## Output Files

### Extracted Data
- `data/extracted_ui.json` - Structured UI elements (page_url, component_type, selector, text_content, timestamp)
- `data/parsed_guidelines.json` - Parsed PDF sections (chunks, page references, sections)
- `data/vector_store.json` - RAG vector store for retrieval
- `data/compliance_report.json` - Raw compliance check results

### Reports
- `reports/compliance_report_YYYY-MM-DD.json` - Structured compliance data
- `reports/compliance_report_YYYY-MM-DD.html` - Visual HTML report
- `reports/compliance_summary_YYYY-MM-DD.txt` - Text summary with findings

### Screenshots
- `screenshots/landing.png` - Landing page screenshot
- `screenshots/dashboard.png` - Dashboard page screenshot

## Data Schema

### Extracted UI Component
```json
{
  "page_url": "/landing",
  "component_type": "button",
  "component_selector": "#login-btn",
  "actual_text_content": "Login Now",
  "retrieved_at": "2026-06-27T12:00:00.000Z"
}
```

### Compliance Finding
```json
{
  "component_id": "/landing#login-btn",
  "component_type": "button",
  "page_url": "/landing",
  "actual_text_content": "Login Now",
  "is_compliant": false,
  "discrepancy_reason": "Content or structure mismatch detected",
  "guideline_references": [
    {
      "chunk_id": 5,
      "section": "Login Flow",
      "page_reference": 2
    }
  ]
}
```

## Tool Selection & Justification

### UI Extraction: Playwright
**Why:** 
- Handles modern dynamic web apps with JavaScript
- Supports authentication flows (login/password entry)
- Captures fully rendered UI state (not just initial HTML)
- Cross-browser support
- Built-in screenshot and DOM analysis

**Alternatives considered:**
- Puppeteer: Similar, but Playwright has better event handling
- Selenium: Heavier, slower, less ideal for quick extraction
- Static HTML parsing: Misses dynamic content

### PDF Parsing: Custom Node.js Implementation
**Why:**
- Lightweight with minimal dependencies
- Configurable chunking strategy with overlap
- Easy to extend for section extraction
- Works with any PDF structure

**Alternatives considered:**
- pdfplumber (Python): Would require separate Python pipeline
- pdf-parse: Works but less control over chunking strategy
- pdf2image: Overkill for text extraction

### RAG Vector Store: Custom JSON-based
**Why:**
- MVP approach suitable for medium-size documents
- No external database dependency
- Easy to inspect and debug
- Keyword-based retrieval sufficient for initial validation

**Alternatives considered:**
- Chroma: Better for production, adds complexity for MVP
- Pinecone: Cloud-based, costs money, overkill for MVP
- Milvus: Overkill for initial implementation

**Production upgrade path:**
- Add real embeddings: Use Hugging Face Transformers or Groq embeddings
- Vector similarity search: Replace keyword matching with cosine similarity
- Scale to cloud: Migrate to Chroma, Pinecone, or Weaviate

### Comparison Logic: Heuristic + LLM Ready
**Why:**
- Heuristic rules handle obvious mismatches
- LLM integration ready (Groq free API)
- Explainable reasoning

**Current heuristics:**
- Missing expected text content
- Text length mismatches
- Component presence validation

**Future enhancement:**
- Add Groq LLM for semantic comparison
- Implement RAG-grounded reasoning
- Add confidence scoring

### Report Generation: Multi-format
**Why:**
- HTML for human review
- JSON for machine processing
- Text for quick terminal summary

## Known Limitations & Future Improvements

### Current Limitations
1. **Simple keyword-based retrieval** - Not semantic search
2. **Heuristic-only comparison** - No LLM reasoning yet
3. **No visual diff** - Text-only comparison (screenshots captured but not analyzed)
4. **Single page flow** - Extracts landing + dashboard only
5. **No dynamic content handling** - Doesn't wait for all lazy-loaded content

### Planned Improvements
1. **Add Groq LLM integration** for semantic comparison:
   ```bash
   GROQ_API_KEY=xxx npm run compare
   ```
2. **Implement real embeddings** for RAG
3. **Visual diff analysis** - Compare screenshots using image processing
4. **Multi-page crawling** - Discover and test all website routes
5. **Performance metrics** - Track page load times, interactivity
6. **Historical tracking** - Track compliance over time
7. **Automated remediation** - Suggest specific code fixes

## Troubleshooting

### Login fails during extraction
**Issue:** "Invalid email or password" or page never navigates past login

**Solutions:**
- Verify credentials in `config/config.json` are correct
- Check if website has 2FA enabled (not supported yet)
- Ensure website is accessible from your network
- Check browser console for error messages (script logs them)

### PDF not found
**Issue:** "PDF file not found" error

**Solutions:**
- Download the guidelines PDF from Google Drive
- Ensure file is at path specified in `config.json`
- Check file permissions: `ls -la data/WaiverPro_User_Guidelines.pdf`

### No discrepancies found
**Issue:** All components marked compliant

**Possible reasons:**
- Heuristic checks are conservative (very few false positives)
- Website truly matches guidelines
- LLM comparison not yet enabled (see improvements)

### Out of memory
**Issue:** "JavaScript heap out of memory"

**Solutions:**
- Reduce chunk size in `pdf_parser/parse_guidelines.js`
- Limit UI components in `scraper/extract_ui.js`
- Run on machine with more RAM

## Running Against Different Websites

To verify the system works with other sites:

1. **Update config.json**
   ```json
   {
     "target_url": "https://new-site.com/login",
     "login_email": "credentials@example.com",
     "login_password": "password",
     "guidelines_pdf": "./data/new_guidelines.pdf"
   }
   ```

2. **Place new guidelines PDF** in `data/new_guidelines.pdf`

3. **Run pipeline:**
   ```bash
   npm run full-pipeline
   ```

**No code changes needed** - system is fully configurable!

## Performance Notes

- **Extraction**: ~30-60 seconds (depends on page load time)
- **PDF Parsing**: ~1-5 seconds (depends on PDF size)
- **RAG Setup**: ~1-2 seconds
- **Compliance Check**: ~2-5 seconds (depends on component count)
- **Report Generation**: <1 second

**Total runtime**: ~1-2 minutes for complete pipeline

## Next Steps

1. ✅ Download the PDF guidelines
2. ✅ Run `npm install`
3. ✅ Run `npm run full-pipeline`
4. ✅ Review reports in `reports/` folder
5. ⬜ Add LLM comparison (Groq API)
6. ⬜ Implement visual analysis
7. ⬜ Deploy as service/API

## Support & Questions

- Check logs in terminal output
- Review generated reports in `reports/` folder
- All extracted data saved in `data/` for inspection
- Screenshots available in `screenshots/` for debugging

---

**Disclaimer:** This is an automated compliance check system and should supplement, not replace, manual QA review and human judgment.
