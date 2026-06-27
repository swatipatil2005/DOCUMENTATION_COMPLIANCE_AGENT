const fs = require("fs");
const path = require("path");

/**
 * RAG Vector Store - Stores embeddings and guidelines for retrieval
 * Uses simple JSON-based storage for MVP (can be upgraded to Chroma/Pinecone)
 */
class RAGVectorStore {
  constructor(storePath = "data/vector_store.json") {
    this.storePath = storePath;
    this.store = {
      chunks: [],
      metadata: {
        created_at: new Date().toISOString(),
        embeddings_model: "mock-embeddings-v1",
        total_chunks: 0
      }
    };
  }

  /**
   * Load or initialize vector store
   */
  load() {
    if (fs.existsSync(this.storePath)) {
      const data = fs.readFileSync(this.storePath, "utf-8");
      this.store = JSON.parse(data);
      console.log(`✓ Loaded existing vector store (${this.store.chunks.length} chunks)`);
    } else {
      console.log("📦 Initializing new vector store");
    }
  }

  /**
   * Add indexed chunks to vector store
   * In production, would compute real embeddings using sentence-transformers
   */
  addChunks(guideline) {
    console.log("🔍 Indexing guideline chunks...");
    
    if (!guideline.chunks || guideline.chunks.length === 0) {
      console.warn("⚠ No chunks to index");
      return;
    }

    guideline.chunks.forEach(chunk => {
      // In a real system, compute embeddings here
      // For MVP, store raw text with mock embedding
      this.store.chunks.push({
        chunk_id: chunk.chunk_id,
        content: chunk.content,
        page_reference: chunk.page_reference,
        section: chunk.section,
        embedding: this.mockEmbedding(chunk.content), // Placeholder
        indexed_at: new Date().toISOString()
      });
    });

    this.store.metadata.total_chunks = this.store.chunks.length;
    console.log(`✓ Indexed ${guideline.chunks.length} chunks`);
  }

  /**
   * Retrieve relevant chunks (simple keyword matching for MVP)
   * In production, would use vector similarity search
   */
  retrieve(query, topK = 5) {
    if (this.store.chunks.length === 0) {
      return [];
    }

    // Simple keyword matching scoring
    const queryTerms = query.toLowerCase().split(/\s+/).filter(t => t.length > 0);
    const scored = this.store.chunks.map(chunk => {
      let score = 0;
      queryTerms.forEach(term => {
        // Escape special regex characters
        const escapedTerm = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        try {
          const matches = (chunk.content.toLowerCase().match(new RegExp(escapedTerm, "g")) || []).length;
          score += matches;
        } catch (e) {
          // Skip if regex fails
        }
      });
      return { ...chunk, relevance_score: score };
    });

    return scored
      .filter(chunk => chunk.relevance_score > 0)
      .sort((a, b) => b.relevance_score - a.relevance_score)
      .slice(0, topK);
  }

  /**
   * Mock embedding function (placeholder)
   * In production, use: sentence-transformers or Groq embeddings
   */
  mockEmbedding(text) {
    // Return a simple hash-based "embedding" for MVP
    let hash = 0;
    for (let i = 0; i < text.length; i++) {
      hash = ((hash << 5) - hash) + text.charCodeAt(i);
      hash = hash & hash; // Convert to 32bit integer
    }
    return [hash % 100 / 100]; // Placeholder vector
  }

  /**
   * Save vector store to disk
   */
  save() {
    fs.writeFileSync(this.storePath, JSON.stringify(this.store, null, 2));
    console.log(`✓ Vector store saved: ${this.storePath}`);
  }

  /**
   * Get store statistics
   */
  getStats() {
    return {
      total_chunks: this.store.chunks.length,
      created_at: this.store.metadata.created_at,
      embeddings_model: this.store.metadata.embeddings_model
    };
  }
}

/**
 * Setup RAG pipeline
 */
async function setupRAG() {
  console.log("🚀 Setting up RAG Vector Database\n");

  try {
    // Check if parsed guidelines exist
    const guidelinesPath = path.join("data", "parsed_guidelines.json");
    if (!fs.existsSync(guidelinesPath)) {
      console.error("❌ Parsed guidelines not found. Run: npm run parse-pdf");
      console.error(`   Expected: ${guidelinesPath}`);
      process.exit(1);
    }

    // Load parsed guidelines
    const guidelines = JSON.parse(fs.readFileSync(guidelinesPath, "utf-8"));
    console.log(`📖 Loaded guideline: ${guidelines.title}`);
    console.log(`   Pages: ${guidelines.total_pages}`);
    console.log(`   Chunks: ${guidelines.chunks.length}\n`);

    // Initialize and populate vector store
    const vectorStore = new RAGVectorStore();
    vectorStore.load();
    vectorStore.addChunks(guidelines);
    vectorStore.save();

    // Display stats
    const stats = vectorStore.getStats();
    console.log("📊 Vector Store Statistics:");
    console.log(`   Total Chunks: ${stats.total_chunks}`);
    console.log(`   Embeddings Model: ${stats.embeddings_model}`);
    console.log(`   Created At: ${stats.created_at}\n`);

    console.log("✅ RAG setup complete!\n");
    return vectorStore;

  } catch (error) {
    console.error("❌ RAG setup failed:", error.message);
    process.exit(1);
  }
}

// Main execution
if (require.main === module) {
  setupRAG();
}

module.exports = { RAGVectorStore, setupRAG };
