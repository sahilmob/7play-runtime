grammar PrimitiveCoreGenericSpike

interface ScalarExpr {}

interface NumberLiteralExpr extends ScalarExpr {
    value: number
}

interface IdentifierExpr extends ScalarExpr {
    name: string
}

interface Access {
    member: string
}

interface PropertyAccess extends Access {}

interface CallAccess extends Access {}

interface ReferenceExpr extends ScalarExpr {
    target: IdentifierExpr
    access: Access[]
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

entry PrimitiveCoreGenericDocument:
    scalar=ScalarExpr;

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
    ReferenceExpr |
    '(' ScalarExpr ')';

NumberLiteralExpr returns NumberLiteralExpr:
    value=NUMBER;

IdentifierExpr returns IdentifierExpr:
    name=ID;

ReferenceExpr returns ReferenceExpr:
    target=IdentifierExpr access+=AccessSegment*;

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

hidden terminal ML_COMMENT: /\/\*[\s\S]*?\*\//;
hidden terminal SL_COMMENT: /\/\/[^\n\r]*/;
