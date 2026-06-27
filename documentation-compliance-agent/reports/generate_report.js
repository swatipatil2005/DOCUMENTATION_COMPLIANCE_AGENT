const fs = require("fs");
const path = require("path");

/**
 * Report Generator - Produces structured compliance report
 */
class ReportGenerator {
  constructor() {
    this.report = {
      title: "Documentation Compliance Report",
      generated_at: new Date().toISOString(),
      summary: {},
      findings: [],
      recommendations: [],
      metadata: {}
    };
  }

  /**
   * Load compliance check results
   */
  loadComplianceResults(resultsPath) {
    if (!fs.existsSync(resultsPath)) {
      throw new Error(`Compliance results not found: ${resultsPath}`);
    }

    const data = fs.readFileSync(resultsPath, "utf-8");
    return JSON.parse(data);
  }

  /**
   * Generate structured report
   */
  generate(complianceResults) {
    console.log("📄 Generating Compliance Report\n");

    const stats = complianceResults.statistics;
    const flaggedItems = complianceResults.flagged_items;

    // Summary section
    this.report.summary = {
      total_components_checked: stats.checked,
      components_compliant: stats.compliant,
      components_flagged: stats.flagged,
      components_no_guideline: stats.no_guideline_found,
      compliance_percentage: stats.checked > 0 
        ? ((stats.compliant / stats.checked) * 100).toFixed(2) + "%"
        : "N/A",
      overall_status: stats.flagged === 0 ? "PASS" : "FAIL"
    };

    // Findings by page
    const findingsByPage = {};
    flaggedItems.forEach(item => {
      if (!findingsByPage[item.page_url]) {
        findingsByPage[item.page_url] = [];
      }
      findingsByPage[item.page_url].push(item);
    });

    Object.entries(findingsByPage).forEach(([page, items]) => {
      this.report.findings.push({
        page_url: page,
        total_issues: items.length,
        issues: items.map(item => ({
          component_type: item.component_type,
          component_selector: item.component_selector,
          actual_content: item.actual_text_content?.substring(0, 100),
          issue_reason: item.discrepancy_reason,
          guideline_references: item.guideline_references
        }))
      });
    });

    // Generate recommendations
    this.generateRecommendations(flaggedItems);

    // Metadata
    this.report.metadata = {
      target_url: this.extractTargetUrl(complianceResults),
      pages_tested: [...new Set(complianceResults.comparisons.map(c => c.page_url))],
      component_types_found: [...new Set(complianceResults.comparisons.map(c => c.component_type))],
      report_type: "Automated Compliance Check",
      disclaimer: "This is an automated compliance check and should not replace manual QA review."
    };

    return this.report;
  }

  /**
   * Extract target URL from results
   */
  extractTargetUrl(results) {
    if (results.comparisons.length > 0) {
      return results.comparisons[0].page_url;
    }
    return "Unknown";
  }

  /**
   * Generate recommendations based on findings
   */
  generateRecommendations(flaggedItems) {
    const recommendations = new Set();

    flaggedItems.forEach(item => {
      switch (item.component_type) {
        case "button":
          recommendations.add("Review button labels to ensure they match guideline specifications");
          break;
        case "text_block":
        case "h1":
        case "h2":
        case "p":
          recommendations.add("Verify text content matches guideline requirements");
          break;
        case "input":
          recommendations.add("Ensure input fields have proper labels and placeholders as per guidelines");
          break;
        case "navigation_item":
          recommendations.add("Review navigation structure against guideline layout");
          break;
      }
    });

    this.report.recommendations = Array.from(recommendations);
  }

  /**
   * Format report as HTML
   */
  toHTML() {
    const html = `
<!DOCTYPE html>
<html>
<head>
  <title>Compliance Report</title>
  <style>
    body { font-family: Arial, sans-serif; margin: 20px; background: #f5f5f5; }
    .header { background: #2c3e50; color: white; padding: 20px; border-radius: 5px; }
    .summary { background: white; padding: 20px; margin: 20px 0; border-radius: 5px; }
    .findings { background: white; padding: 20px; margin: 20px 0; border-radius: 5px; }
    .issue { background: #fff3cd; padding: 10px; margin: 10px 0; border-left: 4px solid #ffc107; }
    .pass { color: green; font-weight: bold; }
    .fail { color: red; font-weight: bold; }
    .stat { display: inline-block; margin: 10px 20px 10px 0; }
    table { width: 100%; border-collapse: collapse; margin: 10px 0; }
    th, td { padding: 10px; text-align: left; border-bottom: 1px solid #ddd; }
    th { background: #34495e; color: white; }
  </style>
</head>
<body>
  <div class="header">
    <h1>${this.report.title}</h1>
    <p>Generated: ${this.report.generated_at}</p>
  </div>

  <div class="summary">
    <h2>Summary</h2>
    <div class="stat">Total Checked: <strong>${this.report.summary.total_components_checked}</strong></div>
    <div class="stat">Compliant: <strong>${this.report.summary.components_compliant}</strong></div>
    <div class="stat">Flagged: <strong>${this.report.summary.components_flagged}</strong></div>
    <div class="stat">Compliance: <strong>${this.report.summary.compliance_percentage}</strong></div>
    <p>Status: <span class="${this.report.summary.overall_status === 'PASS' ? 'pass' : 'fail'}">${this.report.summary.overall_status}</span></p>
  </div>

  ${this.report.findings.length > 0 ? `
  <div class="findings">
    <h2>Findings by Page</h2>
    ${this.report.findings.map(finding => `
      <h3>${finding.page_url}</h3>
      <p>Issues found: ${finding.total_issues}</p>
      ${finding.issues.map(issue => `
        <div class="issue">
          <strong>${issue.component_type}</strong> (${issue.component_selector})<br>
          <em>${issue.issue_reason}</em><br>
          <small>Actual: ${issue.actual_content || 'N/A'}</small>
        </div>
      `).join('')}
    `).join('')}
  </div>
  ` : ''}

  ${this.report.recommendations.length > 0 ? `
  <div class="findings">
    <h2>Recommendations</h2>
    <ul>
      ${this.report.recommendations.map(rec => `<li>${rec}</li>`).join('')}
    </ul>
  </div>
  ` : ''}

  <div class="findings">
    <h2>Metadata</h2>
    <p><strong>Disclaimer:</strong> ${this.report.metadata.disclaimer}</p>
    <p>Report Type: ${this.report.metadata.report_type}</p>
    <p>Pages Tested: ${this.report.metadata.pages_tested.join(', ')}</p>
    <p>Component Types: ${this.report.metadata.component_types_found.join(', ')}</p>
  </div>
</body>
</html>
    `;
    return html;
  }

