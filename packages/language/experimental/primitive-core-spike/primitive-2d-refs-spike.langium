grammar Primitive2DRefsSpike

import 'primitive-core-refs-spike';

interface Program2D {
    components: Component2D[]
    systems: System2D[]
    events: Event2D[]
}

interface Component2D {}
interface System2D {}
interface Event2D {}

entry Program2D returns Program2D:
    'entity' '{'
        ('components' '[' (components+=Component2D ';')* ']' ';')?
        ('systems' '[' (systems+=System2D ';')* ']' ';')?
        ('events' '[' (events+=Event2D)* ']' ';')?
    '}' ';';

Component2D returns Component2D:
    PosComponent |
    TextComponent |
    SpeedComponent;

PosComponent:
    'pos' value=Vec2Expr;

TextComponent:
    'text' value=StringExpr;

SpeedComponent:
    'speed' value=ScalarExpr;

System2D returns System2D:
    SetSystem |
    MoveBySystem |
    IfSystem |
    SoundControllerDecl |
    CallSystem;

SetSystem:
    'set' target=GenericRefExpr value=ExprArg;

MoveBySystem:
    'moveBy' value=Vec2Expr;

IfSystem:
    'if' condition=BooleanExpr '{' (thenBranch+=System2D ';')* '}' ('else' '{' (elseBranch+=System2D ';')* '}')?;

SoundControllerDecl:
    name=ID 'soundController' sound=STRING;

CallSystem:
    'call' target=GenericRefExpr;

Event2D returns Event2D:
    KeyPressEvent | UpdateEvent;

KeyPressEvent:
    name=ID 'keyPress' key=ID '{' (callbacks+=System2D ';')* '}' ';';

UpdateEvent:
    name=ID 'update' '{' (callbacks+=System2D ';')* '}' ';';
