grammar SevenPlay3D

import 'seven-play-core';

interface Program3D extends Program {
    models?: Models3D
}

interface Entity3D extends Entity {}
interface DraggableComponent extends Component {}
interface DroppableComponent extends Component {}
interface GoalZoneComponent extends Component {}
interface SourceZoneComponent extends Component {
    stock: @StateBinding
}
interface BuildZoneComponent extends Component {
    progress: @StateBinding
    goal: @StateBinding
    complete: @StateBinding
}
interface CollectIntoSystem extends System {
    worker: @Entity
    carried: @StateBinding
    capacity: @StateBinding
}
interface DepositIntoSystem extends System {
    worker: @Entity
    carried: @StateBinding
}
interface CompleteBuildSystem extends System {}
interface Vec3RefExpr extends Vec3Expr, AccessExpr {
    target: @ReferenceTarget
}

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
    ('background' background=STRING ';')?
    ('view' view=ViewPreset3D ';')?;

ViewPreset3D returns string:
    'default' |
    'isometric';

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
        'name' name=Identifier ';'
        Entity3DSectionList
    '}' ';';

fragment Entity3DSectionList:
    (Entity3DChildrenSection | Entity3DComponentsSection | Entity3DStateSection | Entity3DSystemsSection | Entity3DEventsSection)*;

fragment Entity3DChildrenSection:
    'children' '[' (children+=ChildEntity3D)* ']' ';';

fragment Entity3DComponentsSection:
    'components' '[' (components+=Component ';')* ']' ';';

fragment Entity3DStateSection:
    'state' '[' (states+=StateBinding ';')* ']' ';';

fragment Entity3DSystemsSection:
    'systems' '[' (systems+=System ';')* ']' ';';

fragment Entity3DEventsSection:
    'events' '[' (events+=Event)* ']' ';';

StateBinding returns StateBinding:
    CoreStateBinding;

Component returns Component:
    DraggableComponent |
    DroppableComponent |
    GoalZoneComponent |
    SourceZoneComponent |
    BuildZoneComponent |
    ModelComponent |
    Pos3DComponent |
    Rotate3DComponent |
    Scale3DComponent |
    VisibleComponent;

DraggableComponent returns DraggableComponent:
    {DraggableComponent} 'draggable';

DroppableComponent returns DroppableComponent:
    {DroppableComponent} 'droppable';

GoalZoneComponent returns GoalZoneComponent:
    {GoalZoneComponent} 'goalZone';

SourceZoneComponent returns SourceZoneComponent:
    'sourceZone' 'stock' stock=[StateBinding:Identifier];

BuildZoneComponent returns BuildZoneComponent:
    'buildZone'
    'progress' progress=[StateBinding:Identifier]
    'goal' goal=[StateBinding:Identifier]
    'complete' complete=[StateBinding:Identifier];

ModelComponent:
    'model' model=[ModelAsset:ID];

Pos3DComponent:
    'pos' pos=Vec3Expr;

Rotate3DComponent:
    'rotate' rotation=Vec3Expr;

Scale3DComponent:
    'scale' (scalar=ScalarExpr | vec3=Vec3LiteralExpr);

VisibleComponent returns VisibleComponent:
    'visible' visible=BooleanExpr;

Vec3Expr returns Vec3Expr:
    Vec3LiteralExpr |
    Vec3RefExpr;

Vec3LiteralExpr returns Vec3LiteralExpr:
    'vec3' '(' x=ScalarExpr ',' y=ScalarExpr ',' z=ScalarExpr ')';

Vec3RefExpr returns Vec3RefExpr:
    target=[ReferenceTarget:ReferenceTargetName]
    (
        access+=PropertyAccessSegment (access+=PropertyAccessSegment)? |
        access+=CallAccessSegment
    )?;

Event returns Event:
    TouchStart3DEvent |
    DragStart3DEvent |
    DragMove3DEvent |
    DragEnd3DEvent |
    Enter3DEvent |
    Exit3DEvent |
    Update3DEvent;

TouchStart3DEvent:
    name=ID 'touchStart' EventCallbacks3D;

