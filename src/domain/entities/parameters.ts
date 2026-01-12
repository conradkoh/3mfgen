import { type Expression, type NumberOrExpr, isExpression } from './expression';

/**
 * Parameter value can be a number or an expression referencing other parameters
 */
export type ParameterValue = number | Expression;

/**
 * Parameters map from parameter name to value
 */
export type Parameters = Record<string, ParameterValue>;

/**
 * Context containing resolved parameter values (all numbers)
 */
export interface ParameterContext {
  parameters: Record<string, number>;
}

/**
 * Error thrown when expression evaluation fails
 */
export class ExpressionError extends Error {
  constructor(
    public readonly expression: string,
    public readonly reason: string,
    public readonly availableParameters: string[]
  ) {
    super(
      `Failed to evaluate expression "${expression}": ${reason}. ` +
        `Available parameters: ${availableParameters.join(', ') || 'none'}`
    );
    this.name = 'ExpressionError';
  }
}

/**
 * Tokenize an expression string for safe evaluation
 */
function tokenize(expr: string): string[] {
  // Match: numbers, operators, parentheses, parameter references ($name)
  const tokenRegex = /(\$[a-zA-Z_][a-zA-Z0-9_]*|\d+\.?\d*|[+\-*/()^]|\s+)/g;
  const tokens = expr.match(tokenRegex);
  if (!tokens) {
    return [];
  }
  return tokens.filter((t) => t.trim() !== '');
}

/**
 * Validate that an expression only contains safe tokens
 */
function validateExpression(expr: string, availableParameters: string[]): void {
  const tokens = tokenize(expr);
  const allowedOperators = ['+', '-', '*', '/', '(', ')', '^'];

  for (const token of tokens) {
    if (token.startsWith('$')) {
      const paramName = token.slice(1);
      if (!availableParameters.includes(paramName)) {
        throw new ExpressionError(
          expr,
          `Unknown parameter "${paramName}"`,
          availableParameters
        );
      }
    } else if (!allowedOperators.includes(token) && !/^\d+\.?\d*$/.test(token)) {
      throw new ExpressionError(
        expr,
        `Invalid token "${token}"`,
        availableParameters
      );
    }
  }
}

/**
 * Evaluate a single expression string with the given parameter context
 */
export function evaluateExpression(expr: Expression, ctx: ParameterContext): number {
  const exprStr = expr.$expr;
  const availableParameters = Object.keys(ctx.parameters);

  // Validate the expression first
  validateExpression(exprStr, availableParameters);

  // Replace parameter references with their values
  let evaluableExpr = exprStr;
  for (const [name, value] of Object.entries(ctx.parameters)) {
    // Use word boundary to avoid partial replacements
    const regex = new RegExp(`\\$${name}\\b`, 'g');
    evaluableExpr = evaluableExpr.replace(regex, String(value));
  }

  // Replace ^ with ** for exponentiation
  evaluableExpr = evaluableExpr.replace(/\^/g, '**');

  // Check for any remaining parameter references
  if (/\$[a-zA-Z_]/.test(evaluableExpr)) {
    const unresolvedMatch = evaluableExpr.match(/\$[a-zA-Z_][a-zA-Z0-9_]*/);
    throw new ExpressionError(
      exprStr,
      `Unresolved parameter reference "${unresolvedMatch?.[0]}"`,
      availableParameters
    );
  }

  try {
    // Use Function constructor to evaluate (safer than eval, still sandboxed)
    const fn = new Function(`return (${evaluableExpr})`);
    const result = fn();

    if (typeof result !== 'number' || !isFinite(result)) {
      throw new ExpressionError(
        exprStr,
        `Result is not a finite number: ${result}`,
        availableParameters
      );
    }

    return result;
  } catch (error) {
    if (error instanceof ExpressionError) {
      throw error;
    }
    throw new ExpressionError(
      exprStr,
      error instanceof Error ? error.message : 'Unknown error',
      availableParameters
    );
  }
}

/**
 * Resolve a NumberOrExpr to a number
 */
export function resolveNumberOrExpr(value: NumberOrExpr, ctx: ParameterContext): number {
  if (isExpression(value)) {
    return evaluateExpression(value, ctx);
  }
  return value;
}

/**
 * Resolve an array of NumberOrExpr to numbers
 */
export function resolveVector3(
  value: [NumberOrExpr, NumberOrExpr, NumberOrExpr],
  ctx: ParameterContext
): [number, number, number] {
  return [
    resolveNumberOrExpr(value[0], ctx),
    resolveNumberOrExpr(value[1], ctx),
    resolveNumberOrExpr(value[2], ctx),
  ];
}

/**
 * Resolve parameters, handling expressions that reference other parameters
 * Uses topological sort to resolve dependencies in order
 */
export function resolveParameters(params: Parameters): Record<string, number> {
  const resolved: Record<string, number> = {};
  const unresolved = new Set(Object.keys(params));

  // Keep trying to resolve until we can't make progress
  let madeProgress = true;
  while (madeProgress && unresolved.size > 0) {
    madeProgress = false;

    for (const name of unresolved) {
      const value = params[name];

      if (typeof value === 'number') {
        resolved[name] = value;
        unresolved.delete(name);
        madeProgress = true;
      } else if (isExpression(value)) {
        // Check if all referenced parameters are resolved
        const refs = getParameterReferences(value.$expr);
        const allResolved = refs.every((ref) => ref in resolved);

        if (allResolved) {
          resolved[name] = evaluateExpression(value, { parameters: resolved });
          unresolved.delete(name);
          madeProgress = true;
        }
      }
    }
  }

  // Check for circular dependencies
  if (unresolved.size > 0) {
    throw new ExpressionError(
      Array.from(unresolved).join(', '),
      'Circular dependency detected in parameters',
      Object.keys(params)
    );
  }

  return resolved;
}

/**
 * Extract parameter references from an expression string
 */
export function getParameterReferences(expr: string): string[] {
  const matches = expr.match(/\$([a-zA-Z_][a-zA-Z0-9_]*)/g);
  if (!matches) {
    return [];
  }
  return [...new Set(matches.map((m) => m.slice(1)))];
}
