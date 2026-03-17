import Anthropic from 'anthropic';
import { logger } from '../utils/logger';

/**
 * ResultAggregator
 * Agrega resultados de múltiplos agentes em uma resposta coerente
 */
export class ResultAggregator {
  private anthropic: Anthropic;

  constructor() {
    this.anthropic = new Anthropic({
      apiKey: process.env.ANTHROPIC_API_KEY
    });
  }

  /**
   * Agrega múltiplos resultados
   */
  async aggregate(results: any[]): Promise<any> {
    logger.info(`Aggregating ${results.length} results`);

    // Filtrar resultados com erro
    const successfulResults = results.filter(r => r.success);

    if (successfulResults.length === 0) {
      throw new Error('No successful results to aggregate');
    }

    // Se só um resultado, retornar direto
    if (successfulResults.length === 1) {
      return successfulResults[0].result;
    }

    // Agregar resultados
    try {
      const aggregated = await this.intelligentAggregate(successfulResults);
      logger.info('Results aggregated successfully');
      return aggregated;
    } catch (error) {
      logger.error(`Error aggregating results: ${error}`);
      // Fallback: concatenar resultados
      return this.simpleAggregate(successfulResults);
    }
  }

  /**
   * Agregação inteligente usando IA
   */
  private async intelligentAggregate(results: any[]): Promise<any> {
    const prompt = this.buildAggregationPrompt(results);

    const message = await this.anthropic.messages.create({
      model: "claude-sonnet-4-6-20250514",
      max_tokens: 4096,
      messages: [
        {
          role: "user",
          content: prompt
        }
      ]
    });

    return {
      aggregated: message.content[0].text,
      sourceResults: results.map(r => ({
        agentId: r.agentId,
        summary: typeof r.result === 'string'
          ? r.result.substring(0, 200) + '...'
          : JSON.stringify(r.result).substring(0, 200) + '...'
      }))
    };
  }

  /**
   * Agregação simples (fallback)
   */
  private simpleAggregate(results: any[]): any {
    // Tentar combinar resultados que são arrays
    const allArrays = results.every(r => Array.isArray(r.result));

    if (allArrays) {
      const combined = results.flatMap(r => r.result);
      return combined;
    }

    // Tentar combinar resultados que são objetos
    const allObjects = results.every(r => typeof r.result === 'object' && r.result !== null);

    if (allObjects) {
      const combined: any = {};
      for (const r of results) {
        Object.assign(combined, r.result);
      }
      return combined;
    }

    // Concatenar strings
    const allStrings = results.every(r => typeof r.result === 'string');

    if (allStrings) {
      return results.map(r => r.result).join('\n\n---\n\n');
    }

    // Fallback: retornar array de resultados
    return results.map(r => r.result);
  }

  /**
   * Constrói prompt de agregação
   */
  private buildAggregationPrompt(results: any[]): string {
    const resultsText = results.map((r, i) => `
Result ${i + 1} (from ${r.agentId}):
${typeof r.result === 'string' ? r.result : JSON.stringify(r.result, null, 2)}
`).join('\n');

    return `Please aggregate the following results into a coherent and comprehensive response.

Your task is to:
1. Identify the main points from each result
2. Resolve any contradictions or conflicts
3. Organize information logically
4. Create a unified, well-structured response

Results to aggregate:
${resultsText}

Provide the aggregated response below:`;
  }

  /**
   * Resolve conflitos entre resultados
   */
  async resolveConflicts(results: any[]): Promise<any> {
    logger.info('Resolving conflicts between results');

    // Detectar conflitos
    const conflicts = this.detectConflicts(results);

    if (conflicts.length === 0) {
      return this.aggregate(results);
    }

    logger.info(`Found ${conflicts.length} conflicts, resolving...`);

    const prompt = this.buildConflictResolutionPrompt(results, conflicts);

    try {
      const message = await this.anthropic.messages.create({
        model: "claude-opus-4-6-20250514",
        max_tokens: 2048,
        messages: [
          {
            role: "user",
            content: prompt
          }
        ]
      });

      return {
        resolved: message.content[0].text,
        conflicts,
        resolutionMethod: 'ai'
      };

    } catch (error) {
      logger.error(`Error resolving conflicts: ${error}`);
      // Fallback: usar primeiro resultado
      return results[0].result;
    }
  }

  /**
   * Detecta conflitos entre resultados
   */
  private detectConflicts(results: any[]): Array<{ type: string; description: string }> {
    const conflicts: Array<{ type: string; description: string }> = [];

    // Detecção simples baseada em string matching
    if (results.length >= 2) {
      const first = typeof results[0].result === 'string'
        ? results[0].result.toLowerCase()
        : JSON.stringify(results[0].result).toLowerCase();

      const second = typeof results[1].result === 'string'
        ? results[1].result.toLowerCase()
        : JSON.stringify(results[1].result).toLowerCase();

      // Verificar afirmações contraditórias simples
      const contradictions = [
        ['true', 'false'],
        ['yes', 'no'],
        ['correct', 'incorrect'],
        ['supported', 'not supported']
      ];

      for (const [word1, word2] of contradictions) {
        if (first.includes(word1) && second.includes(word2)) {
          conflicts.push({
            type: 'contradiction',
            description: `Found contradictory terms: "${word1}" vs "${word2}"`
          });
        }
      }
    }

    return conflicts;
  }

  /**
   * Constrói prompt para resolução de conflitos
   */
  private buildConflictResolutionPrompt(results: any[], conflicts: any[]): string {
    return `The following results contain conflicts that need to be resolved:

Conflicts detected:
${conflicts.map((c, i) => `${i + 1}. ${c.type}: ${c.description}`).join('\n')}

Results:
${results.map((r, i) => `Result ${i + 1}:\n${typeof r.result === 'string' ? r.result : JSON.stringify(r.result, null, 2)}`).join('\n\n')}

Please analyze these conflicts and provide a resolved output that:
1. Acknowledges the conflicting information
2. Explains which information is more reliable and why
3. Provides a unified, coherent conclusion

Resolved output:`;
  }
}
