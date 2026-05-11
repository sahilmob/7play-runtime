grammar PrimitiveCoreSpike

interface ScalarExpr {}
interface BooleanExpr {}
interface StringExpr {}
interface NumberLiteralExpr extends ScalarExpr { value: number }
interface StringLiteralExpr extends StringExpr { value: string }
interface BooleanLiteralExpr extends BooleanExpr { value: string }
interface ScalarComparisonExpr extends BooleanExpr {
    left: ScalarExpr
    operator: string
    right: ScalarExpr
}

interface Access {
    member: string
}

interface PropertyAccess extends Access {}
interface CallAccess extends Access {}

entry PrimitiveCoreDocument:
    scalar=CoreScalarExpr
    boolean=CoreBooleanExpr
    text=CoreStringExpr;

NumberLiteralExpr returns NumberLiteralExpr:
    value=NUMBER;

StringLiteralExpr returns StringLiteralExpr:
    value=STRING;

BooleanLiteralExpr returns BooleanLiteralExpr:
    value=('true' | 'false');

CoreScalarExpr returns ScalarExpr:
    CoreScalarAddExpr;

CoreScalarAddExpr returns ScalarExpr:
    CoreScalarMulExpr
    ({infer AddScalarExpr.left=current} '+' right=CoreScalarMulExpr
    | {infer SubScalarExpr.left=current} '-' right=CoreScalarMulExpr)*;

CoreScalarMulExpr returns ScalarExpr:
    CoreScalarPrimaryExpr
    ({infer MulScalarExpr.left=current} '*' right=CoreScalarPrimaryExpr
    | {infer DivScalarExpr.left=current} '/' right=CoreScalarPrimaryExpr)*;

CoreScalarPrimaryExpr returns ScalarExpr:
    NumberLiteralExpr |
    '(' CoreScalarExpr ')';

CoreScalarComparisonExpr returns ScalarComparisonExpr:
    left=CoreScalarExpr operator=('==' | '!=' | '>' | '>=' | '<' | '<=') right=CoreScalarExpr;

CoreBooleanExpr returns BooleanExpr:
    CoreBooleanOrExpr;

CoreBooleanOrExpr returns BooleanExpr:
    CoreBooleanAndExpr
    ({infer OrBooleanExpr.left=current} '||' right=CoreBooleanAndExpr)*;

CoreBooleanAndExpr returns BooleanExpr:
    CoreBooleanUnaryExpr
    ({infer AndBooleanExpr.left=current} '&&' right=CoreBooleanUnaryExpr)*;

CoreBooleanUnaryExpr returns BooleanExpr:
    {infer NotBooleanExpr} '!' operand=CoreBooleanUnaryExpr |
    CoreBooleanPrimaryExpr;

CoreBooleanPrimaryExpr returns BooleanExpr:
    BooleanLiteralExpr |
    CoreScalarComparisonExpr |
    '(' CoreBooleanExpr ')';

CoreStringExpr returns StringExpr:
    CoreStringPrimaryExpr;

CoreStringPrimaryExpr returns StringExpr:
    StringLiteralExpr;

AccessSegment returns Access:
    PropertyAccessSegment |
    CallAccessSegment;

PropertyAccessSegment returns PropertyAccess:
    '.' member=ID;

CallAccessSegment returns CallAccess:
    '.' member=ID '(' ')';

hidden terminal WS: /\s+/;
terminal ID: /[_a-zA-Z][\w_]*/;
terminal NUMBER returns number: /-?(0|[1-9][0-9]*)(\.[0-9]+)?/;
terminal STRING: /"(\\.|[^"\\])*"|'(\\.|[^'\\])*'/;

hidden terminal ML_COMMENT: /\/\*[\s\S]*?\*\//;
hidden terminal SL_COMMENT: /\/\/[^\n\r]*/;
