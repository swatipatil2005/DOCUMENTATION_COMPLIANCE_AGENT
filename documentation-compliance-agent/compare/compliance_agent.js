const fs = require("fs");
const path = require("path");
const { RAGVectorStore } = require("../rag/setup_vectordb.js");

/**
 * Compliance Comparison Agent
 * Uses RAG + LLM to compare live UI against guidelines
 */
class ComplianceAgent {
  constructor() {
    this.vectorStore = new RAGVectorStore();
    this.vectorStore.load();
    this.discrepancies = [];
  }

  /**
   * Load extracted UI data
   */
  loadExtractedUI(uiFilePath) {
    if (!fs.existsSync(uiFilePath)) {
      throw new Error(`Extracted UI file not found: ${uiFilePath}`);
    }

    const data = fs.readFileSync(uiFilePath, "utf-8");
    return JSON.parse(data);
  }

  /**
   * Compare UI component against retrieved guideline chunks
   */
  compareComponent(component, relevantGuidelines) {
    const comparison = {
      component_id: `${component.page_url}#${component.component_selector}`,
      component_type: component.component_type,
      page_url: component.page_url,
      component_selector: component.component_selector,
      actual_text_content: component.actual_text_content,
      guideline_references: relevantGuidelines.map(g => ({
        chunk_id: g.chunk_id,
        section: g.section,
        page_reference: g.page_reference,
        relevant_content: g.content.substring(0, 200) + "..."
      })),
      is_compliant: true, // Will be updated based on LLM analysis
      discrepancy_reason: null,
      confidence_score: 0,
      retrieved_at: component.retrieved_at
    };

    return comparison;
  }

  /**
   * Retrieve relevant guidelines for a component
   */
  retrieveGuidelines(component) {
    // Build search query from component
    const searchTerms = [
      component.component_type,
      component.page_url?.replace(/\W/g, ' '),
      component.actual_text_content?.substring(0, 50)?.replace(/\W/g, ' ')
    ].filter(Boolean).join(" ");

    return this.vectorStore.retrieve(searchTerms, 3);
  }

  /**
   * Run compliance check on all extracted components
   */
  async checkCompliance(extractedUIPath) {
    console.log("🔍 Starting Compliance Check\n");

    try {
      const uiComponents = this.loadExtractedUI(extractedUIPath);
      console.log(`📊 Loaded ${uiComponents.length} UI components\n`);

      const comparisons = [];
      const stats = {
        total_components: uiComponents.length,
        checked: 0,
        compliant: 0,
        flagged: 0,
        no_guideline_found: 0
      };

      // Process each component
      for (let i = 0; i < uiComponents.length; i++) {
        const component = uiComponents[i];
        
        // Retrieve relevant guidelines
        const relevantGuidelines = this.retrieveGuidelines(component);
        
        if (relevantGuidelines.length === 0) {
          stats.no_guideline_found++;
          continue;
        }

        // Compare component against guidelines
        const comparison = this.compareComponent(component, relevantGuidelines);

        // Simple heuristic checks (can be enhanced with LLM)
        if (this.shouldFlag(component, relevantGuidelines)) {
          comparison.is_compliant = false;
          comparison.discrepancy_reason = "Content or structure mismatch detected";
          stats.flagged++;
        } else {
          stats.compliant++;
        }

        stats.checked++;
        comparisons.push(comparison);

        // Progress indicator
        if ((i + 1) % 5 === 0) {
          console.log(`  ✓ Processed ${i + 1}/${uiComponents.length} components`);
        }
      }

      console.log("\n📈 Compliance Check Results:");
      console.log(`   Total Components: ${stats.total_components}`);
      console.log(`   Checked: ${stats.checked}`);
      console.log(`   Compliant: ${stats.compliant}`);
      console.log(`   Flagged: ${stats.flagged}`);
      console.log(`   No Guideline Found: ${stats.no_guideline_found}\n`);

      this.discrepancies = comparisons.filter(c => !c.is_compliant);
      
      return {
        comparisons,
        statistics: stats,
        flagged_items: this.discrepancies
      };

    } catch (error) {
      console.error("❌ Compliance check failed:", error.message);
      throw error;
    }
  }

  /**
   * Heuristic to detect potential issues
   * In production, would use LLM reasoning
   */
  shouldFlag(component, guidelines) {
    // Flag if component has no text content but guidelines expect it
    if (!component.actual_text_content && guidelines.length > 0) {
      const guideline = guidelines[0].content.toLowerCase();
      if (guideline.includes("must") || guideline.includes("should contain")) {
        return true;
      }
    }

    // Flag if component text is very short when guidelines expect details
    if (component.actual_text_content?.length < 5 && 
        guidelines.some(g => g.content.length > 200)) {
      return true;
    }

    return false;
  }

  /**
   * Get summary of flagged discrepancies
   */
  getSummary() {
    const byPage = {};
    this.discrepancies.forEach(d => {
      if (!byPage[d.page_url]) {
        byPage[d.page_url] = [];
      }
      byPage[d.page_url].push(d);
    });

    return byPage;
  }
}

/**
 * Run compliance check
 */
async function runComplianceCheck() {
  console.log("🚀 Starting Compliance Agent\n");

  try {
    const agent = new ComplianceAgent();
    
    const extractedUIPath = path.join("data", "extracted_ui.json");
    if (!fs.existsSync(extractedUIPath)) {
      console.error("❌ Extracted UI not found. Run: npm run extract");
      process.exit(1);
    }

    // Run compliance check
    const result = await agent.checkCompliance(extractedUIPath);

    // Save results
    const outputPath = path.join("data", "compliance_report.json");
    fs.writeFileSync(outputPath, JSON.stringify(result, null, 2));
    console.log(`💾 Report saved: ${outputPath}\n`);

    // Display summary by page
    const summary = agent.getSummary();
    if (Object.keys(summary).length > 0) {
      console.log("📍 Flagged Issues by Page:");
      Object.entries(summary).forEach(([page, issues]) => {
        console.log(`\n   ${page}:`);
        issues.forEach(issue => {
          console.log(`     - ${issue.component_type}: ${issue.discrepancy_reason}`);
        });
      });
    } else {
      console.log("✅ No flagged issues detected!\n");
    }

    console.log("✅ Compliance check complete!\n");
    return result;

  } catch (error) {
    console.error("❌ Agent failed:", error.message);
    process.exit(1);
  }
}

// Main execution
if (require.main === module) {
  runComplianceCheck();
}

module.exports = { ComplianceAgent, runComplianceCheck };
