grammar PrimitiveCoreCallSpike

interface Expression {}
interface ScalarExpr extends Expression {}
interface StringExpr extends Expression {}
interface BooleanExpr extends Expression {}
interface Statement {}
interface CallArg extends Expression {}
interface CallTarget {}

interface LetStatement extends Statement {
    name: string
    value: ScalarExpr
}

interface SetStatement extends Statement {
    target: string
    value: ScalarExpr
}

interface CallStatement extends Statement {
    target: CallTarget
    args: CallArg[]
}

interface NumberLiteralExpr extends ScalarExpr, CallArg {
    value?: number
}

interface StringLiteralExpr extends StringExpr, CallArg {
    value: string
}

interface BooleanLiteralExpr extends BooleanExpr, CallArg {
    value?: string
}

interface RefExpr extends ScalarExpr, StringExpr, BooleanExpr, CallArg {
    name: string
}

entry CoreCallDocument:
    (statements+=StatementCore ';')*;

StatementCore returns Statement:
    LetStatement |
    SetStatement;

LetStatement returns LetStatement:
    'let' name=ID value=ScalarExpr;

SetStatement returns SetStatement:
    'set' target=ID value=ScalarExpr;

ScalarExpr returns ScalarExpr:
    NumberLiteralExpr | RefExpr | '(' ScalarExpr ')';

StringExpr returns StringExpr:
    StringLiteralExpr | RefExpr;

BooleanExpr returns BooleanExpr:
    BooleanLiteralExpr | RefExpr | '(' BooleanExpr ')';

NumberLiteralExpr returns NumberLiteralExpr:
    value=NUMBER;

StringLiteralExpr returns StringLiteralExpr:
    value=STRING;

BooleanLiteralExpr returns BooleanLiteralExpr:
    value=('true' | 'false');

RefExpr returns RefExpr:
    name=ID;

hidden terminal WS: /\s+/;
terminal ID: /[_a-zA-Z][\w_]*/;
terminal NUMBER returns number: /-?(0|[1-9][0-9]*)(\.[0-9]+)?/;
terminal STRING: /"(\\.|[^"\\])*"|'(\\.|[^'\\])*'/;

hidden terminal ML_COMMENT: /\/\*[\s\S]*?\*\//;
hidden terminal SL_COMMENT: /\/\/[^\n\r]*/;
