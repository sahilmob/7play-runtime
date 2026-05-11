grammar PrimitiveCoreRefsSpike

interface ScalarExpr {}
interface StringExpr {}
interface BooleanExpr {}
interface Vec2Expr {}

interface AccessExpr {
    access: Access[]
}

interface GenericRefExpr extends AccessExpr, ScalarExpr, StringExpr, BooleanExpr, Vec2Expr {
    name: string
}

interface Access {
    member: string
}

interface PropertyAccess extends Access {}

interface CallAccess extends Access {
    args: ExprArg[]
}

interface NumberLiteralExpr extends ScalarExpr {
    value?: number
}

interface StringLiteralExpr extends StringExpr {
    value: string
}

interface BooleanLiteralExpr extends BooleanExpr {
    value?: string
}

interface AddScalarExpr extends ScalarExpr {
    left: ScalarExpr
    right: ScalarExpr
}

interface SubScalarExpr extends ScalarExpr {
    left: ScalarExpr
    right: ScalarExpr
}

interface MulScalarExpr extends ScalarExpr {
    left: ScalarExpr
    right: ScalarExpr
}

interface DivScalarExpr extends ScalarExpr {
    left: ScalarExpr
    right: ScalarExpr
}

interface EqScalarExpr extends BooleanExpr {
    left: ScalarExpr
    right: ScalarExpr
}

interface NeScalarExpr extends BooleanExpr {
    left: ScalarExpr
    right: ScalarExpr
}

interface GtScalarExpr extends BooleanExpr {
    left: ScalarExpr
    right: ScalarExpr
}

interface GteScalarExpr extends BooleanExpr {
    left: ScalarExpr
    right: ScalarExpr
}

interface LtScalarExpr extends BooleanExpr {
    left: ScalarExpr
    right: ScalarExpr
}

interface LteScalarExpr extends BooleanExpr {
    left: ScalarExpr
    right: ScalarExpr
}

interface NotBooleanExpr extends BooleanExpr {
    value: BooleanExpr
}

interface AndBooleanExpr extends BooleanExpr {
    left: BooleanExpr
    right: BooleanExpr
}

interface OrBooleanExpr extends BooleanExpr {
    left: BooleanExpr
    right: BooleanExpr
}

interface ConcatStringExpr extends StringExpr {
    parts: StringExpr[]
}

interface FixedStringExpr extends StringExpr {
    value: ScalarExpr
    digits?: number
}

interface ConditionalStringExpr extends StringExpr {
    condition: BooleanExpr
    thenValue: StringExpr
    elseValue: StringExpr
}

interface Vec2CtorExpr extends Vec2Expr {
    x: ScalarExpr
    y: ScalarExpr
}

entry CoreRefsDocument:
    scalar=ScalarExpr text=StringExpr truthy=BooleanExpr vector=Vec2Expr?;

StringExpr returns StringExpr:
    ConditionalStringExpr | ConcatStringExpr | FixedStringExpr | StringLiteralExpr | GenericRefExpr;

ConcatStringExpr returns ConcatStringExpr:
    'concat' '[' parts+=StringExpr (',' parts+=StringExpr)* ']';

FixedStringExpr returns FixedStringExpr:
    'fixed' '(' value=ScalarExpr ')' digits=NUMBER;

ConditionalStringExpr returns ConditionalStringExpr:
    'if' condition=BooleanExpr thenValue=StringExpr elseValue=StringExpr;

BooleanExpr returns BooleanExpr:
    BooleanOrExpr;

BooleanOrExpr returns BooleanExpr:
    BooleanAndExpr ({OrBooleanExpr.left=current} '||' right=BooleanAndExpr)*;

BooleanAndExpr returns BooleanExpr:
    BooleanUnaryExpr ({AndBooleanExpr.left=current} '&&' right=BooleanUnaryExpr)*;

BooleanUnaryExpr returns BooleanExpr:
    {NotBooleanExpr} '!' value=BooleanUnaryExpr |
    BooleanPrimaryExpr;

BooleanPrimaryExpr returns BooleanExpr:
    BooleanLiteralExpr |
    GenericRefExpr |
    ScalarComparisonExpr |
    '(' BooleanExpr ')';

ScalarComparisonExpr returns BooleanExpr:
    ScalarExpr (
        {EqScalarExpr.left=current} '==' right=ScalarExpr |
        {NeScalarExpr.left=current} '!=' right=ScalarExpr |
        {GteScalarExpr.left=current} '>=' right=ScalarExpr |
        {LteScalarExpr.left=current} '<=' right=ScalarExpr |
        {GtScalarExpr.left=current} '>' right=ScalarExpr |
        {LtScalarExpr.left=current} '<' right=ScalarExpr
    );

ScalarExpr returns ScalarExpr:
    ScalarAddExpr;

ScalarAddExpr returns ScalarExpr:
    ScalarMulExpr
    ({AddScalarExpr.left=current} '+' right=ScalarMulExpr
    | {SubScalarExpr.left=current} '-' right=ScalarMulExpr)*;

ScalarMulExpr returns ScalarExpr:
    ScalarPrimaryExpr
    ({MulScalarExpr.left=current} '*' right=ScalarPrimaryExpr
    | {DivScalarExpr.left=current} '/' right=ScalarPrimaryExpr)*;

ScalarPrimaryExpr returns ScalarExpr:
    NumberLiteralExpr |
    GenericRefExpr |
    '(' ScalarExpr ')';

Vec2Expr returns Vec2Expr:
    Vec2CtorExpr | GenericRefExpr;

Vec2CtorExpr returns Vec2CtorExpr:
    'vec2' '(' x=ScalarExpr ',' y=ScalarExpr ')';

GenericRefExpr returns GenericRefExpr:
    name=ID access+=AccessSegment*;

AccessSegment returns Access:
    PropertyAccessSegment |
    CallAccessSegment;

PropertyAccessSegment returns PropertyAccess:
    '.' member=ID;

CallAccessSegment returns CallAccess:
    '.' member=ID '(' (args+=ExprArg (',' args+=ExprArg)*)? ')';

ExprArg:
    ScalarExpr |
    StringExpr |
    BooleanExpr |
    Vec2Expr;

NumberLiteralExpr returns NumberLiteralExpr:
    value=NUMBER;

StringLiteralExpr returns StringLiteralExpr:
    value=STRING;

BooleanLiteralExpr returns BooleanLiteralExpr:
    value=('true' | 'false');

hidden terminal WS: /\s+/;
terminal ID: /[_a-zA-Z][\w_]*/;
terminal NUMBER returns number: /-?(0|[1-9][0-9]*)(\.[0-9]+)?/;
terminal STRING: /"(\\.|[^"\\])*"|'(\\.|[^'\\])*'/;

hidden terminal ML_COMMENT: /\/\*[\s\S]*?\*\//;
hidden terminal SL_COMMENT: /\/\/[^\n\r]*/;
