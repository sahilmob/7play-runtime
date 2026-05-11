grammar Primitive2DReceiverSpike

import 'primitive-core-refs-spike';

interface Program2DReceiver {
    components: Component2DReceiver[]
    systems: System2DReceiver[]
    events: Event2DReceiver[]
    children: ChildEntity2DReceiver[]
}

interface ChildEntity2DReceiver {
    name: string
    components: Component2DReceiver[]
    systems: System2DReceiver[]
    events: Event2DReceiver[]
}

interface Component2DReceiver {}
interface System2DReceiver {}
interface Event2DReceiver {
    name: string
    callbacks: System2DReceiver[]
}

entry Program2DReceiver returns Program2DReceiver:
    'entity' '{'
        ('components' '[' (components+=Component2DReceiver ';')* ']' ';')?
        ('systems' '[' (systems+=System2DReceiver ';')* ']' ';')?
        ('events' '[' (events+=Event2DReceiver)* ']' ';')?
        ('children' '[' (children+=ChildEntity2DReceiver)* ']' ';')?
    '}' ';';

ChildEntity2DReceiver returns ChildEntity2DReceiver:
    '{'
        'name' name=ID ';'
        ('components' '[' (components+=Component2DReceiver ';')* ']' ';')?
        ('systems' '[' (systems+=System2DReceiver ';')* ']' ';')?
        ('events' '[' (events+=Event2DReceiver)* ']' ';')?
    '}' ';';

Component2DReceiver returns Component2DReceiver:
    PosComponent |
    ScaleComponent |
    TextComponent |
    VelocityComponent;

PosComponent:
    'pos' value=Vec2Expr;

ScaleComponent:
    'scale' (scalar=ScalarExpr | vec2=Vec2CtorExpr);

TextComponent:
    'text' value=StringExpr;

VelocityComponent:
    'velocity' value=Vec2Expr;

System2DReceiver returns System2DReceiver:
    MoveBySystem |
    RotateBySystem |
    DrawRectSystem |
    SetSystem |
    LetSystem |
    SoundControllerDecl |
    CallSystem;

MoveBySystem:
    'moveBy' value=Vec2Expr;

RotateBySystem:
    'rotateBy' value=ScalarExpr;

DrawRectSystem:
    'drawRect' pos=Vec2Expr width=ScalarExpr height=ScalarExpr;

SetSystem:
    'set' target=GenericRefExpr value=ExprArg;

LetSystem:
    'let' name=ID value=ScalarExpr;

SoundControllerDecl:
    name=ID 'soundController' sound=STRING;

CallSystem:
    'call' target=GenericRefExpr ('(' (args+=ExprArg (',' args+=ExprArg)*)? ')')?;

Event2DReceiver returns Event2DReceiver:
    KeyPressEvent | UpdateEvent;

KeyPressEvent:
    name=ID 'keyPress' key=ID '{' (callbacks+=System2DReceiver ';')* '}' ';';

UpdateEvent:
    name=ID 'update' '{' (callbacks+=System2DReceiver ';')* '}' ';';
