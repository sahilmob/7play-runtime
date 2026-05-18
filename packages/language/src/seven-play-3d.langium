grammar SevenPlay3D

import 'seven-play-core';

interface Program3D extends Program {
    models?: Models3D
    positions?: Positions3D
    prefabs?: Prefabs3D
    tutorials?: Tutorials3D
}
interface Positions3D {
    items: Vec3List3D[]
}
interface Vec3List3D {
    name: string
    items: Vec3LiteralExpr[]
}
interface Prefabs3D {
    items: Prefab3D[]
}
interface Prefab3D extends Entity3D {}
interface Config3D extends Config {
    debug?: DebugConfig3D
    hud?: HudConfig3D
}
interface DebugConfig3D {
    overlaps?: boolean
    overlapsVerbose?: boolean
    inspector?: boolean
}
interface HudConfig3D {
    joystick?: HudJoystickConfig3D
    tutorial?: HudTutorialConfig3D
}
interface HudJoystickConfig3D {
    base: string
    thumb: string
    size?: number
}
interface HudTutorialConfig3D {
    sprite: string
    frameWidth: number
    frameHeight: number
    speed?: number
    initialDelay?: number
    repeatDelay?: number
    delay?: number
}
interface Tutorials3D {
    items: Tutorial3D[]
}
interface Tutorial3D {
    name: string
    sprite?: string
    frameWidth?: number
    frameHeight?: number
    speed?: number
    initialDelay?: number
    repeatDelay?: number
    delay?: number
    target?: @Entity
    visible?: BooleanExpr
    anchorJoystick?: boolean
}

interface Entity3D extends Entity {
    spawns: Spawn3D[]
    visuals: Statement[]
}
interface Spawn3D {}
interface SpawnAt3D extends Spawn3D {
    prefab: @Prefab3D
    position: Vec3Expr
}
interface SpawnRing3D extends Spawn3D {
    prefab: @Prefab3D
    center: Vec3Expr
    radius: number
    count: number
    startAngle?: number
}
interface SpawnGrid3D extends Spawn3D {
    prefab: @Prefab3D
    origin: Vec3Expr
    cols: number
    rows: number
    step: Vec3Expr
}
interface DraggableComponent extends Component {
    dragging?: @StateBinding
}
interface JoystickComponent extends Component {
    speed: ScalarExpr
    moving?: @StateBinding
}
interface DroppableComponent extends Component {}
interface AnimateComponent extends Component {
    clip: StringExpr
    source?: @ModelAsset
    fade?: ScalarExpr
}
interface TintComponent extends Component {
    color: StringExpr
}
interface WhileOverlappingSystem extends System {
    body: Statement[]
    target: @Entity
}
interface RepeatEachSystem extends System {
    body: Statement[]
    item: string
    index?: string
    source: @Vec3List3D
}
interface RenderTemplate3DSystem extends System {
    prefab?: @Prefab3D
    entity?: @Entity
    overrides: Component[]
}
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
    config=Config? models=Models3D? positions=Positions3D? prefabs=Prefabs3D? sounds=Sounds? tutorials=Tutorials3D? root=RootEntity3D;

Config returns Config3D:
    'config' '{'
        ConfigSections3D
    '}' ';';

fragment ConfigSections3D:
    ('background' background=STRING ';')?
    ('view' view=ViewPreset3D ';')?
    ('camera' camera=CameraFollowConfig3D ';')?
    ('debug' debug=DebugConfig3D ';')?
    ('hud' hud=HudConfig3D ';')?;

DebugConfig3D returns DebugConfig3D:
    '['
        (DebugConfig3DEntry)*
    ']';

fragment DebugConfig3DEntry:
    ((overlaps?='overlaps') | (overlapsVerbose?='overlapsVerbose') | (inspector?='inspector')) ';';

ViewPreset3D returns string:
    'default' |
    'front' |
    'topdown' |
    'isometric';

CameraFollowConfig3D returns CameraFollowConfig:
    'follow' target=[Entity:Identifier]
    ('bounds' 'x' minX=NUMBER maxX=NUMBER 'z' minZ=NUMBER maxZ=NUMBER)?;

HudConfig3D returns HudConfig3D:
    '{'
        ('joystick' joystick=HudJoystickConfig3D ';')?
        ('tutorial' tutorial=HudTutorialConfig3D ';')?
    '}';

