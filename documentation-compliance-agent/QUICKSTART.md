# Quick Start Guide

## ⚡ Get Running in 5 Minutes

### 1️⃣ Download PDF Guidelines
Visit Google Drive link and download the PDF:
```
https://drive.google.com/drive/folders/1hklfhcLyDYZ9cFJlIzc0SWZcyqLMudim
Login: admin@gmail.com / password
```
Save as: `data/WaiverPro_User_Guidelines.pdf`

### 2️⃣ Install Dependencies
```bash
npm install
```

### 3️⃣ Run Complete Pipeline
```bash
npm run full-pipeline
```

This executes:
- ✅ UI Extraction (lands, dashboard, screenshots)
- ✅ PDF Parsing (converts guideline to chunks)
- ✅ RAG Setup (indexes for retrieval)
- ✅ Compliance Check (compares UI vs guidelines)
- ✅ Report Generation (creates reports)

### 4️⃣ View Results
```bash
# Text summary
cat reports/compliance_summary_*.txt

# Or open HTML report in browser
open reports/compliance_report_*.html
```

## 📊 Output Files Created

After running the pipeline:

```
data/
├── extracted_ui.json          # 8-40 components from live site
├── parsed_guidelines.json     # Chunked PDF content
├── vector_store.json          # Indexed for retrieval
└── compliance_report.json     # Raw check results

screenshots/
├── landing.png                # Evidence
└── dashboard.png              # Evidence

reports/
├── compliance_report_*.json   # Structured data
├── compliance_report_*.html   # Visual report
└── compliance_summary_*.txt   # Text summary
```

## 🔧 Individual Commands

Run steps separately if needed:

```bash
# Step 1: Extract UI only
npm run extract

# Step 2: Parse PDF only
npm run parse-pdf

# Step 3: Setup RAG only
npm run setup-rag

# Step 4: Run comparison only
npm run compare

# Step 5: Generate reports only
npm run report
```

## ⚙️ Configure for Different Site

Edit `config/config.json`:
```json
{
  "target_url": "https://your-site.com/login",
  "login_email": "your-email@example.com",
  "login_password": "your-password",
  "guidelines_pdf": "./data/your-guidelines.pdf"
}
```

Then run: `npm run full-pipeline`

**No code changes needed!** Everything is configurable.

## ❓ Troubleshooting

**Login fails?**
- Check credentials in config.json
- Verify website is accessible
- Check browser console logs

**PDF not found?**
- Download from Google Drive
- Verify path in config.json
- Check file exists: `ls -la data/WaiverPro_User_Guidelines.pdf`

**Out of memory?**
- Run on machine with more RAM
- Or reduce chunk size in pdf_parser/parse_guidelines.js

## 📚 Full Documentation

See `README.md` for:
- Architecture overview
- Tool selection justification
- Known limitations
- Future improvements
- Advanced configuration

---

**Status:** ✅ System ready to run - just download the PDF and execute!
