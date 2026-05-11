grammar Primitive2DCallSpike

import 'primitive-core-call-spike';

interface Program2DCall {
    systems: Statement[]
}

interface Vec2Expr extends Expression, CallArg {}

interface Vec2CtorExpr extends Vec2Expr {
    x: ScalarExpr
    y: ScalarExpr
}

interface EntityTarget extends CallTarget {
    name: string
    method: string
}

interface EventTarget extends CallTarget {
    name: string
    method: string
}

interface ControllerTarget extends CallTarget {
    name: string
    method: string
}

interface MoveByStatement extends Statement {
    value: Vec2Expr
}

entry Program2DCall returns Program2DCall:
    'entity' '{'
        'systems' '[' (systems+=Statement2D ';')* ']' ';'
    '}' ';';

Statement2D returns Statement:
    StatementCore |
    CallStatement2D |
    MoveByStatement;

CallStatement2D returns CallStatement:
    target=CallTarget2D '(' (args+=CallArg2D (',' args+=CallArg2D)*)? ')';

CallTarget2D returns CallTarget:
    EntityTarget2D |
    EventTarget2D |
    ControllerTarget2D;

EntityTarget2D returns EntityTarget:
    'entity' name=ID '.' method=ID;

EventTarget2D returns EventTarget:
    'event' name=ID '.' method=ID;

ControllerTarget2D returns ControllerTarget:
    'controller' name=ID '.' method=ID;

CallArg2D returns CallArg:
    ScalarExpr |
    StringExpr |
    BooleanExpr |
    Vec2Expr;

MoveByStatement returns MoveByStatement:
    'moveBy' value=Vec2Expr;

Vec2Expr returns Vec2Expr:
    Vec2CtorExpr | RefExpr;

Vec2CtorExpr returns Vec2CtorExpr:
    'vec2' '(' x=ScalarExpr ',' y=ScalarExpr ')';
