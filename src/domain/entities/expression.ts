/**
 * Expression type for parametric values
 * Used to define computed dimensions based on parameters
 */
export interface Expression {
  $expr: string;
}

/**
 * A value that can be either a literal number or an expression
 */
export type NumberOrExpr = number | Expression;

/**
 * Type guard to check if a value is an Expression
 */
export function isExpression(value: unknown): value is Expression {
  return (
    typeof value === 'object' &&
    value !== null &&
    '$expr' in value &&
    typeof (value as Expression).$expr === 'string'
  );
}

/**
 * Type guard to check if a value is a NumberOrExpr
 */
export function isNumberOrExpr(value: unknown): value is NumberOrExpr {
  return typeof value === 'number' || isExpression(value);
}
