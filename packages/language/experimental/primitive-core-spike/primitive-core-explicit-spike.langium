grammar PrimitiveCoreExplicitSpike

interface ScalarExpr {}
interface BooleanExpr {}
interface StringExpr {}

interface NumberLiteralExpr extends ScalarExpr {
    value: number
}

interface StringLiteralExpr extends StringExpr {
    value: string
}

interface BooleanLiteralExpr extends BooleanExpr {
    value: string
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

entry PrimitiveCoreExplicitDocument:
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
    AddScalarExpr |
    SubScalarExpr |
    CoreScalarMulExpr;

AddScalarExpr returns AddScalarExpr:
    left=CoreScalarMulExpr '+' right=CoreScalarExpr;

SubScalarExpr returns SubScalarExpr:
    left=CoreScalarMulExpr '-' right=CoreScalarExpr;

CoreScalarMulExpr returns ScalarExpr:
    MulScalarExpr |
    DivScalarExpr |
    CoreScalarPrimaryExpr;

MulScalarExpr returns MulScalarExpr:
    left=CoreScalarPrimaryExpr '*' right=CoreScalarMulExpr;

DivScalarExpr returns DivScalarExpr:
    left=CoreScalarPrimaryExpr '/' right=CoreScalarMulExpr;

CoreScalarPrimaryExpr returns ScalarExpr:
    NumberLiteralExpr |
    '(' CoreScalarExpr ')';

CoreBooleanExpr returns BooleanExpr:
    OrBooleanExpr |
    CoreBooleanAndExpr;

OrBooleanExpr returns OrBooleanExpr:
    left=CoreBooleanAndExpr '||' right=CoreBooleanExpr;

CoreBooleanAndExpr returns BooleanExpr:
    AndBooleanExpr |
    CoreBooleanUnaryExpr;

AndBooleanExpr returns AndBooleanExpr:
    left=CoreBooleanUnaryExpr '&&' right=CoreBooleanAndExpr;

CoreBooleanUnaryExpr returns BooleanExpr:
    NotBooleanExpr |
    CoreBooleanPrimaryExpr;

NotBooleanExpr returns NotBooleanExpr:
    '!' value=CoreBooleanUnaryExpr;

CoreBooleanPrimaryExpr returns BooleanExpr:
    BooleanLiteralExpr |
    EqScalarExpr |
    NeScalarExpr |
    GteScalarExpr |
    LteScalarExpr |
    GtScalarExpr |
    LtScalarExpr |
    '(' CoreBooleanExpr ')';

EqScalarExpr returns EqScalarExpr:
    left=CoreScalarExpr '==' right=CoreScalarExpr;

NeScalarExpr returns NeScalarExpr:
    left=CoreScalarExpr '!=' right=CoreScalarExpr;

GteScalarExpr returns GteScalarExpr:
    left=CoreScalarExpr '>=' right=CoreScalarExpr;

LteScalarExpr returns LteScalarExpr:
    left=CoreScalarExpr '<=' right=CoreScalarExpr;

GtScalarExpr returns GtScalarExpr:
    left=CoreScalarExpr '>' right=CoreScalarExpr;

LtScalarExpr returns LtScalarExpr:
    left=CoreScalarExpr '<' right=CoreScalarExpr;

CoreStringExpr returns StringExpr:
    StringLiteralExpr;

hidden terminal WS: /\s+/;
terminal ID: /[_a-zA-Z][\w_]*/;
terminal NUMBER returns number: /-?(0|[1-9][0-9]*)(\.[0-9]+)?/;
terminal STRING: /"(\\.|[^"\\])*"|'(\\.|[^'\\])*'/;

hidden terminal ML_COMMENT: /\/\*[\s\S]*?\*\//;
hidden terminal SL_COMMENT: /\/\/[^\n\r]*/;