  /**
   * Save reports in multiple formats
   */
  save(outputDir = "reports") {
    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true });
    }

    const timestamp = new Date().toISOString().split("T")[0];

    // Save JSON
    const jsonPath = path.join(outputDir, `compliance_report_${timestamp}.json`);
    fs.writeFileSync(jsonPath, JSON.stringify(this.report, null, 2));
    console.log(`✓ JSON report: ${jsonPath}`);

    // Save HTML
    const htmlPath = path.join(outputDir, `compliance_report_${timestamp}.html`);
    fs.writeFileSync(htmlPath, this.toHTML());
    console.log(`✓ HTML report: ${htmlPath}`);

    // Save summary text
    const summaryPath = path.join(outputDir, `compliance_summary_${timestamp}.txt`);
    const summary = this.generateTextSummary();
    fs.writeFileSync(summaryPath, summary);
    console.log(`✓ Text summary: ${summaryPath}`);

    return { jsonPath, htmlPath, summaryPath };
  }

  /**
   * Generate text summary
   */
  generateTextSummary() {
    let text = `
╔════════════════════════════════════════════════════════════╗
║        DOCUMENTATION COMPLIANCE REPORT - SUMMARY          ║
╚════════════════════════════════════════════════════════════╝

Generated: ${this.report.generated_at}

═══════════════════════════════════════════════════════════════
SUMMARY
═══════════════════════════════════════════════════════════════
Total Components Checked:     ${this.report.summary.total_components_checked}
Components Compliant:         ${this.report.summary.components_compliant}
Components Flagged:           ${this.report.summary.components_flagged}
Components with No Guideline: ${this.report.summary.components_no_guideline}
Compliance Rate:              ${this.report.summary.compliance_percentage}
Overall Status:               ${this.report.summary.overall_status}

═══════════════════════════════════════════════════════════════
FINDINGS BY PAGE
═══════════════════════════════════════════════════════════════
`;

    this.report.findings.forEach(finding => {
      text += `\n📍 Page: ${finding.page_url}\n`;
      text += `   Issues Found: ${finding.total_issues}\n`;
      finding.issues.slice(0, 5).forEach(issue => {
        text += `   • ${issue.component_type} - ${issue.issue_reason}\n`;
      });
      if (finding.issues.length > 5) {
        text += `   ... and ${finding.issues.length - 5} more issues\n`;
      }
    });

    if (this.report.recommendations.length > 0) {
      text += `\n═══════════════════════════════════════════════════════════════\nRECOMMENDATIONS\n═══════════════════════════════════════════════════════════════\n`;
      this.report.recommendations.forEach(rec => {
        text += `• ${rec}\n`;
      });
    }

    text += `\n═══════════════════════════════════════════════════════════════
DISCLAIMER
═══════════════════════════════════════════════════════════════
${this.report.metadata.disclaimer}
    `;

    return text;
  }
}

/**
 * Generate final report
 */
async function generateReport() {
  console.log("🚀 Starting Report Generation\n");

  try {
    const resultsPath = path.join("data", "compliance_report.json");
    if (!fs.existsSync(resultsPath)) {
      console.error("❌ Compliance results not found. Run: npm run compare");
      process.exit(1);
    }

    const results = JSON.parse(fs.readFileSync(resultsPath, "utf-8"));
    
    const generator = new ReportGenerator();
    const report = generator.generate(results);
    
    const paths = generator.save();
    
    console.log("\n✅ Report generation complete!\n");
    console.log(generator.generateTextSummary());

    return report;

  } catch (error) {
    console.error("❌ Report generation failed:", error.message);
    process.exit(1);
  }
}

// Main execution
if (require.main === module) {
  generateReport();
}

module.exports = { ReportGenerator, generateReport };
