grammar Primitive2DSpike

import './primitive-core-spike'

interface BuiltinScalarRefExpr extends ScalarExpr {
    name: string
}

interface LocalScalarRefExpr extends ScalarExpr {
    name: string
}

interface EntityScalarAccessExpr extends ScalarExpr {
    entity: string
    access: Access[]
}

interface ControllerScalarAccessExpr extends ScalarExpr {
    controller: string
    access: Access[]
}

interface EntityBooleanAccessExpr extends BooleanExpr {
    entity: string
    access: Access[]
}

interface ControllerBooleanAccessExpr extends BooleanExpr {
    controller: string
    access: Access[]
}

interface ScalarComparisonExpr2D extends BooleanExpr {
    left: ScalarExpr
    operator: string
    right: ScalarExpr
}

interface ConcatStringExpr2D extends StringExpr {
    parts: StringExpr[]
}

interface FixedStringExpr2D extends StringExpr {
    value: ScalarExpr
    digits: number
}

interface ConditionalStringExpr2D extends StringExpr {
    condition: BooleanExpr
    thenValue: StringExpr
    elseValue: StringExpr
}

entry Primitive2DDocument:
    scalar=ScalarExpr
    boolean=BooleanExpr
    text=StringExpr;

BuiltinScalarRefExpr returns BuiltinScalarRefExpr:
    name=('width' | 'height' | 'dt');

LocalScalarRefExpr returns LocalScalarRefExpr:
    'local' name=ID;

EntityScalarAccessExpr returns EntityScalarAccessExpr:
    'entity' entity=ID access+=PropertyAccessSegment+;

ControllerScalarAccessExpr returns ControllerScalarAccessExpr:
    'controller' controller=ID access+=AccessSegment+;

EntityBooleanAccessExpr returns EntityBooleanAccessExpr:
    'entityBool' entity=ID access+=PropertyAccessSegment+;

ControllerBooleanAccessExpr returns ControllerBooleanAccessExpr:
    'controllerBool' controller=ID access+=AccessSegment+;

ScalarAtom2D returns ScalarExpr:
    CoreScalarPrimaryExpr |
    BuiltinScalarRefExpr |
    LocalScalarRefExpr |
    EntityScalarAccessExpr |
    ControllerScalarAccessExpr;

ScalarExpr returns ScalarExpr:
    ScalarAddExpr;

ScalarAddExpr returns ScalarExpr:
    ScalarMulExpr
    ({infer AddScalarExpr.left=current} '+' right=ScalarMulExpr
    | {infer SubScalarExpr.left=current} '-' right=ScalarMulExpr)*;

ScalarMulExpr returns ScalarExpr:
    ScalarPrimaryExpr2D
    ({infer MulScalarExpr.left=current} '*' right=ScalarPrimaryExpr2D
    | {infer DivScalarExpr.left=current} '/' right=ScalarPrimaryExpr2D)*;

ScalarPrimaryExpr2D returns ScalarExpr:
    ScalarAtom2D |
    '(' ScalarExpr ')';

ScalarComparisonExpr2D returns ScalarComparisonExpr2D:
    left=ScalarExpr operator=('==' | '!=' | '>' | '>=' | '<' | '<=') right=ScalarExpr;

BooleanAtom2D returns BooleanExpr:
    CoreBooleanPrimaryExpr |
    ScalarComparisonExpr2D |
    EntityBooleanAccessExpr |
    ControllerBooleanAccessExpr;

BooleanExpr returns BooleanExpr:
    BooleanOrExpr2D;

BooleanOrExpr2D returns BooleanExpr:
    BooleanAndExpr2D
    ({infer OrBooleanExpr.left=current} '||' right=BooleanAndExpr2D)*;

BooleanAndExpr2D returns BooleanExpr:
    BooleanUnaryExpr2D
    ({infer AndBooleanExpr.left=current} '&&' right=BooleanUnaryExpr2D)*;

BooleanUnaryExpr2D returns BooleanExpr:
    {infer NotBooleanExpr} '!' operand=BooleanUnaryExpr2D |
    BooleanPrimaryExpr2D;

BooleanPrimaryExpr2D returns BooleanExpr:
    BooleanAtom2D |
    '(' BooleanExpr ')';

StringExpr returns StringExpr:
    ConditionalStringExpr2D |
    ConcatStringExpr2D |
    FixedStringExpr2D |
    StringPrimaryExpr2D;

StringPrimaryExpr2D returns StringExpr:
    CoreStringPrimaryExpr;

ConcatStringExpr2D returns ConcatStringExpr2D:
    'concat' '[' parts+=StringExpr (',' parts+=StringExpr)* ']';

FixedStringExpr2D returns FixedStringExpr2D:
    'fixed' '(' value=ScalarExpr ')' digits=NUMBER;

ConditionalStringExpr2D returns ConditionalStringExpr2D:
    'if' condition=BooleanExpr thenValue=StringExpr elseValue=StringExpr;
