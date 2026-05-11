grammar Primitive2DStatementsSpike

import 'primitive-core-statements-spike';

interface Program2DStatements {
    systems: Statement[]
}

interface MoveByStatement extends Statement {
    x: ScalarExpr
    y: ScalarExpr
}

interface RotateByStatement extends Statement {
    value: ScalarExpr
}

interface DrawRectStatement extends Statement {
    x: ScalarExpr
    y: ScalarExpr
    width: ScalarExpr
    height: ScalarExpr
}

entry Program2DStatements returns Program2DStatements:
    'entity' '{'
        'systems' '[' (systems+=Statement2D ';')* ']' ';'
    '}' ';';

Statement2D returns Statement:
    StatementCore |
    IfStatement2D |
    MoveByStatement |
    RotateByStatement |
    DrawRectStatement;

IfStatement2D returns IfStatement:
    'if' condition=BooleanExpr
    '{' (thenBranch+=Statement2D ';')* '}'
    ('else' '{' (elseBranch+=Statement2D ';')* '}')?;

MoveByStatement returns MoveByStatement:
    'moveBy' 'vec2' '(' x=ScalarExpr ',' y=ScalarExpr ')';

RotateByStatement returns RotateByStatement:
    'rotateBy' value=ScalarExpr;

DrawRectStatement returns DrawRectStatement:
    'drawRect'
    'vec2' '(' x=ScalarExpr ',' y=ScalarExpr ')'
    width=ScalarExpr
    height=ScalarExpr;