HudJoystickConfig3D returns HudJoystickConfig3D:
    'base' base=STRING 'thumb' thumb=STRING ('size' size=NUMBER)?;

HudTutorialConfig3D returns HudTutorialConfig3D:
    'sprite' sprite=STRING 'frame' frameWidth=NUMBER frameHeight=NUMBER ('speed' speed=NUMBER)? ('initialDelay' initialDelay=NUMBER)? ('repeatDelay' repeatDelay=NUMBER)? ('delay' delay=NUMBER)?;

Models3D returns Models3D:
    'models' '[' (items+=ModelAsset (',' items+=ModelAsset)*)? ']' ';';

Positions3D returns Positions3D:
    'positions' '[' (items+=Vec3List3D)* ']' ';';

Vec3List3D returns Vec3List3D:
    name=Identifier '[' (items+=Vec3LiteralExpr ';')* ']' ';';

Prefabs3D returns Prefabs3D:
    'prefabs' '[' (items+=Prefab3D)* ']' ';';

Prefab3D returns Prefab3D:
    '{'
        Prefab3DSectionList
        'name' name=Identifier ';'
        Prefab3DSectionList
    '}' ';';

Tutorials3D returns Tutorials3D:
    'tutorials' '[' (items+=Tutorial3D)* ']' ';';

Tutorial3D returns Tutorial3D:
    '{'
        'name' name=Identifier ';'
        ('sprite' sprite=STRING ';')?
        ('frame' frameWidth=NUMBER frameHeight=NUMBER ';')?
        ('speed' speed=NUMBER ';')?
        ('initialDelay' initialDelay=NUMBER ';')?
        ('repeatDelay' repeatDelay=NUMBER ';')?
        ('delay' delay=NUMBER ';')?
        ('anchor' (anchorJoystick?='joystick' | target=[Entity:Identifier]) ';')?
        ('visible' visible=BooleanExpr ';')?
    '}';

ModelAsset returns ModelAsset:
    name=Identifier src=STRING;

Sound returns Sound:
    name=Identifier src=STRING;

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
    (Entity3DChildrenSection | Entity3DSpawnsSection | Entity3DComponentsSection | Entity3DStateSection | Entity3DSystemsSection | Entity3DVisualsSection | Entity3DEventsSection)*;

fragment Prefab3DSectionList:
    (Entity3DChildrenSection | Entity3DComponentsSection | Entity3DStateSection | Entity3DSystemsSection | Entity3DVisualsSection | Entity3DEventsSection)*;

fragment Entity3DChildrenSection:
    'children' '[' (children+=ChildEntity3D)* ']' ';';

fragment Entity3DSpawnsSection:
    'spawns' '[' (spawns+=Spawn3D ';')* ']' ';';

fragment Entity3DComponentsSection:
    'components' '[' (components+=Component ';')* ']' ';';

fragment Entity3DStateSection:
    'state' '[' (states+=StateBinding ';')* ']' ';';

fragment Entity3DSystemsSection:
    'systems' '[' (systems+=System ';')* ']' ';';

fragment Entity3DVisualsSection:
    'visuals' '[' (visuals+=System ';')* ']' ';';

fragment Entity3DEventsSection:
    'events' '[' (events+=Event)* ']' ';';

Spawn3D returns Spawn3D:
    SpawnAt3D | SpawnRing3D | SpawnGrid3D;

SpawnAt3D returns SpawnAt3D:
    'spawn' prefab=[Prefab3D:Identifier] 'at' position=Vec3Expr;

SpawnRing3D returns SpawnRing3D:
    'spawn' prefab=[Prefab3D:Identifier] 'ring' 'center' center=Vec3Expr 'radius' radius=NUMBER 'count' count=NUMBER ('startAngle' startAngle=NUMBER)?;

SpawnGrid3D returns SpawnGrid3D:
    'spawn' prefab=[Prefab3D:Identifier] 'grid' 'origin' origin=Vec3Expr 'cols' cols=NUMBER 'rows' rows=NUMBER 'step' step=Vec3Expr;

StateBinding returns StateBinding:
    CoreStateBinding;