DragStart3DEvent:
    name=ID 'dragStart' EventCallbacks3D;

DragMove3DEvent:
    name=ID 'dragMove' EventCallbacks3D;

DragEnd3DEvent:
    name=ID 'dragEnd' EventCallbacks3D;

Enter3DEvent:
    name=ID 'enter' target=[Entity:Identifier] EventCallbacks3D;

Exit3DEvent:
    name=ID 'exit' target=[Entity:Identifier] EventCallbacks3D;

Update3DEvent:
    name=ID 'update' EventCallbacks3D;

fragment EventCallbacks3D:
    '{' (callbacks+=System ';')* '}' ';';

System returns System:
    SystemCore |
    CallSystem |
    CollectIntoSystem |
    CompleteBuildSystem |
    DebugLog3DSystem |
    DepositIntoSystem |
    IfSystem |
    MoveBy3DSystem |
    MoveTo3DSystem |
    PauseSoundSystem |
    PlaySoundOnceSystem |
    RotateBy3DSystem |
    ResumeSoundSystem |
    SetVolumeSystem |
    SoundControllerSystem |
    ToggleSoundSystem;

DebugLog3DSystem:
    'log' (args+=StringExpr)*;

CollectIntoSystem returns CollectIntoSystem:
    'collectFor'
    worker=[Entity:Identifier]
    'using' carried=[StateBinding:Identifier]
    'limit' capacity=[StateBinding:Identifier];

DepositIntoSystem returns DepositIntoSystem:
    'receiveFrom'
    worker=[Entity:Identifier]
    'using' carried=[StateBinding:Identifier];

CompleteBuildSystem returns CompleteBuildSystem:
    {CompleteBuildSystem} 'completeBuild';

MoveBy3DSystem:
    'moveBy' by=Vec3Expr;

MoveTo3DSystem:
    'moveTo' position=Vec3Expr;

RotateBy3DSystem:
    'rotateBy' by=Vec3Expr;

SoundOption returns SoundOption:
    LoopSoundOption |
    DetuneSoundOption |
    PausedSoundOption |
    VolumeSoundOption |
    SpeedSoundOption;

LoopSoundOption returns LoopSoundOption: {LoopSoundOption} 'loop';
DetuneSoundOption returns DetuneSoundOption: 'detune' detune=ScalarExpr;
PausedSoundOption returns PausedSoundOption: {PausedSoundOption} 'paused';
VolumeSoundOption returns VolumeSoundOption: 'volume' volume=ScalarExpr;
SpeedSoundOption returns SpeedSoundOption: 'speed' speed=ScalarExpr;

SoundControllerSystem returns SoundControllerSystem:
    name=ID 'soundController' sound=[Sound:ID] (options+=SoundOption)*;

PauseSoundSystem returns PauseSoundSystem: 'pauseSound' controller=[SoundControllerSystem:ID];
ResumeSoundSystem returns ResumeSoundSystem: 'resumeSound' controller=[SoundControllerSystem:ID];
ToggleSoundSystem returns ToggleSoundSystem: 'toggleSound' controller=[SoundControllerSystem:ID];
PlaySoundOnceSystem returns PlaySoundOnceSystem:
    'playSoundOnce' sound=[Sound:ID] (options+=SoundOption)*;

SetVolumeSystem returns SetVolumeSystem:
    'setVolume' value=ScalarExpr;

IfSystem returns IfSystem:
    'if' condition=BooleanExpr '{' (thenBranch+=System ';')* '}' ('else' '{' (elseBranch+=System ';')* '}')?;

CallSystem returns CallSystem:
    target=CallTarget '(' (args+=CallArg (',' args+=CallArg)*)? ')';

CallTarget returns CallTarget:
    EntityCallTarget;

EntityCallTarget returns EntityCallTarget:
    'entity' entity=[Entity:Identifier] '.' method=[CallMethodTarget:CallMethodName];

CallMethodName returns string:
    ID |
    'destroy';

CallArg returns CallArg:
    BooleanExpr |
    ScalarExpr |
    StringExpr |
    Vec3Expr;
