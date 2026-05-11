grammar Primitive2DExplicitSpike

import './primitive-core-explicit-spike'

interface BuiltinScalarRefExpr extends ScalarExpr {
    name: string
}

interface LocalScalarRefExpr extends ScalarExpr {
    name: string
}

interface EntityScalarAccessExpr extends ScalarExpr {
    entity: string
    member: string
}

interface ControllerScalarAccessExpr extends ScalarExpr {
    controller: string
    member: string
}

interface ControllerBooleanAccessExpr extends BooleanExpr {
    controller: string
    member: string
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

entry Primitive2DExplicitDocument:
    scalar=ScalarExpr
    boolean=BooleanExpr
    text=StringExpr;

BuiltinScalarRefExpr returns BuiltinScalarRefExpr:
    name=('width' | 'height' | 'dt');

LocalScalarRefExpr returns LocalScalarRefExpr:
    'local' name=ID;

EntityScalarAccessExpr returns EntityScalarAccessExpr:
    'entity' entity=ID '.' member=ID;

ControllerScalarAccessExpr returns ControllerScalarAccessExpr:
    'controller' controller=ID '.' member=ID;

ControllerBooleanAccessExpr returns ControllerBooleanAccessExpr:
    'controllerBool' controller=ID '.' member=ID;

ScalarAtom2D returns ScalarExpr:
    CoreScalarPrimaryExpr |
    BuiltinScalarRefExpr |
    LocalScalarRefExpr |
    EntityScalarAccessExpr |
    ControllerScalarAccessExpr;

ScalarExpr returns ScalarExpr:
    AddScalarExpr2D |
    SubScalarExpr2D |
    ScalarMulExpr2D;

AddScalarExpr2D returns AddScalarExpr:
    left=ScalarMulExpr2D '+' right=ScalarExpr;

SubScalarExpr2D returns SubScalarExpr:
    left=ScalarMulExpr2D '-' right=ScalarExpr;

ScalarMulExpr2D returns ScalarExpr:
    MulScalarExpr2D |
    DivScalarExpr2D |
    ScalarPrimaryExpr2D;

MulScalarExpr2D returns MulScalarExpr:
    left=ScalarPrimaryExpr2D '*' right=ScalarMulExpr2D;

DivScalarExpr2D returns DivScalarExpr:
    left=ScalarPrimaryExpr2D '/' right=ScalarMulExpr2D;

ScalarPrimaryExpr2D returns ScalarExpr:
    ScalarAtom2D |
    '(' ScalarExpr ')';

BooleanAtom2D returns BooleanExpr:
    BooleanLiteralExpr |
    EqScalarExpr2D |
    NeScalarExpr2D |
    GteScalarExpr2D |
    LteScalarExpr2D |
    GtScalarExpr2D |
    LtScalarExpr2D |
    ControllerBooleanAccessExpr;

BooleanExpr returns BooleanExpr:
    OrBooleanExpr2D |
    BooleanAndExpr2D;

OrBooleanExpr2D returns OrBooleanExpr:
    left=BooleanAndExpr2D '||' right=BooleanExpr;

BooleanAndExpr2D returns BooleanExpr:
    AndBooleanExpr2D |
    BooleanUnaryExpr2D;

AndBooleanExpr2D returns AndBooleanExpr:
    left=BooleanUnaryExpr2D '&&' right=BooleanAndExpr2D;

BooleanUnaryExpr2D returns BooleanExpr:
    NotBooleanExpr2D |
    BooleanPrimaryExpr2D;

NotBooleanExpr2D returns NotBooleanExpr:
    '!' value=BooleanUnaryExpr2D;

BooleanPrimaryExpr2D returns BooleanExpr:
    BooleanAtom2D |
    '(' BooleanExpr ')';

EqScalarExpr2D returns EqScalarExpr:
    left=ScalarExpr '==' right=ScalarExpr;

NeScalarExpr2D returns NeScalarExpr:
    left=ScalarExpr '!=' right=ScalarExpr;

GteScalarExpr2D returns GteScalarExpr:
    left=ScalarExpr '>=' right=ScalarExpr;

LteScalarExpr2D returns LteScalarExpr:
    left=ScalarExpr '<=' right=ScalarExpr;

GtScalarExpr2D returns GtScalarExpr:
    left=ScalarExpr '>' right=ScalarExpr;

LtScalarExpr2D returns LtScalarExpr:
    left=ScalarExpr '<' right=ScalarExpr;

StringExpr returns StringExpr:
    ConditionalStringExpr2D |
    ConcatStringExpr2D |
    FixedStringExpr2D |
    StringLiteralExpr;

ConcatStringExpr2D returns ConcatStringExpr2D:
    'concat' '[' parts+=StringExpr (',' parts+=StringExpr)* ']';

FixedStringExpr2D returns FixedStringExpr2D:
    'fixed' '(' value=ScalarExpr ')' digits=NUMBER;

ConditionalStringExpr2D returns ConditionalStringExpr2D:
    'if' condition=BooleanExpr thenValue=StringExpr elseValue=StringExpr;