Component returns Component:
    AnimateComponent |
    DraggableComponent |
    JoystickComponent |
    DroppableComponent |
    ModelComponent |
    TintComponent |
    Pos3DComponent |
    Rotate3DComponent |
    Scale3DComponent |
    VisibleComponent;

AnimateComponent returns AnimateComponent:
    'animate' clip=StringExpr ('from' source=[ModelAsset:ID])? ('fade' fade=ScalarExpr)?;

DraggableComponent returns DraggableComponent:
    {DraggableComponent} 'draggable' ('dragging' dragging=[StateBinding:Identifier])?;

JoystickComponent returns JoystickComponent:
    'joystick' 'speed' speed=ScalarExpr ('moving' moving=[StateBinding:Identifier])?;

DroppableComponent returns DroppableComponent:
    {DroppableComponent} 'droppable';

ModelComponent:
    'model' model=[ModelAsset:ID];

TintComponent returns TintComponent:
    'tint' color=StringExpr;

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
    name=Identifier 'touchStart' EventCallbacks3D;

DragStart3DEvent:
    name=Identifier 'dragStart' EventCallbacks3D;

DragMove3DEvent:
    name=Identifier 'dragMove' EventCallbacks3D;

DragEnd3DEvent:
    name=Identifier 'dragEnd' EventCallbacks3D;

Enter3DEvent:
    name=Identifier 'enter' target=[Entity:Identifier] EventCallbacks3D;

Exit3DEvent:
    name=Identifier 'exit' target=[Entity:Identifier] EventCallbacks3D;

Update3DEvent:
    name=Identifier 'update' EventCallbacks3D;

fragment EventCallbacks3D:
    '{' (callbacks+=System ';')* '}' ';';

System returns System:
    SystemCore |
    CallSystem |
    DebugLog3DSystem |
    IfSystem |
    MoveBy3DSystem |
    MoveTo3DSystem |
    RenderTemplate3DSystem |
    PauseSoundSystem |
    PlaySoundOnceSystem |
    RepeatSystem |
    RepeatEachSystem |
    RotateBy3DSystem |
    ResumeSoundSystem |
    SetVolumeSystem |
    SoundControllerSystem |
    ToggleSoundSystem |
    WhileOverlappingSystem;

DebugLog3DSystem:
    'log' (args+=StringExpr)*;

WhileOverlappingSystem returns WhileOverlappingSystem:
    'while' 'overlapping' target=[Entity:Identifier]
    '{' (body+=System ';')* '}';

MoveBy3DSystem:
    'moveBy' by=Vec3Expr;

MoveTo3DSystem:
    'moveTo' position=Vec3Expr;

RotateBy3DSystem:
    'rotateBy' by=Vec3Expr;

RenderTemplate3DSystem returns RenderTemplate3DSystem:
    'render'
    (
        'prefab' prefab=[Prefab3D:Identifier] |
        'entity' entity=[Entity:Identifier]
    )
    ('with' '[' (overrides+=Component ';')* ']')?;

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
    name=Identifier 'soundController' sound=[Sound:ID] (options+=SoundOption)*;

PauseSoundSystem returns PauseSoundSystem: 'pauseSound' controller=[SoundControllerSystem:ID];
ResumeSoundSystem returns ResumeSoundSystem: 'resumeSound' controller=[SoundControllerSystem:ID];
ToggleSoundSystem returns ToggleSoundSystem: 'toggleSound' controller=[SoundControllerSystem:ID];
PlaySoundOnceSystem returns PlaySoundOnceSystem:
    'playSoundOnce' sound=[Sound:ID] (options+=SoundOption)*;

SetVolumeSystem returns SetVolumeSystem:
    'setVolume' value=ScalarExpr;

IfSystem returns IfSystem:
    'if' condition=BooleanExpr '{' (thenBranch+=System ';')* '}' ('else' '{' (elseBranch+=System ';')* '}')?;

RepeatSystem returns RepeatSystem:
    'repeat' 'count' count=ScalarExpr ('as' local=Identifier)? '{' (body+=System ';')* '}';

RepeatEachSystem returns RepeatEachSystem:
    'repeat' 'each' item=Identifier (',' index=Identifier)? 'in' source=[Vec3List3D:Identifier] '{' (body+=System ';')* '}';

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
