grammar Primitive2DAmbiguitySpike

import 'primitive-core-refs-spike';

interface Program2DAmbiguity {
    components: Component2DAmbiguity[]
    systems: System2DAmbiguity[]
}

interface Component2DAmbiguity {}
interface System2DAmbiguity {}

entry Program2DAmbiguity returns Program2DAmbiguity:
    'entity' '{'
        ('components' '[' (components+=Component2DAmbiguity ';')* ']' ';')?
        ('systems' '[' (systems+=System2DAmbiguity ';')* ']' ';')?
    '}' ';';

Component2DAmbiguity returns Component2DAmbiguity:
    PosComponent |
    VelocityComponent |
    RectComponent |
    OpacityComponent;

PosComponent:
    'pos' value=Vec2Expr;

VelocityComponent:
    'velocity' value=Vec2Expr;

RectComponent:
    'rect' width=ScalarExpr height=ScalarExpr;

OpacityComponent:
    'opacity' value=ScalarExpr;

System2DAmbiguity returns System2DAmbiguity:
    DrawRectSystem |
    MoveBySystem |
    RotateBySystem |
    SetVolumeSystem;

DrawRectSystem:
    'drawRect' pos=Vec2Expr width=ScalarExpr height=ScalarExpr;

MoveBySystem:
    'moveBy' by=Vec2Expr;

RotateBySystem:
    'rotateBy' by=ScalarExpr;

SetVolumeSystem:
    'setVolume' value=ScalarExpr;
