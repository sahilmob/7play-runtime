grammar PrimitiveCoreStatementsSpike

interface Expression {}
interface ScalarExpr extends Expression {}
interface BooleanExpr extends Expression {}
interface Statement {}

interface LetStatement extends Statement {
    name: string
    value: ScalarExpr
}

interface SetStatement extends Statement {
    target: string
    value: ScalarExpr
}

interface IfStatement extends Statement {
    condition: BooleanExpr
    thenBranch: Statement[]
    elseBranch: Statement[]
}

interface NumberLiteralExpr extends ScalarExpr {
    value?: number
}

interface BooleanLiteralExpr extends BooleanExpr {
    value?: string
}

interface RefExpr extends ScalarExpr, BooleanExpr {
    name: string
}

interface GtScalarExpr extends BooleanExpr {
    left: ScalarExpr
    right: ScalarExpr
}

entry CoreStatementsDocument:
    (statements+=StatementCore ';')*;

StatementCore returns Statement:
    LetStatement |
    SetStatement;

LetStatement returns LetStatement:
    'let' name=ID value=ScalarExpr;

SetStatement returns SetStatement:
    'set' target=ID value=ScalarExpr;

BooleanExpr returns BooleanExpr:
    ScalarComparisonExpr | BooleanLiteralExpr | RefExpr | '(' BooleanExpr ')';

ScalarComparisonExpr returns BooleanExpr:
    ScalarExpr {GtScalarExpr.left=current} '>' right=ScalarExpr;

ScalarExpr returns ScalarExpr:
    NumberLiteralExpr | RefExpr | '(' ScalarExpr ')';

RefExpr returns RefExpr:
    name=ID;

NumberLiteralExpr returns NumberLiteralExpr:
    value=NUMBER;

BooleanLiteralExpr returns BooleanLiteralExpr:
    value=('true' | 'false');

hidden terminal WS: /\s+/;
terminal ID: /[_a-zA-Z][\w_]*/;
terminal NUMBER returns number: /-?(0|[1-9][0-9]*)(\.[0-9]+)?/;

hidden terminal ML_COMMENT: /\/\*[\s\S]*?\*\//;
hidden terminal SL_COMMENT: /\/\/[^\n\r]*/;
