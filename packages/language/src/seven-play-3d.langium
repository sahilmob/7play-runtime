grammar SevenPlay3D

import 'seven-play-core';

interface Program3D extends Program {
    models?: Models3D
}

interface Entity3D extends Entity {}

interface Models3D {
    items: ModelAsset[]
}

interface ModelAsset {
    name: string
    src: string
}

interface Vec3Expr extends Expression, CallArg {}

interface Vec3LiteralExpr extends Vec3Expr {
    x: ScalarExpr
    y: ScalarExpr
    z: ScalarExpr
}

entry Program3D returns Program3D:
    config=Config? models=Models3D? sounds=Sounds? root=RootEntity3D;

Config returns Config:
    'config' '{'
        ConfigSections3D
    '}' ';';

fragment ConfigSections3D:
    ('background' background=STRING ';')?;

Models3D returns Models3D:
    'models' '[' (items+=ModelAsset (',' items+=ModelAsset)*)? ']' ';';

ModelAsset returns ModelAsset:
    name=ID src=STRING;

Sound returns Sound:
    name=ID src=STRING;

Sounds returns Sounds:
    'sounds' '[' (items+=Sound (',' items+=Sound)*)? ']' ';';

RootEntity3D returns Entity3D:
    'entity' RootEntity3DBody;

ChildEntity3D returns Entity3D:
    ChildEntity3DBody;

fragment RootEntity3DBody:
    '{'
        Entity3DSectionList
    '}' ';';

fragment ChildEntity3DBody:
    '{'
        Entity3DSectionList
        'name' name=ID ';'
        Entity3DSectionList
    '}' ';';

fragment Entity3DSectionList:
    (Entity3DChildrenSection | Entity3DComponentsSection | Entity3DSystemsSection | Entity3DEventsSection)*;

fragment Entity3DChildrenSection:
    'children' '[' (children+=ChildEntity3D)* ']' ';';

fragment Entity3DComponentsSection:
    'components' '[' (components+=Component ';')* ']' ';';

fragment Entity3DSystemsSection:
    'systems' '[' (systems+=System ';')* ']' ';';

fragment Entity3DEventsSection:
    'events' '[' (events+=Event)* ']' ';';

Component returns Component:
    ModelComponent |
    Pos3DComponent |
    Rotate3DComponent |
    Scale3DComponent;

ModelComponent:
    'model' model=[ModelAsset:ID];

Pos3DComponent:
    'pos' pos=Vec3Expr;

Rotate3DComponent:
    'rotate' rotation=Vec3Expr;

Scale3DComponent:
    'scale' (scalar=ScalarExpr | vec3=Vec3LiteralExpr);

Vec3Expr returns Vec3Expr:
    Vec3LiteralExpr;

Vec3LiteralExpr returns Vec3LiteralExpr:
    'vec3' '(' x=ScalarExpr ',' y=ScalarExpr ',' z=ScalarExpr ')';

Event returns Event:
    TouchStart3DEvent |
    Update3DEvent;

TouchStart3DEvent:
    name=ID 'touchStart' EventCallbacks3D;

Update3DEvent:
    name=ID 'update' EventCallbacks3D;

fragment EventCallbacks3D:
    '{' (callbacks+=System ';')* '}' ';';

System returns System:
    SystemCore |
    DebugLog3DSystem |
    IfSystem |
    MoveBy3DSystem |
    MoveTo3DSystem |
    RotateBy3DSystem;

DebugLog3DSystem:
    'log' (args+=STRING)*;

MoveBy3DSystem:
    'moveBy' by=Vec3Expr;

MoveTo3DSystem:
    'moveTo' position=Vec3Expr;

RotateBy3DSystem:
    'rotateBy' by=Vec3Expr;

IfSystem returns IfSystem:
    'if' condition=BooleanExpr '{' (thenBranch+=System ';')* '}' ('else' '{' (elseBranch+=System ';')* '}')?;
